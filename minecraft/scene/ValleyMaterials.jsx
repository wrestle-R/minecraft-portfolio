import { useMemo } from "react";
import { Color } from "three";
import { bridgeEnd, bridgeZ, span, trackY, waterY } from "../data/valley.js";

// The valley is beyond the reach of the house lights. Shade its static blocks
// with the sky and sun only, without sampling the house shadow map.
const blockVertex = `
  uniform vec3 daylight, sun, haze;
  varying vec3 tint, point;
  void main() {
    vec4 local = vec4(position, 1.);
    vec3 albedo = vec3(1.);
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      albedo = instanceColor;
    #else
      albedo = color;
    #endif
    point = (modelMatrix * local).xyz;
    float facing = max(0., dot(normal, sun));
    float light = .58 + .44 * normal.y + .22 * normal.x + .28 * facing;
    vec3 shaded = albedo * max(.19, light) * daylight;
    float distanceToEye = length(point - cameraPosition);
    // Pools of lamplight on the snow at the two ends of the lookout.
    vec2 localXZ = vec2(abs(point.x), point.z);
    float lamps = min(distance(localXZ, vec2(5.5, 29.35)), distance(localXZ, vec2(9.2, 25.5)));
    shaded += albedo * vec3(.58, .235, .04) * (1. - daylight.r) * max(0., 1. - lamps * .41);
    float mist = smoothstep(19., 100., distanceToEye);
    tint = mix(shaded, haze, mist * .69);
    gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
  }
`;
const grain = `
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
`;
const blockFragment = `
  varying vec3 tint, point;
  ${grain}
  void main() {
    vec3 cell = floor(point * 9.);
    float grain = hash(cell.xz + cell.y * vec2(31., 17.));
    float near = 1. - smoothstep(10., 42., distance(cameraPosition, point));
    gl_FragColor = vec4(tint * (1. + (grain - .5) * .18 * near), 1.);
    #include <colorspace_fragment>
  }
`;

export function ValleyMaterial({ sky, terrain = false }) {
  const uniforms = useMemo(() => {
    const { preset, sun } = sky;
    const day = Math.min(1, Math.max(0, (sun.altitude + 10) / 30));
    const daylight = new Color("#6581ab").lerp(new Color("#f0f6ff"), day);
    const haze = preset.fog.clone().lerp(preset.sky, .36);
    return { daylight: { value: daylight }, sun: { value: sun.direction }, haze: { value: haze } };
  }, [sky]);
  return <shaderMaterial vertexColors={terrain} uniforms={uniforms}
    vertexShader={blockVertex} fragmentShader={blockFragment} />;
}

const lakeVertex = `
  varying vec3 point;
  void main() {
    point = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
  }
`;
const lakeFragment = `
  varying vec3 point;
  uniform float time, carriage, day;
  uniform vec3 horizon;
  ${grain}
  void main() {
    vec2 pixel = floor(point.xz * 8.);
    vec2 band = floor(pixel * vec2(.25, 1.));
    float wave = sin(hash(band) * 6.283 + time * 1.6);
    vec3 water = mix(vec3(.012,.042,.094), vec3(.055,.29,.36), day);
    vec3 color = mix(water, horizon, .075 + .17 * smoothstep(31., 55., point.z));
    color *= .90 + .12 * hash(pixel) + .09 * wave;

    // Reflect the viaduct in the water by intersecting the reflected view
    // ray with the track plane. No extra scene render or reflection texture.
    vec3 ray = point - cameraPosition;
    if (ray.z > 0. && point.z < ${bridgeZ}.0) {
      float t = (${bridgeZ}.0 - point.z) / ray.z;
      float x = point.x + ray.x * t + wave * .24;
      float y = ${waterY} - ray.y * t + wave * .19;
      float pier = abs(mod(x, ${span}.0) - ${span / 2});
      float arch = sqrt(max(0., 7.9 - pow(max(0., 3.5 - pier), 2.)));
      if (abs(x) < ${bridgeEnd} && y < ${trackY} && (pier < .73 || y > ${trackY} - 3.7 + arch))
        color *= .58;
      if (abs(x) < ${bridgeEnd} && abs(x - carriage) < 7.7 && y > ${trackY} && y < ${trackY + 1.75}) {
        color = mix(color, vec3(.26,.035,.023) * (.28 + day), .52);
        if (abs(y - ${trackY + 1.17}) < .29 && fract(x - carriage) < .65)
          color += vec3(.51,.27,.085) * (.7 + wave * .3);
      }
    }
    if (wave > .92 && hash(band + 12.) > .75)
      color += vec3(.28,.42,.49) * (.21 + day) * (wave - .92) * 9.;
    gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
  }
`;

export function Lake({ sky, material }) {
  const uniforms = useMemo(() => ({
    horizon: { value: sky.preset.horizon },
    day: { value: Math.max(0, Math.min(1, (sky.sun.altitude + 12) / 32)) },
    time: { value: 0 }, carriage: { value: 0 },
  }), [sky]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, waterY, 51]}>
      <planeGeometry args={[54, 44]} />
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={lakeVertex} fragmentShader={lakeFragment} />
    </mesh>
  );
}
