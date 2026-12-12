import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AstroTime, RotateVector, Rotation_EQJ_HOR, Vector } from "astronomy-engine";
import { BackSide, Vector3 } from "three";
import { observer } from "../data/daylight";
import catalog from "../data/stars.json";

const radius = 76;
const stars = catalog.stars.map(([ra, dec, magnitude]) => {
  const a = ra * Math.PI / 12, d = dec * Math.PI / 180;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d), magnitude];
});
const vertexShader = `
  varying vec3 ray;
  void main() {
    ray = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const fragmentShader = `
  varying vec3 ray;
  uniform vec3 zenith, horizon, sunDirection, moonDirection, sunColor;
  uniform float moonPhase, moonContrast, twilightGlow;

  // Project a direction onto a small square facing the center of the sky.
  vec2 tile(vec3 view, vec3 direction, float size) {
    vec3 right = normalize(cross(vec3(0.00001, 1., 0.), direction));
    vec3 up = cross(direction, right);
    return vec2(dot(view, right), dot(view, up)) / size;
  }

  void main() {
    vec3 view = normalize(ray);
    float height = smoothstep(-.13, .73, view.y);
    vec3 sky = mix(horizon, zenith, height);
    float sunDot = dot(view, sunDirection);
    float halo = pow(max(sunDot, 0.), 7.) * (1. - .83 * height);
    sky = mix(sky, sunColor, halo * twilightGlow * .60);

    // A curtain of northern lights over the valley, in the same stepped
    // sky coordinates as the moon. Fade it out before dawn.
    if (moonContrast > 0. && view.z > .35 && view.y > .09) {
      float bearing = floor(atan(view.x, view.z) * 240.) / 240.;
      float edge = .31 + .064 * sin(bearing * 6.) + .033 * sin(bearing * 15. + .8);
      float h = floor(view.y * 220.) / 220. - edge;
      float veil = smoothstep(-.03, .012, h) * (1. - smoothstep(.012, .21, h));
      float beam = .7 + .14 * sin(bearing * 86.) + .12 * cos(bearing * 137.);
      float fade = smoothstep(.4, .87, view.z) * moonContrast * (1. - smoothstep(.09, .21, h));
      sky += mix(vec3(.033,.32,.21), vec3(.15,.07,.32), smoothstep(.004, .14, h)) * beam * veil * fade;
    }

    if (sunDot > .95 && view.y > 0.) {
      vec2 q = tile(view, sunDirection, .043);
      vec2 block = abs(floor(q * 12. + .5) / 12.);
      float box = max(block.x, block.y);
      sky = mix(sky, sunColor, (1. - smoothstep(.55, 2.4, box)) * .36);
      if (box < 1.) {
        float edge = step(.82, box);
        sky = mix(vec3(1., .94, .69), sunColor, .57 * edge);
      }
    }

    if (dot(view, moonDirection) > .95 && view.y > 0.) {
      vec2 q = floor(tile(view, moonDirection, .039) * 12. + .5) / 12.;
      if (max(abs(q.x), abs(q.y)) < .95 && abs(q.x) + abs(q.y) < 1.56) {
        vec2 lightOffset = tile(sunDirection, moonDirection, 1.);
        vec2 lightSide = lightOffset / max(length(lightOffset), .0001);
        float curvature = sqrt(max(0., 1. - dot(q, q) * .83));
        float lit = step(0., dot(q, lightSide) * sin(moonPhase) + curvature * cos(moonPhase));
        float crater = step(length(q - vec2(-.38, .24)), .26) * .19
          + step(length(q - vec2(.27, -.31)), .28) * .14
          + step(length(q - vec2(.47, .42)), .12) * .16;
        vec3 silver = vec3(.80, .88, 1.) * (1. - crater);
        sky = mix(sky, silver, mix(moonContrast * .03, .96, lit));
      }
    }

    gl_FragColor = vec4(sky, 1.);
    #include <colorspace_fragment>
  }
`;

function StarField({ date, starlight, moonDirection }) {
  const [positions, magnitudes] = useMemo(() => {
    const time = new AstroTime(date);
    const rotation = Rotation_EQJ_HOR(time, observer);
    const positions = new Float32Array(stars.length * 3);
    const magnitudes = new Float32Array(stars.length);
    stars.forEach(([x, y, z, magnitude], i) => {
      const horizontal = RotateVector(rotation, new Vector(x, y, z, time));
      // Astronomy Engine's horizontal axes are north, west, up.
      positions.set([horizontal.y * radius, horizontal.z * radius, horizontal.x * radius], i * 3);
      magnitudes[i] = magnitude;
    });
    return [positions, magnitudes];
  }, [date]);
  const uniforms = useMemo(() => ({
    starlight: { value: starlight },
    moonDirection: { value: moonDirection },
  }), [starlight, moonDirection]);
  return (
    <points frustumCulled={false} renderOrder={-1}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-magnitude" args={[magnitudes, 1]} />
      </bufferGeometry>
      <shaderMaterial uniforms={uniforms} transparent depthWrite={false} toneMapped={false}
        vertexShader={`
          attribute float magnitude;
          uniform vec3 moonDirection;
          varying float brightness;
          void main() {
            float horizon = smoothstep(.5, 16., position.y);
            float visible = clamp(1.22 - magnitude / 4.8, .13, 1.);
            float occulted = step(.999, dot(normalize(position), moonDirection));
            brightness = visible * horizon * (1. - occulted);
            gl_PointSize = magnitude < 1.4 ? 4. : magnitude < 2.7 ? 3. : magnitude < 4. ? 2. : 1.;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `}
        fragmentShader={`
          uniform float starlight;
          varying float brightness;
          void main() {
            gl_FragColor = vec4(.76, .84, 1., brightness * starlight * 1.1);
          }
        `}
      />
    </points>
  );
}

export default function CelestialSky({ sky }) {
  const dome = useRef(null);
  useFrame(({ camera }) => dome.current?.position.copy(camera.position));
  const { preset, sun, moon, starlight, date } = sky;
  const uniforms = useMemo(() => ({
    zenith: { value: preset.sky },
    horizon: { value: preset.horizon },
    sunColor: { value: preset.sun },
    sunDirection: { value: new Vector3(...sun.direction) },
    moonDirection: { value: new Vector3(...moon.direction) },
    moonPhase: { value: moon.phaseAngle },
    moonContrast: { value: starlight },
    twilightGlow: { value: Math.max(0, 1 - Math.abs(sun.altitude) / 32) },
  }), [preset, sun, moon, starlight]);
  return (
    <group ref={dome}>
      <mesh renderOrder={-2} frustumCulled={false}>
        <sphereGeometry args={[70, 24, 16]} />
        <shaderMaterial
          side={BackSide}
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
          {...{ uniforms, vertexShader, fragmentShader }}
        />
      </mesh>
      {starlight > 0 && <StarField date={date} starlight={starlight} moonDirection={uniforms.moonDirection.value} />}
    </group>
  );
}
