import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import VoxelBlocks from "./VoxelBlocks";

const center = new Vector3(4.55, 0.48, -5.25);
const stone = ["#727974", "#88877a", "#68776a", "#8d9080"];
const basin = [[0, 0.18, 0, 2.5, 0.36, 3.35, "#376f68"]];
for (const side of [-1, 1]) {
  for (let i = 0; i < 8; i++) {
    basin.push([side * 1.19, 0.31, (i - 3.5) * 0.42, 0.27, 0.62, 0.414, stone[i % 4]]);
  }
  for (let i = 0; i < 5; i++) {
    basin.push([(i - 2) * 0.42, 0.31, side * 1.56, 0.413, 0.62, 0.25, stone[(i + 2) % 4]]);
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

export default function KoiPond({ controller }) {
  const swimmers = useRef([]);
  const timer = useRef(0);
  const direction = useRef(new Vector3());
  const reduced = useRef(null);
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)");
    return () => clearTimeout(timer.current);
  }, []);
  useFrame(({ camera, invalidate }) => {
    const t = reduced.current?.matches ? 0 : performance.now() / 1000;
    swimmers.current.forEach((group, i) => {
      const angle = t * (0.35 + i * 0.045) + i * 2.1;
      const rx = 0.54 + i * 0.075, rz = 0.94 - i * 0.13;
      group.position.set(rx * Math.cos(angle), 0.455 + 0.012 * i, rz * Math.sin(angle));
      group.rotation.y = Math.atan2(-rx * Math.sin(angle), rz * Math.cos(angle));
    });
    const projected = direction.current.copy(center).project(camera);
    if (timer.current || reduced.current?.matches || controller.paused || document.hidden ||
        camera.position.distanceToSquared(center) > 100 || Math.abs(projected.x) > 1.15 ||
        Math.abs(projected.y) > 1.15 || Math.abs(projected.z) > 1) return;
    timer.current = setTimeout(() => {
      timer.current = 0;
      if (!document.hidden && !controller.paused) invalidate();
    }, 125);
  }, 0);
  return <group position={[center.x, 0, center.z]}>
    <VoxelBlocks blocks={basin} />
    {fishColors.map((blocks, i) =>
      <group key={i} ref={group => { swimmers.current[i] = group; }}>
        <VoxelBlocks blocks={blocks} />
      </group>)}
    <mesh position={[0, 0.54, 0]}>
      <boxGeometry args={[2.17, 0.018, 2.94]} />
      <meshBasicMaterial color="#65c9c3" transparent opacity={0.24} depthWrite={false} />
    </mesh>
  </group>;
}
