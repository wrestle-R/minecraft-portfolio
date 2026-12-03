import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { records } from "../data/records";
import VoxelBlocks from "./VoxelBlocks";
import RecordSleeve from "./RecordSleeve";

const chassis = [
  [0, 0.125, 0, 1.88, 0.21, 0.87, "#704b36"],
  [0, 0.22, 0, 1.84, 0.078, 0.85, "#bfa894"],
  [0, 0.12, 0.445, 1.77, 0.11, 0.025, "#322c29"],
  [0, 0.169, 0.463, 1.74, 0.016, 0.012, "#b68853"],
  [0.58, 0.25, -0.24, 0.31, 0.06, 0.23, "#393731"],
  [0.74, 0.258, 0.19, 0.04, 0.015, 0.25, "#514740"],
  [0.74, 0.276, 0.18, 0.091, 0.041, 0.06, "#b9a27b"],
  [0.42, 0.258, 0.31, 0.17, 0.025, 0.07, "#282724"],
  ...[-1, 1].flatMap((x) =>
    [-1, 1].map((z) => [x * 0.71, 0.022, z * 0.31, 0.19, 0.045, 0.13, "#282421"]),
  ),
  ...[-0.84, -0.79, -0.74].map((x) => [x, 0.13, 0.466, 0.02, 0.039, 0.035, "#d0aa75"]),
];
const tonearm = [
  [0, 0.1, 0.22, 0.055, 0.055, 0.44, "#b6aaa0"],
  [-0.036, 0.085, 0.45, 0.104, 0.06, 0.09, "#b6aaa0"],
  [-0.077, 0.06, 0.505, 0.1, 0.054, 0.145, "#bd965f"],
];

export default function Turntable({ recordPlayer }) {
  const disc = useRef(null);
  const moving = recordPlayer.playing;
  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useFrame(({ invalidate }, delta) => {
    if (!disc.current || !moving || reducedMotion || document.hidden) return;
    disc.current.rotation.y += (Math.min(delta, 0.05) * Math.PI * 33) / 30;
    invalidate();
  });
  return (
    <group>
      {records.map((record, index) => (
        <RecordSleeve
          key={record.file}
          record={record}
          index={index}
          active={recordPlayer.index === index}
          onSelect={recordPlayer.select}
        />
      ))}
      <group name="vinyl-turntable" position={[0.53, 1.3, 0.395]} rotation={[0, -0.06, 0]}>
        <VoxelBlocks blocks={chassis} />
        <mesh position={[-0.22, 0.253, 0]}>
          <cylinderGeometry args={[0.378, 0.386, 0.045, 32]} />
          <meshStandardMaterial color="#aaa5a0" roughness={0.31} metalness={0.48} />
        </mesh>
        <group ref={disc} name="vinyl-record" position={[-0.22, 0.285, 0]}>
          <mesh>
            <cylinderGeometry args={[0.365, 0.365, 0.02, 40]} />
            <meshStandardMaterial color="#232227" roughness={0.28} metalness={0.2} />
          </mesh>
          {[0.19, 0.23, 0.27, 0.31, 0.35].map((radius) => (
            <mesh key={radius} position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[radius, radius + 0.004, 40]} />
              <meshBasicMaterial color="#45413d" />
            </mesh>
          ))}
          <mesh position={[0, 0.016, 0]}>
            <cylinderGeometry args={[0.115, 0.115, 0.01, 24]} />
            <meshBasicMaterial color={recordPlayer.record.color} />
          </mesh>
          <mesh position={[0.053, 0.024, 0]}>
            <boxGeometry args={[0.064, 0.006, 0.025]} />
            <meshBasicMaterial color="#ead6ab" />
          </mesh>
        </group>
        <mesh position={[-0.22, 0.316, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.054, 10]} />
          <meshLambertMaterial color="#d5c8b2" />
        </mesh>
        <mesh position={[0.64, 0.284, -0.25]}>
          <cylinderGeometry args={[0.079, 0.079, 0.062, 12]} />
          <meshLambertMaterial color="#aa9a89" />
        </mesh>
        <group position={[0.64, 0.277, -0.25]} rotation={[moving ? 0.14 : 0, moving ? -1.22 : -0.11, 0]}>
          <VoxelBlocks blocks={tonearm} />
        </group>
        <mesh position={[0.51, 0.241, 0.31]}>
          <boxGeometry args={[0.035, 0.018, 0.035]} />
          <meshBasicMaterial color={moving ? "#ffd37a" : "#6f5644"} />
        </mesh>
        <mesh position={[-0.69, 0.267, 0.29]} userData={{ exhibitAction: recordPlayer.toggle }}>
          <cylinderGeometry args={[0.068, 0.068, 0.04, 16]} />
          <meshStandardMaterial color="#d2bf99" roughness={0.37} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0.53, -0.409]} rotation={[-0.2, 0, 0]}>
          <boxGeometry args={[1.82, 0.58, 0.023]} />
          <meshStandardMaterial
            color="#acaba5"
            transparent
            opacity={0.21}
            depthWrite={false}
            roughness={0.12}
            metalness={0.16}
          />
        </mesh>
        <mesh position={[0, 0.81, -0.351]} rotation={[-0.2, 0, 0]}>
          <boxGeometry args={[1.82, 0.02, 0.028]} />
          <meshStandardMaterial color="#c3b6a0" transparent opacity={0.48} />
        </mesh>
      </group>
    </group>
  );
}
