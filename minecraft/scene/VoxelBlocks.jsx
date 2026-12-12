import { useLayoutEffect, useRef } from "react";
import { Color, Matrix4 } from "three";

// Each row is a block center, its dimensions, and its color.
export default function VoxelBlocks({ blocks, children }) {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const color = new Color();
    blocks.forEach(([x, y, z, width, height, depth, tint], index) => {
      matrix.makeScale(width, height, depth).setPosition(x, y, z);
      mesh.current.setMatrixAt(index, matrix);
      mesh.current.setColorAt(index, color.set(tint));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [blocks]);
  return <instancedMesh ref={mesh} args={[null, null, blocks.length]} receiveShadow>
    <boxGeometry />
    {children ?? <meshLambertMaterial />}
  </instancedMesh>;
}
