import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import { pond } from "../data/pond.js";
import VoxelBlocks from "./VoxelBlocks";

const center = new Vector3(pond.x, 0.48, pond.z);
const stone = ["#727974", "#88877a", "#68776a", "#8d9080"];
const { halfWidth, halfDepth, waterHalfWidth, waterHalfDepth, rimHeight } = pond;
const sideWidth = halfWidth - waterHalfWidth, endDepth = halfDepth - waterHalfDepth;
const basin = [[0, 0.18, 0, halfWidth * 2, 0.36, halfDepth * 2, "#376f68"]];
for (const side of [-1, 1]) {
  for (let i = 0; i < 8; i++) {
    const depth = halfDepth / 4;
    basin.push([side * (halfWidth - sideWidth / 2), rimHeight / 2, (i - 3.5) * depth,
      sideWidth, rimHeight, depth, stone[i % 4]]);
  }
  for (let i = 0; i < 5; i++) {
    const width = 2 * waterHalfWidth / 5;
    basin.push([(i - 2) * width, rimHeight / 2, side * (halfDepth - endDepth / 2),
      width, rimHeight, endDepth, stone[(i + 2) % 4]]);
  }
}
for (const [x, z] of [[0.8, -1.15], [-0.76, 1.12], [0.57, -0.99]]) {
  basin.push([x, 0.553, z, 0.26, 0.025, 0.28, "#589253"]);
  basin.push([x + 0.02, 0.58, z, 0.085, 0.045, 0.09, "#f3caab"]);
}
function fish(mark, tail) {
  return [
    [0, 0, 0, 0.18, 0.105, 0.42, "#fff1cb"],
    [0, 0, 0.23, 0.15, 0.10, 0.12, mark],
    [-0.025, 0.048, 0.07, 0.13, 0.018, 0.11, mark],
    [0.025, 0.049, -0.12, 0.13, 0.018, 0.085, tail],
    [0, 0, -0.26, 0.09, 0.07, 0.14, tail],
    [0, 0, -0.34, 0.19, 0.038, 0.09, mark],
    ...[-1, 1].flatMap(side => [
      [side * 0.12, -0.018, 0.025, 0.105, 0.025, 0.12, "#eccfa4"],
      [side * 0.071, 0.034, 0.25, 0.025, 0.025, 0.036, "#282622"],
    ]),
  ];
}
const fishColors = [fish("#fa7634", "#343638"), fish("#f7b037", "#ef762f"), fish("#cc512d", "#544546")];

const crumbs = [
  [0, 0, 0, 0.041, 0.023, 0.031, "#d59b59"],
  [-0.065, 0.004, 0.023, 0.029, 0.016, 0.021, "#efc993"],
  [0.04, 0, -0.052, 0.026, 0.02, 0.034, "#ba814a"],
];
const tossSlots = [0, 1, 2, 3, 4];
const flightTime = 0.27;
const feedLifetime = 0.95;

export default function KoiPond({ controller, onFeedRange }) {
  const invalidate = useThree(state => state.invalidate);
  const bread = useRef([]);
  const tosses = useRef([]);
  const lastThrow = useRef(-Infinity);
  const inRange = useRef(false);
  const swimmers = useRef([]);
  const timer = useRef(0);
  const direction = useRef(new Vector3());
  const reduced = useRef(null);
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)");
    controller.feedFish = () => {
      const now = performance.now() / 1000;
      if (!inRange.current || now - lastThrow.current < 0.19) return;
      const slot = tossSlots.find(i => !tosses.current[i] || now - tosses.current[i].time >= feedLifetime);
      if (slot === undefined) return;
      lastThrow.current = now;
      const [x, y, z] = controller.position;
      const dx = -Math.sin(controller.yaw), dz = -Math.cos(controller.yaw);
      const reach = Math.hypot(x - pond.x, z - pond.z);
      tosses.current[slot] = {
        time: now,
        from: new Vector3(x - pond.x + dx * 0.3, y - 0.3, z - pond.z + dz * 0.3),
        to: new Vector3(
          Math.max(-0.55, Math.min(0.55, x - pond.x + dx * reach + (Math.random() - 0.5) * 0.32)),
          0.565,
          Math.max(-0.97, Math.min(0.97, z - pond.z + dz * reach + (Math.random() - 0.5) * 0.32)),
        ),
      };
      invalidate();
    };
    return () => {
      clearTimeout(timer.current);
      controller.feedFish = null;
      onFeedRange(false);
    };
  }, [controller, invalidate, onFeedRange]);
  useFrame(({ camera, invalidate }, delta) => {
    const now = performance.now() / 1000;
    const t = reduced.current?.matches ? 0 : now;
    const [px, , pz] = controller.position;
    const dx = pond.x - px, dz = pond.z - pz;
    const range = Math.hypot(dx, dz);
    const facing = -(Math.sin(controller.yaw) * dx + Math.cos(controller.yaw) * dz);
    const near = range < 3.2 && facing > 0.48 * range;
    if (inRange.current !== near) {
      inRange.current = near;
      onFeedRange(near);
    }
    let target = null;
    let feeding = false;
    for (const i of tossSlots) {
      const feed = tosses.current[i];
      const age = feed ? now - feed.time : Infinity;
      const group = bread.current[i];
      group.visible = age < feedLifetime;
      if (!group.visible) continue;
      feeding = true;
      const fraction = reduced.current?.matches ? 1 : Math.min(1, age / flightTime);
      group.position.lerpVectors(feed.from, feed.to, fraction);
      group.position.y += 0.95 * fraction * (1 - fraction);
      group.rotation.y = i * 2 + fraction * 0.6;
      if (!target || feed.time < target.time) target = feed;
    }
    swimmers.current.forEach((group, i) => {
      const angle = t * (0.35 + i * 0.045) + i * 2.1;
      const rx = 0.54 + i * 0.075, rz = 0.94 - i * 0.13;
      const orbitX = rx * Math.cos(angle), orbitZ = rz * Math.sin(angle);
      const offset = i * 2 * Math.PI / 3;
      const x = target ? target.to.x + 0.22 * Math.cos(offset) : orbitX;
      const z = target ? target.to.z + 0.22 * Math.sin(offset) : orbitZ;
      const blend = 1 - Math.exp(-Math.min(delta, 1) * (target ? 6 : 2.6));
      group.position.x += (x - group.position.x) * blend;
      group.position.z += (z - group.position.z) * blend;
      group.position.y = 0.455 + 0.012 * i;
      group.rotation.y = target
        ? Math.atan2(target.to.x - group.position.x, target.to.z - group.position.z)
        : Math.atan2(-rx * Math.sin(angle), rz * Math.cos(angle));
      if (target && now - target.time >= flightTime) {
        const mouthX = group.position.x + Math.sin(group.rotation.y) * 0.23;
        const mouthZ = group.position.z + Math.cos(group.rotation.y) * 0.23;
        if (Math.hypot(mouthX - target.to.x, mouthZ - target.to.z) < 0.11) {
          const slot = tosses.current.indexOf(target);
          if (slot >= 0) {
            tosses.current[slot] = null;
            bread.current[slot].visible = false;
          }
        }
      }
    });
    const projected = direction.current.copy(center).project(camera);
    if (timer.current || (reduced.current?.matches && !feeding) || controller.paused || document.hidden ||
        (!feeding && (camera.position.distanceToSquared(center) > 100 || Math.abs(projected.x) > 1.15 ||
        Math.abs(projected.y) > 1.15 || Math.abs(projected.z) > 1))) return;
    timer.current = setTimeout(() => {
      timer.current = 0;
      if (!document.hidden && !controller.paused) invalidate();
    }, feeding ? 32 : 125);
  }, 0);
  return <group position={[center.x, 0, center.z]}>
    <VoxelBlocks blocks={basin} />
    {tossSlots.map(i => <group key={i} name={`breadcrumbs-${i}`} visible={false}
      ref={group => { bread.current[i] = group; }}>
      <VoxelBlocks blocks={crumbs} />
    </group>)}
    {fishColors.map((blocks, i) =>
      <group key={i} ref={group => { swimmers.current[i] = group; }}>
        <VoxelBlocks blocks={blocks} />
      </group>)}
    <mesh position={[0, 0.54, 0]}>
      <boxGeometry args={[2 * waterHalfWidth, 0.018, 2 * waterHalfDepth]} />
      <meshBasicMaterial color="#65c9c3" transparent opacity={0.24} depthWrite={false} />
    </mesh>
  </group>;
}
