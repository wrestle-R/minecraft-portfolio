import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { BoxGeometry, NearestFilter, SRGBColorSpace, TextureLoader } from "three";
import skinUrl from "../assets/textures/explorer-skin.png";
import VoxelBlocks from "./VoxelBlocks";

const scale = 1.8 / 32;
const shield = [
  [0, 0, 0, 7, 15, 0.8, "#935c27"],
  ...["#935d29", "#a36b32", "#96602a", "#9e672c"].flatMap((wood, i) => [
    [(i - 1.5) * 1.5, 0, -0.42, 1.5, 14, 0.08, wood],
    [(i - 1.5) * 1.5, i % 2 ? 2 : -2, -0.48, 1.5, 2, 0.06, "#885323"],
  ]),
  ...[-1, 1].flatMap(side => [
    [side * 3.55, 0, 0, 0.9, 16, 1.2, "#c3c6da"],
    [0, side * 7.5, 0, 6.2, 1, 1.2, "#b7bbd1"],
    ...[-1, 1].map(end => [side * 1.85, end * 4.5, -0.53, 0.72, 1, 0.15, "#acb0c2"]),
    [0, side * 1.6, 1.1, 1, 0.9, 1.6, "#674023"],
  ]),
  [0, 0, 1.95, 1, 4, 1, "#704a29"],
];
const trident = [
  [0, -0.4, 0, 0.86, 17, 0.86, "#158a9a"],
  [0, -8.8, 0, 1.4, 1.6, 1.4, "#55e2ed"],
  [0, 7.8, 0, 1.5, 2, 1.25, "#0c8799"],
  [0, 9, 0, 5.4, 1.4, 1.25, "#23c6d7"],
  ...[-2.05, 0, 2.05].flatMap(x => {
    const length = x ? 3.8 : 5.2;
    return [
      [x, 9 + length / 2, 0, 1.25, length, 1.25, "#43d3e7"],
      [x, 9 + length, 0, 1.25, 1.2, 1.25, "#b2f5ff"],
    ];
  }),
];

// Atlas faces follow BoxGeometry's +X, -X, +Y, -Y, +Z, -Z order.
function skinBox(w, h, d, left, top, firstRow = 0, rows = h) {
  const geometry = new BoxGeometry(w, rows, d);
  const uv = geometry.attributes.uv;
  for (const [face, width] of [d, d, w, w, w, w].entries()) {
    const cap = face === 2 || face === 3;
    const height = cap ? d : rows;
    const row = cap ? top : top + firstRow;
    for (let corner = 0; corner < 4; corner++) {
      const i = face * 4 + corner;
      uv.setXY(i, (left + uv.getX(i) * width) / 128, 1 - (row + (1 - uv.getY(i)) * height) / 64);
    }
    left += width;
  }
  return geometry;
}

export default function ExplorerAvatar({ limbs }) {
  const skin = useLoader(TextureLoader, skinUrl);
  skin.magFilter = skin.minFilter = NearestFilter;
  skin.colorSpace = SRGBColorSpace;
  const parts = useMemo(() => [
    skinBox(8, 8, 8, 0, 0), skinBox(8, 12, 4, 0, 9),
    skinBox(4, 12, 4, 0, 22, 5, 7), skinBox(4, 12, 4, 24, 22, 0, 6),
    skinBox(8, 8, 8, 0, 36), skinBox(4, 12, 4, 0, 22, 0, 5),
    skinBox(4, 12, 4, 24, 22, 6, 6),
  ], []);
  useEffect(() => () => parts.forEach(part => part.dispose()), [parts]);
  const block = (part, y, dimensions) => (
    <mesh geometry={parts[part]} position={[0, y, 0]} scale={dimensions}>
      <meshLambertMaterial map={skin} alphaTest={0.5} emissiveMap={skin} emissive="white" emissiveIntensity={0.45} />
    </mesh>
  );
  return <group scale={scale}>
    {block(0, 27.6, [1.1, 1.07, 1.08])}
    {block(4, 27.6, [1.2, 1.15, 1.18])}
    {block(1, 17.9, [0.91, 0.96, 1.15])}
    {[-1, 1].map((side, i) => <group key={side}>
      <group name={i ? "right-arm" : "left-arm"} position={[side * 5.35, 23.55, 0]} ref={node => { limbs.current[i] = node; }}>
        <group rotation={[i ? 0.27 : 0.04, 0, side * 0.1]}>
          {block(5, -2.43, [1.07, 0.97, 1.16])}
          {block(2, -8.25, [0.92, 0.97, 0.98])}
          {i ? (
            <group position={[0, -9.4, -1.7]} scale={1.12} rotation={[-0.59, 0, -0.17]}>
              <VoxelBlocks blocks={trident} />
            </group>
          ) : (
            <group name="shield" position={[-3.4, -10.1, -0.9]} rotation={[0.02, 1.07, 0]}>
              <VoxelBlocks blocks={shield} />
            </group>
          )}
        </group>
      </group>
      <group name={i ? "right-leg" : "left-leg"} position={[side * 2.13, 12.25, 0]} ref={node => { limbs.current[i + 2] = node; }}>
        {block(3, -3.06, [0.95, 1.02, 1])}
        {block(6, -9.18, [1.06, 1.02, 1.14])}
      </group>
    </group>)}
  </group>;
}
