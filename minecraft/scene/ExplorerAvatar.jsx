import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { LinearFilter, SRGBColorSpace, TextureLoader } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import skinUrl from "../assets/textures/explorer-skin.webp";

// Each atlas row holds the six faces of one piece in BoxGeometry order.
const surfaces = [
  "face",
  "helmet",
  "chest",
  "rightShoulder",
  "leftShoulder",
  "rightHand",
  "leftHand",
  "rightThigh",
  "leftThigh",
  "rightBoot",
  "leftBoot",
  "oak",
];
function armorBox(row, from = 0, to = 1) {
  const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.021);
  const uv = box.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor((i * 6) / uv.count);
    const y = 1 - uv.getY(i);
    const v = face === 2 || face === 3 ? y : from + (to - from) * y;
    // Inset half a texel so linear filtering cannot pick up the neighboring tile.
    uv.setXY(
      i,
      (face + (0.5 + uv.getX(i) * 159) / 160) / 6,
      1 - (row + (0.5 + v * 159) / 160) / surfaces.length,
    );
  }
  return box;
}

function Block({ position, size, color }) {
  return (
    <mesh position={position} scale={size}>
      <boxGeometry />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.65}
        roughness={0.7}
        toneMapped={false}
      />
    </mesh>
  );
}

function Trident() {
  return (
    <group rotation={[-1.28, 0.12, -0.49]} scale={0.93}>
      <Block position={[0, -1.1, 0]} size={[0.8, 16, 0.8]} color="#128e9f" />
      <Block position={[0, -9.3, 0]} size={[1.38, 1.55, 1.38]} color="#49dae8" />
      <Block position={[0, 6, 0]} size={[1.1, 1.5, 1]} color="#17a0ac" />
      <Block position={[0, 7, 0]} size={[1.5, 2, 1.15]} color="#087e89" />
      <Block position={[0, 8, 0]} size={[5.3, 1.3, 1.15]} color="#20b7c8" />
      {[-2, 0, 2].map((x) => {
        const height = x ? 3.4 : 5;
        return (
          <group key={x}>
            <Block position={[x, 8.35 + height / 2, 0]} size={[1.25, height, 1.25]} color="#44d3e9" />
            <Block position={[x, 8 + height * 0.72, 0]} size={[1.26, 0.85, 1.26]} color="#85e5f2" />
            <Block position={[x, 8.8 + height, 0]} size={[1.25, 0.9, 1.25]} color="#baf4ff" />
          </group>
        );
      })}
    </group>
  );
}

export default function ExplorerAvatar({ limbs, torso, neck, grip }) {
  const skin = useLoader(TextureLoader, skinUrl);
  skin.magFilter = LinearFilter;
  skin.colorSpace = SRGBColorSpace;
  const pieces = useMemo(() => {
    const meshes = Object.fromEntries(surfaces.map((name, row) => [name, armorBox(row)]));
    meshes.belt = armorBox(2, 0.82, 1);
    for (const side of ["left", "right"]) {
      meshes[side + "Pauldron"] = armorBox(surfaces.indexOf(side + "Shoulder"), 0, 0.42);
      meshes[side + "Cuff"] = armorBox(surfaces.indexOf(side + "Boot"), 0, 0.18);
      meshes[side + "Sole"] = armorBox(surfaces.indexOf(side + "Boot"), 0.74, 1);
    }
    return meshes;
  }, []);
  useEffect(() => () => Object.values(pieces).forEach((piece) => piece.dispose()), [pieces]);
  const piece = (name, position, size) => (
    <mesh geometry={pieces[name]} position={position} scale={size}>
      <meshLambertMaterial
        color="#777777"
        emissive="#f3f3f3"
        emissiveMap={skin}
        map={skin}
        toneMapped={false}
        alphaTest={0.5}
      />
    </mesh>
  );
  return (
    <group scale={1.8 / 32}>
      <group name="torso" ref={torso} position={[0, 12.65, 0]}>
        <group name="neck" ref={neck} position={[0, 10.5, 0]}>
          {piece("face", [0, 4.47, 0], [9.08, 9.35, 8.6])}
          {piece("helmet", [0, 4.47, 0], [9.96, 9.62, 9.55])}
        </group>
        {piece("chest", [0, 5.18, 0], [7.55, 10.55, 4.75])}
        {piece("belt", [0, 0.67, 0], [8.23, 1.94, 5.45])}
        {["left", "right"].map((side, i) => {
          const sign = i ? 1 : -1;
          return (
            <group
              key={side}
              name={side + "-arm"}
              position={[sign * 5.55, 11.5, 0]}
              ref={(node) => {
                limbs.current[i] = node;
              }}
            >
              <group rotation={[i ? 0.1 : 0.02, 0, sign * (i ? 0.26 : 0.13)]}>
                {piece(side + "Shoulder", [0, -3.1, 0], [4.25, 6.2, 4.65])}
                {piece(side + "Pauldron", [0, -1.27, 0], [4.62, 2.64, 4.98])}
                <group position={[0, -6.14, 0]} rotation={[i ? 0.76 : 0.04, 0, 0]}>
                  {piece(side + "Hand", [0, -2.87, 0], [3.48, 5.74, 3.65])}
                  {i ? (
                    <group ref={grip} position={[0, -4.72, -1.55]}>
                      <Trident />
                    </group>
                  ) : (
                    <group name="shield" position={[-2.75, -3.75, -0.15]} rotation={[0, 1.1, 0]}>
                      <Block position={[0, 0, 0]} size={[8.5, 15.4, 1.02]} color="#bcc0d3" />
                      {piece("oak", [0, 0, -0.53], [7.05, 13.45, 0.1])}
                      {piece("oak", [0, 0, 0.53], [7.05, 13.45, 0.1])}
                      <Block position={[0, 0, 1.12]} size={[1.4, 4, 1.6]} color="#925f32" />
                    </group>
                  )}
                </group>
              </group>
            </group>
          );
        })}
      </group>
      {["left", "right"].map((side, i) => (
        <group
          key={side}
          name={side + "-leg"}
          position={[(i ? 1 : -1) * 2.23, 12.65, 0]}
          ref={(node) => {
            limbs.current[i + 2] = node;
          }}
        >
          {piece(side + "Thigh", [0, -2.73, 0], [4.19, 5.46, 4.13])}
          <group name={side + "-knee"} position={[0, -5.46, 0]} ref={node => { limbs.current[i + 4] = node; }}>
            {piece(side + "Boot", [0, -3.58, -0.12], [4.38, 7.2, 4.6])}
            {piece(side + "Cuff", [0, -0.60, -0.1], [4.78, 1.29, 5.03])}
            {piece(side + "Sole", [0, -6.24, -0.35], [4.65, 1.86, 5.18])}
          </group>
        </group>
      ))}
    </group>
  );
}
