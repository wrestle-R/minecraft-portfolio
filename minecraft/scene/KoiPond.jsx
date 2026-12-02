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
  [0, 0, 0, 0.075, 0.035, 0.055, "#e9b363"],
  [-0.10, 0.012, 0.06, 0.048, 0.028, 0.04, "#c48444"],
  [0.07, 0.008, -0.09, 0.052, 0.03, 0.04, "#ffe2a1"],
];

export default function KoiPond({ controller, onFeedRange }) {
  const invalidate = useThree(state => state.invalidate);
  const bread = useRef(null);
  const toss = useRef(null);
  const inRange = useRef(false);
  const swimmers = useRef([]);
  const timer = useRef(0);
  const direction = useRef(new Vector3());
  const reduced = useRef(null);
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)");
    controller.feedFish = () => {
      if (!inRange.current || toss.current) return;
      const [x, y, z] = controller.position;
      const dx = -Math.sin(controller.yaw), dz = -Math.cos(controller.yaw);
      const reach = Math.hypot(x - pond.x, z - pond.z);
      toss.current = {
        time: performance.now() / 1000,
        from: new Vector3(x - pond.x + dx * 0.3, y - 0.3, z - pond.z + dz * 0.3),
        to: new Vector3(
          Math.max(-0.55, Math.min(0.55, x - pond.x + dx * reach)),
          0.565,
          Math.max(-0.97, Math.min(0.97, z - pond.z + dz * reach)),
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
  useFrame(({ camera, invalidate }) => {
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
    const feed = toss.current;
    const age = feed ? now - feed.time : 0;
    bread.current.visible = !!feed && age < 2.5;
    if (feed) {
      const fraction = reduced.current?.matches ? 1 : Math.min(1, age / 0.55);
      bread.current.position.lerpVectors(feed.from, feed.to, fraction);
      bread.current.position.y += 1.5 * fraction * (1 - fraction);
      bread.current.scale.setScalar(Math.min(1, Math.max(0, (2.5 - age) * 3)));
      if (age > 4) toss.current = null;
    }
    swimmers.current.forEach((group, i) => {
      const angle = t * (0.35 + i * 0.045) + i * 2.1;
      const rx = 0.54 + i * 0.075, rz = 0.94 - i * 0.13;
      group.position.set(rx * Math.cos(angle), 0.455 + 0.012 * i, rz * Math.sin(angle));
      const swimYaw = Math.atan2(-rx * Math.sin(angle), rz * Math.cos(angle));
      group.rotation.y = swimYaw;
      if (feed) {
        const mix = Math.min(1, Math.max(0, (age - 0.35) / 1.3), Math.max(0, (4 - age) / 1.5));
        const offset = i * 2 * Math.PI / 3;
        const x = feed.to.x + 0.27 * Math.cos(offset);
        const z = feed.to.z + 0.27 * Math.sin(offset);
        group.position.x += (x - group.position.x) * mix;
        group.position.z += (z - group.position.z) * mix;
        const aim = Math.atan2(feed.to.x - group.position.x, feed.to.z - group.position.z);
        group.rotation.y += Math.atan2(Math.sin(aim - swimYaw), Math.cos(aim - swimYaw)) * mix;
      }
    });
    const projected = direction.current.copy(center).project(camera);
    if (timer.current || (reduced.current?.matches && !feed) || controller.paused || document.hidden ||
        camera.position.distanceToSquared(center) > 100 || Math.abs(projected.x) > 1.15 ||
        Math.abs(projected.y) > 1.15 || Math.abs(projected.z) > 1) return;
    timer.current = setTimeout(() => {
      timer.current = 0;
      if (!document.hidden && !controller.paused) invalidate();
    }, feed ? 40 : 125);
  }, 0);
  return <group position={[center.x, 0, center.z]}>
    <VoxelBlocks blocks={basin} />
    <group name="breadcrumbs" ref={bread} visible={false}><VoxelBlocks blocks={crumbs} /></group>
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
