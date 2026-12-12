import { useMemo } from "react";
import { Float32BufferAttribute, PlaneGeometry } from "three";
import { snowbankZ } from "../data/clearing";
import VoxelBlocks from "./VoxelBlocks";

const drifts = [];
for (let x = -21; x <= 21; x++) {
  const front = snowbankZ(x);
  const height = 0.55 + 0.25 * Math.floor(2 + 2 * Math.cos(x * 0.45));
  drifts.push([x, -6 + height / 2, front + 1.5, 1, height, 3, "#e4eced"]);
  drifts.push([x, -6 + height, front + 4.5, 1, height * 2, 3, "#dae4e9"]);
}

// Continue the terrain beneath the baked ravine, fading the distant silhouette into the sky.
export default function Snowfield() {
  const terrain = useMemo(() => {
    const geometry = new PlaneGeometry(150, 150, 50, 50);
    geometry.rotateX(-Math.PI / 2);
    const points = geometry.attributes.position;
    const colors = [];
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getZ(i);
      const distance = Math.hypot(x, z);
      const ridge = Math.min(1, Math.max(0, (distance - 32) / 12));
      const height = 2 + Math.sin(x * 0.12 + z * 0.08) + Math.cos(z * 0.2);
      points.setY(i, -6.04 + ridge * height);
      colors.push(1, 1, 1, Math.min(1, Math.max(0, (72 - distance) / 22)));
    }
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 4));
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  return <>
    <mesh geometry={terrain} receiveShadow>
      <meshLambertMaterial vertexColors color="#e3eaed" transparent depthWrite={false} />
    </mesh>
    <VoxelBlocks blocks={drifts} />
  </>;
}
