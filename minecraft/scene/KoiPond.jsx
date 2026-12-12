import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, Vector4 } from "three";
import { pond } from "../data/pond.js";
import VoxelBlocks from "./VoxelBlocks";

const { halfWidth, halfDepth, waterHalfWidth, waterHalfDepth, rimHeight } = pond;
const waterY = 0.51;
const center = new Vector3(pond.x, waterY, pond.z);
const stones = ["#8f9284", "#a2a28f", "#858d80", "#979c91", "#8d907e"];
const base = "#495654", mortar = "#505e59", lip = "#b5b39c";
const basin = [[0, 0.125, 0, halfWidth * 2, 0.25, halfDepth * 2, base]];
const sideWidth = halfWidth - waterHalfWidth;
const endDepth = halfDepth - waterHalfDepth;
for (const side of [-1, 1]) {
  const x = side * (halfWidth - sideWidth / 2);
  const z = side * (halfDepth - endDepth / 2);
  basin.push([x, 0.25, 0, sideWidth - 0.035, 0.43, halfDepth * 2 - 0.04, mortar]);
  basin.push([0, 0.25, z, waterHalfWidth * 2, 0.43, endDepth - 0.035, mortar]);
  for (let i = 0; i < 8; i++) {
    basin.push([x, rimHeight - 0.095, (i - 3.5) * 0.5, sideWidth, 0.19, 0.489, stones[(i + (side > 0 ? 2 : 0)) % 5]]);
  }
  for (let i = 0; i < 4; i++) {
    const width = waterHalfWidth / 2;
    basin.push([(i - 1.5) * width, rimHeight - 0.095, z,
      width - 0.012, 0.19, endDepth, stones[(i + 2) % 5]]);
  }
  for (const end of [-1, 1]) {
    basin.push([x, rimHeight - 0.022, end * 1.75, sideWidth - 0.025, 0.043, 0.47, lip]);
  }
}
for (let row = 0; row < 7; row++) {
  for (let col = 0; col < 5; col++) {
    const x = (col - 2) * 0.38, z = (row - 3) * 0.4;
    const tile = ["#426c63", "#496f67", "#4d7469", "#456d66"][(row * 7 + col * 3 + row * col) % 4];
    basin.push([x, 0.258, z, 0.38, 0.02, 0.4, tile]);
  }
}
for (const [x, z, size] of [[0.67, -1.16, 1], [0.39, -1.25, 0.72], [-0.61, 1.16, 1.18]]) {
  basin.push(
    [x, waterY + 0.023, z, 0.23 * size, 0.023, 0.28 * size, "#486d36"],
    [x - 0.1 * size, waterY + 0.024, z - 0.018, 0.1 * size, 0.024, 0.17 * size, "#638b44"],
    [x + 0.035 * size, waterY + 0.036, z - 0.034, 0.1 * size, 0.012, 0.13 * size, "#819c50"],
  );
}
for (const [x, z, width, height] of [[-0.72, -0.83, 0.19, 0.12], [-0.81, -0.63, 0.12, 0.08], [0.73, 0.74, 0.17, 0.11], [0.58, 0.91, 0.12, 0.06]]) {
  basin.push([x, 0.269 + height / 2, z, width, height, width * 0.87, "#667b6f"]);
}
for (const [x, z, h] of [[0.81, -0.96, 0.34], [0.86, -1.04, 0.26], [0.77, 1.07, 0.29], [0.82, 1.19, 0.34]]) {
  basin.push([x, 0.45 + h / 2, z, 0.033, h, 0.032, "#74945a"]);
  basin.push([x - 0.035, 0.49 + h * 0.57, z, 0.078, 0.031, 0.035, "#9ab375"]);
}

function koi(cream, mark, patch) {
  return {
    body: [
      [0, 0, 0.035, 0.185, 0.099, 0.35, cream],
      [0, 0, 0.213, 0.143, 0.094, 0.112, cream],
      [0, 0, 0.271, 0.105, 0.057, 0.031, cream],
      [0, -0.005, -0.166, 0.12, 0.077, 0.11, cream],
      [-0.03, 0.052, 0.15, 0.108, 0.014, 0.115, mark],
      [0.036, 0.052, -0.049, 0.109, 0.015, 0.13, patch],
      [-0.019, 0.042, -0.148, 0.082, 0.014, 0.07, mark],
      [0, 0.06, -0.022, 0.035, 0.034, 0.136, cream],
      ...[-1, 1].flatMap(side => [
        [side * 0.114, -0.018, 0.017, 0.085, 0.023, 0.121, cream],
        [side * 0.151, -0.02, -0.02, 0.05, 0.018, 0.068, mark],
        [side * 0.072, 0.022, 0.221, 0.019, 0.022, 0.025, "#222024"],
      ]),
    ],
    tail: [
      [0, 0, -0.045, 0.081, 0.062, 0.13, cream],
      [-0.05, 0, -0.135, 0.088, 0.03, 0.107, mark],
      [0.046, 0, -0.133, 0.076, 0.03, 0.105, patch],
    ],
  };
}
const fish = [
  koi("#fff0ca", "#f46b36", "#45393a"),
  koi("#ffd77f", "#e88d31", "#fff1bd"),
  koi("#fff4dd", "#dd5136", "#db743c"),
];
const crumbs = [
  [0, 0.007, 0, 0.074, 0.032, 0.068, "#9a6032"],
  [0, 0.025, 0, 0.062, 0.013, 0.057, "#ffe7ab"],
  [-0.112, 0.004, 0.039, 0.044, 0.023, 0.040, "#a66b38"],
  [-0.112, 0.018, 0.039, 0.037, 0.01, 0.034, "#ffe6a5"],
  [0.091, 0.003, -0.079, 0.049, 0.023, 0.044, "#a36b3b"],
  [0.091, 0.017, -0.079, 0.043, 0.01, 0.038, "#f9d894"],
  [-0.036, 0.008, -0.086, 0.028, 0.013, 0.029, "#fae4b5"],
];
const slots = [0, 1, 2];
const flightTime = 0.39;
const feedLifetime = 3.6;
const biteRippleTime = 0.68;
const orbit = (time, i) => {
  const angle = time * (0.43 + i * 0.05) + i * 2.13;
  const rx = 0.52 + i * 0.047, rz = 0.94 - i * 0.11;
  return [rx * Math.cos(angle), rz * Math.sin(angle), Math.atan2(-rx * Math.sin(angle), rz * Math.cos(angle))];
};
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

function feedingDirection(controller) {
  const [x, , z] = controller.position;
  const dx = -Math.sin(controller.yaw), dz = -Math.cos(controller.yaw);
  const distance = Math.hypot(x - pond.x, z - pond.z);
  return distance < 3.25 && (pond.x - x) * dx + (pond.z - z) * dz > distance * 0.54
    ? { x, z, dx, dz, distance }
    : null;
}

const waterVertex = `
  varying vec2 pondPoint;
  void main() {
    pondPoint = position.xy * vec2(1., -1.);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const waterFragment = `
  uniform float time;
  uniform vec4 ripples[3];
  varying vec2 pondPoint;

  float ring(vec2 point, float age, float speed) {
    if (age < 0. || age > .7) return 0.;
    float gap = abs(length(point) - (.045 + age * speed));
    return (1. - smoothstep(.014, .036, gap)) * (1. - age / .7);
  }

  void main() {
    vec2 pixel = (floor(pondPoint * 24.) + .5) / 24.;
    float bands = sin(pixel.x * 12. + pixel.y * 5. + sin(pixel.y * 16.) * .45 - time * 1.45);
    float reflection = step(.87, bands) * step(.72, sin(pixel.y * 9. - pixel.x * 3. + time));
    float caustic = step(.85, sin(pixel.x * 9. - time * .48) * cos(pixel.y * 7. + time * .37));
    float shore = smoothstep(.28, 1., max(abs(pixel.x) / .95, abs(pixel.y) / 1.42));
    float splash = 0.;
    for (int i = 0; i < 3; i++) {
      vec4 ripple = ripples[i];
      splash += ring(pixel - ripple.xy, ripple.z, .55);
      splash += ring(pixel - ripple.xy, ripple.w, .42);
    }
    vec3 tint = mix(vec3(.033, .22, .22), vec3(.012, .10, .13), shore * .72);
    tint = mix(tint, vec3(.40, .69, .61), caustic * .13 + reflection * .24);
    tint = mix(tint, vec3(.57, .85, .78), clamp(splash * .77, 0., .84));
    gl_FragColor = vec4(tint, .24 + reflection * .13 + clamp(splash * .48, 0., .6));
    #include <colorspace_fragment>
  }
`;

export default function KoiPond({ controller, onFeedRange }) {
  const invalidate = useThree(state => state.invalidate);
  const bread = useRef([]);
  const tosses = useRef([]);
  const lastThrow = useRef(-Infinity);
  const inRange = useRef(false);
  const swimmers = useRef([]);
  const tails = useRef([]);
  const timer = useRef(0);
  const direction = useRef(new Vector3());
  const reduced = useRef(null);
  const waterMaterial = useRef(null);
  const waterUniforms = useRef({
    time: { value: 0 },
    ripples: { value: slots.map(() => new Vector4(0, 0, -1, -1)) },
  });
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)");
    controller.feedFish = () => {
      const now = performance.now() / 1000;
      const aim = feedingDirection(controller);
      if (!aim || now - lastThrow.current < 0.35) return;
      const slot = slots.find(i => !tosses.current[i]);
      if (slot === undefined) return;
      lastThrow.current = now;
      const { x, z, dx, dz, distance } = aim;
      const spread = (slot - 1) * 0.19;
      tosses.current[slot] = {
        time: now,
        from: new Vector3(x - pond.x + dx * 0.48, controller.position[1] - 0.30, z - pond.z + dz * 0.48),
        to: new Vector3(
          clamp(x - pond.x + dx * distance - dz * spread, 0.37),
          waterY + 0.018,
          clamp(z - pond.z + dz * distance + dx * spread, 0.79),
        ),
        fish: null,
        eatenAt: null,
      };
      invalidate();
    };
    return () => {
      clearTimeout(timer.current);
      timer.current = 0;
      inRange.current = false;
      controller.feedFish = null;
      onFeedRange(false);
    };
  }, [controller, invalidate, onFeedRange]);

  useFrame(({ camera, invalidate }, delta) => {
    const now = performance.now() / 1000;
    const still = reduced.current?.matches;
    const t = still ? 0 : now;
    const near = !!feedingDirection(controller);
    if (inRange.current !== near) {
      inRange.current = near;
      onFeedRange(near);
    }
    const busy = new Set(tosses.current.filter(feed => feed && feed.eatenAt === null && feed.fish !== null).map(feed => feed.fish));
    let feeding = false;
    const uniforms = waterMaterial.current.uniforms;
    uniforms.time.value = t;

    for (const i of slots) {
      const feed = tosses.current[i];
      const group = bread.current[i];
      const ripple = uniforms.ripples.value[i];
      group.visible = false;
      ripple.set(0, 0, -1, -1);
      if (!feed) continue;
      const age = now - feed.time;
      const biteAge = feed.eatenAt === null ? -1 : now - feed.eatenAt;
      if (biteAge >= 0 ? biteAge > biteRippleTime : age > feedLifetime) {
        tosses.current[i] = null;
        continue;
      }
      feeding = true;
      const landed = age >= flightTime;
      ripple.set(feed.to.x, feed.to.z, age - flightTime, biteAge);
      if (biteAge >= 0) continue;

      const fraction = still ? 1 : Math.min(1, age / flightTime);
      group.visible = true;
      group.position.lerpVectors(feed.from, feed.to, fraction);
      group.position.y += 0.98 * fraction * (1 - fraction) + (landed && !still ? Math.sin(age * 7) * 0.008 : 0);
      group.rotation.y = i * 1.7 + fraction;
      if (!landed) continue;
      if (still) {
        if (age > flightTime + 0.75) feed.eatenAt = now;
        continue;
      }
      if (feed.fish === null) {
        let bestDistance = Infinity;
        swimmers.current.forEach((fish, index) => {
          const distance = fish.position.distanceToSquared(feed.to);
          if (!busy.has(index) && distance < bestDistance) {
            bestDistance = distance;
            feed.fish = index;
          }
        });
        if (feed.fish !== null) {
          const serving = swimmers.current[feed.fish].position;
          feed.heading = Math.atan2(feed.to.x - serving.x, feed.to.z - serving.z);
          busy.add(feed.fish);
        }
      }
    }

    swimmers.current.forEach((group, i) => {
      const feed = tosses.current.find(item => item?.fish === i && item.eatenAt === null);
      const [x, z, heading] = orbit(t, i);
      const toward = feed ? feed.heading : heading;
      const targetX = feed ? feed.to.x - Math.sin(toward) * 0.25 : x;
      const targetZ = feed ? feed.to.z - Math.cos(toward) * 0.25 : z;
      const blend = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.14) * (feed ? 4.8 : 2.2));
      group.position.x += (targetX - group.position.x) * blend;
      group.position.z += (targetZ - group.position.z) * blend;
      group.position.y += ((feed ? 0.459 : 0.412 + 0.018 * i) - group.position.y) * blend;
      const turn = toward - group.rotation.y;
      group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, blend * 1.6);
      tails.current[i].rotation.y = Math.sin(t * (feed ? 18 : 9) + i * 2) * (feed ? 0.47 : 0.3);
      if (!feed || now - feed.time < flightTime + 0.38) return;
      const noseX = group.position.x + Math.sin(group.rotation.y) * 0.27;
      const noseZ = group.position.z + Math.cos(group.rotation.y) * 0.27;
      if (Math.hypot(noseX - feed.to.x, noseZ - feed.to.z) < 0.095) feed.eatenAt = now;
    });

    const projected = direction.current.copy(center).project(camera);
    if (timer.current || (still && !feeding) || controller.paused || document.hidden ||
        (!feeding && (camera.position.distanceToSquared(center) > 75 || Math.abs(projected.x) > 1.15 ||
        Math.abs(projected.y) > 1.15 || Math.abs(projected.z) > 1))) return;
    timer.current = setTimeout(() => {
      timer.current = 0;
      if (!document.hidden && !controller.paused) invalidate();
    }, feeding ? 34 : 90);
  });

  return (
    <group position={[pond.x, 0, pond.z]}>
      <VoxelBlocks blocks={basin} />
      {slots.map(i => (
        <group key={i} name={`breadcrumbs-${i}`} visible={false} ref={group => { bread.current[i] = group; }}>
          <VoxelBlocks blocks={crumbs} />
        </group>
      ))}
      {fish.map(({ body, tail }, i) => {
        const [x, z, heading] = orbit(0, i);
        return <group key={i} position={[x, 0.42, z]} rotation={[0, heading, 0]}
          ref={group => { swimmers.current[i] = group; }}>
          <VoxelBlocks blocks={body} />
          <group position={[0, 0, -0.178]} ref={group => { tails.current[i] = group; }}>
            <VoxelBlocks blocks={tail} />
          </group>
        </group>;
      })}
      <mesh name="koi-water" position={[0, waterY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[waterHalfWidth * 2, waterHalfDepth * 2]} />
        <shaderMaterial ref={waterMaterial} uniforms={waterUniforms.current} vertexShader={waterVertex}
          fragmentShader={waterFragment} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
