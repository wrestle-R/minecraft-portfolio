import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { BoxGeometry, NearestFilter, SRGBColorSpace, TextureLoader } from "three";
import skinUrl from "../assets/textures/explorer-skin.png";
import VoxelBlocks from "./VoxelBlocks";

const scale = 1.8 / 32;
// Raised pieces sit over the painted skin and turn with the limb underneath.
const helmet = [
  [0, 31.75, 0, 8.8, 1.5, 8.8, "#325791"],
  [0, 28.6, 4.05, 8.7, 5.4, 0.7, "#294880"],
  ...[-1, 1].map(side => [side * 4.05, 28.5, 0, 0.7, 5.5, 8.5, "#36558a"]),
  [0, 30.15, -4.12, 8.7, 0.8, 0.7, "#5777aa"],
];
const shoulder = [[0, -1.3, 0, 4.8, 3.4, 4.8, "#304e88"], [0, -2.9, 0, 4.9, 0.6, 4.9, "#637b9c"]];
const boot = [[0, -10, -0.25, 4.12, 3.8, 4.8, "#345591"], [0, -8.2, -0.15, 4.2, 0.7, 4.7, "#7587a6"]];
const shield = [
  [0, 0, 0, 11, 19, 1.6, "#967140"],
  ...["#a37b46", "#b68b52", "#9e7843", "#b38750", "#aa8049"].map((tint, i) =>
    [(i - 2) * 2, 0, -0.82, 1.9, 18, 0.12, tint]),
  ...[-1, 1].flatMap(side => [
    [side * 5.6, 0, 0, 0.9, 20, 2, "#929ca7"],
    [0, side * 9.6, 0, 11.5, 0.9, 2, "#abb1bc"],
    [0, side * 5, -0.95, 11, 1.3, 0.3, "#626a76"],
    [0, side * 2.8, 1.7, 2, 1.2, 2, "#745237"],
    ...[-1, 1].map(end => [side * 4.4, end * 5, -1.19, 0.75, 0.75, 0.3, "#c0c3c4"]),
  ]),
  [0, 0, 2.7, 1.8, 6.5, 1.4, "#61432c"],
];
const trident = [
  [0, -7, -2.5, 0.8, 17, 0.8, "#368988"],
  [0, 1.5, -2.5, 4, 0.8, 0.8, "#52b7af"],
  ...[-1.6, 0, 1.6].map(x => [x, 3, -2.5, 0.8, x ? 3 : 4, 0.8, "#93dfd1"]),
];

// Atlas faces follow BoxGeometry's +X, -X, +Y, -Y, +Z, -Z order.
function skinBox(w, h, d, left, top) {
  const geometry = new BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv;
  for (const [face, width] of [d, d, w, w, w, w].entries()) {
    const height = face === 2 || face === 3 ? d : h;
    for (let corner = 0; corner < 4; corner++) {
      const i = face * 4 + corner;
      uv.setXY(i, (left + uv.getX(i) * width) / 64, 1 - (top + (1 - uv.getY(i)) * height) / 32);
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
    skinBox(8, 8, 8, 0, 0), skinBox(8, 12, 4, 0, 8),
    skinBox(4, 12, 4, 0, 20), skinBox(4, 12, 4, 24, 20),
  ], []);
  useEffect(() => () => parts.forEach(part => part.dispose()), [parts]);
  const block = (part, y) => (
    <mesh geometry={parts[part]} position={[0, y, 0]}>
      <meshLambertMaterial map={skin} emissiveMap={skin} emissive="white" emissiveIntensity={0.28} />
    </mesh>
  );
  return <group scale={scale}>
    {block(0, 28)}
    <VoxelBlocks blocks={helmet} />
    {block(1, 18)}
    {[-1, 1].map((side, i) => <group key={side}>
      <group name={i ? "right-arm" : "left-arm"} position={[side * 6, 24, 0]} ref={node => { limbs.current[i] = node; }}>
        {block(2, -6)}
        <VoxelBlocks blocks={shoulder} />
        {i ? <VoxelBlocks blocks={trident} /> : (
          <group name="shield" position={[-2.6, -9.5, -4.6]} rotation={[0.06, 0.72, -0.04]}>
            <VoxelBlocks blocks={shield} />
          </group>
        )}
      </group>
      <group name={i ? "right-leg" : "left-leg"} position={[side * 2, 12, 0]} ref={node => { limbs.current[i + 2] = node; }}>
        {block(3, -6)}
        <VoxelBlocks blocks={boot} />
      </group>
    </group>)}
  </group>;
}
