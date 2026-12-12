import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Box3, Frustum, Matrix4, Vector3 } from "three";
import { bridgeEnd, bridgeZ, trackY } from "../data/valley";
import { alpineTrain, valleyDetails } from "./ValleyDetails";
import { valleyTerrain } from "./ValleyTerrain";
import { Lake, ValleyMaterial } from "./ValleyMaterials";
import VoxelBlocks from "./VoxelBlocks";

const valley = new Box3(new Vector3(-69, -9, 24), new Vector3(69, 29, 91));
const railway = new Box3(
  new Vector3(-bridgeEnd, trackY, bridgeZ - 1),
  new Vector3(bridgeEnd, trackY + 2, bridgeZ + 1),
);

export default function Snowfield({ sky }) {
  const landscape = useRef(null);
  const train = useRef(null);
  const water = useRef(null);
  const terrain = useMemo(valleyTerrain, []);
  const details = useMemo(valleyDetails, []);
  const cars = useMemo(alpineTrain, []);
  const view = useMemo(() => new Frustum(), []);
  const matrix = useMemo(() => new Matrix4(), []);
  const reduced = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)"), []);
  const elapsed = useRef(0);
  const wake = useRef(0);
  useEffect(() => () => clearTimeout(wake.current), []);
  useFrame(({ camera, invalidate }, delta) => {
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    landscape.current.visible = view.intersectsBox(valley);
    if (!landscape.current.visible || !view.intersectsBox(railway) || reduced.matches) return;
    // Turn around only after the last carriage has disappeared inside the mountain.
    elapsed.current += Math.min(delta, .1);
    const distance = elapsed.current * 3.2;
    train.current.position.x = 30 - Math.abs((distance + 30) % 120 - 60);
    water.current.uniforms.time.value = elapsed.current;
    water.current.uniforms.carriage.value = train.current.position.x;
    // Leave camera motion uncapped. The train alone only needs 30 frames/s.
    if (!wake.current) {
      wake.current = setTimeout(() => {
        wake.current = 0;
        invalidate();
      }, 1000 / 30);
    }
  });
  return (
    <group ref={landscape} name="Alpine valley">
      <mesh geometry={terrain}>
        <ValleyMaterial sky={sky} terrain />
      </mesh>
      <Lake sky={sky} material={water} />
      <VoxelBlocks blocks={details.blocks}><ValleyMaterial sky={sky} /></VoxelBlocks>
      <VoxelBlocks blocks={details.lights}><meshBasicMaterial toneMapped={false} /></VoxelBlocks>
      <group ref={train} position={[0, trackY, bridgeZ]}>
        <VoxelBlocks blocks={cars.blocks}><ValleyMaterial sky={sky} /></VoxelBlocks>
        <VoxelBlocks blocks={cars.lights}><meshBasicMaterial toneMapped={false} /></VoxelBlocks>
      </group>
    </group>
  );
}
