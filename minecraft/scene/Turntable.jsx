import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  CatmullRomCurve3,
  Euler,
  MathUtils,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { records } from "../data/records";
import { turntablePosition as deck, recordPosition, sleeveHeight } from "../data/exhibitLayout";
import VoxelBlocks from "./VoxelBlocks";
import RecordSleeve from "./RecordSleeve";

const spindleX = recordPosition[0] - deck[0];
const landing = new Vector3(...recordPosition);
const flightDuration = 840;
const turntableSpeed = (33.33 * Math.PI * 2) / 60;
const horizontal = new Quaternion();
const upright = new Quaternion().setFromEuler(new Euler(Math.PI / 2.12, 0.08, -0.06));
const chassis = [
  [0, 0.112, 0, 1.91, 0.19, 0.91, "#684631"],
  [0, 0.214, 0, 1.84, 0.05, 0.86, "#24282a"],
  [0, 0.161, 0.466, 1.78, 0.084, 0.035, "#302b29"],
  [0, 0.2, 0.484, 1.78, 0.013, 0.011, "#bc975f"],
  [0, 0.061, 0.475, 1.76, 0.012, 0.016, "#936848"],
  [0.56, 0.244, -0.253, 0.32, 0.043, 0.25, "#383838"],
  [0.775, 0.25, 0.13, 0.085, 0.024, 0.343, "#756a5d"],
  [0.775, 0.266, 0.13, 0.022, 0.011, 0.261, "#1b1b19"],
  [0.775, 0.283, 0.086, 0.083, 0.034, 0.048, "#ab9a82"],
  ...[-1, 1].flatMap((x) =>
    [-1, 1].map((z) => [x * 0.68, 0.023, z * 0.315, 0.19, 0.047, 0.15, "#292320"]),
  ),
  ...[-0.805, -0.754, -0.703, -0.652].map((x) => [x, 0.142, 0.486, 0.025, 0.024, 0.009, "#c6a171"]),
  ...Array.from({ length: 6 }, (_, n) => [0.683, 0.252, n * 0.05, 0.041, 0.008, 0.008, "#af9b7e"]),
];
const armCurve = new CatmullRomCurve3([
  new Vector3(0, 0.086, -0.102),
  new Vector3(0, 0.09, 0.13),
  new Vector3(-0.033, 0.083, 0.31),
  new Vector3(-0.116, 0.071, 0.498),
]);

function useLabel(record) {
  const invalidate = useThree((state) => state.invalidate);
  const label = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => {
    let live = true;
    function paint() {
      if (!live) return;
      const ink = label.image.getContext("2d");
      ink.fillStyle = record.color;
      ink.fillRect(0, 0, 512, 512);
      for (const [radius, width] of [
        [232, 2],
        [211, 7],
        [192, 2],
        [54, 2],
      ]) {
        ink.beginPath();
        ink.arc(256, 256, radius, 0, Math.PI * 2);
        ink.strokeStyle = "#f5e4c4ad";
        ink.lineWidth = width;
        ink.stroke();
      }
      ink.textAlign = "center";
      ink.fillStyle = "#f8ead1";
      ink.font = "24px Monocraft, monospace";
      ink.fillText("WALL OF INTERESTS", 256, 128);
      ink.font = "36px Monocraft, monospace";
      ink.fillText(record.title, 256, 200, 348);
      ink.font = "29px Monocraft, monospace";
      ink.fillText(record.artist, 256, 345, 335);
      ink.fillStyle = "#201d1b";
      ink.beginPath();
      ink.arc(256, 256, 15, 0, Math.PI * 2);
      ink.fill();
      label.needsUpdate = true;
      invalidate();
    }
    paint();
    document.fonts.load("36px Monocraft").then(paint, () => {});
    return () => {
      live = false;
    };
  }, [label, record, invalidate]);
  useEffect(() => () => label.dispose(), [label]);
  return label;
}

function Vinyl({ record, disc }) {
  const label = useLabel(record);
  return (
    <group name="vinyl-record" ref={disc} position={landing.toArray()}>
      <mesh>
        <cylinderGeometry args={[0.367, 0.367, 0.018, 64]} />
        <meshStandardMaterial color="#1f2023" roughness={0.26} metalness={0.18} />
      </mesh>
      {Array.from({ length: 15 }, (_, i) => 0.143 + i * 0.0147).map((r, i) => (
        <mesh key={r} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r, r + (i % 5 ? 0.001 : 0.0023), 64]} />
          <meshBasicMaterial color={i % 5 ? "#313238" : "#4a4845"} />
        </mesh>
      ))}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.116, 42]} />
        <meshBasicMaterial map={label} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.116, 42]} />
        <meshBasicMaterial map={label} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Turntable({ recordPlayer }) {
  const disc = useRef(null);
  const arm = useRef(null);
  const flight = useRef({ index: recordPlayer.index, start: -Infinity });
  const rotation = useRef(0);
  const moving = recordPlayer.playing;
  const reduced = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  useFrame(({ invalidate }, delta) => {
    if (!disc.current || document.hidden) return;
    const active = flight.current;
    const now = performance.now();
    if (recordPlayer.index !== active.index) {
      active.index = recordPlayer.index;
      active.start = now;
      rotation.current = 0;
    }
    const time = reduced.matches ? 1 : Math.min(1, (now - active.start) / flightDuration);
    const inFlight = time < 1;
    const armTarget = moving && !inFlight ? -1.18 : -0.09;
    arm.current.rotation.y = reduced.matches
      ? armTarget
      : MathUtils.damp(arm.current.rotation.y, armTarget, 11, delta);
    arm.current.rotation.x = reduced.matches
      ? 0
      : MathUtils.damp(arm.current.rotation.x, inFlight ? -0.17 : 0, 10, delta);
    if (inFlight) {
      const travel = MathUtils.smoothstep(time, 0.16, 0.96);
      const sleeveX = -0.72 + active.index * 0.62;
      disc.current.position.set(
        MathUtils.lerp(sleeveX, landing.x, travel),
        MathUtils.lerp(sleeveHeight + 0.06, landing.y, travel) + 0.32 * Math.sin(Math.PI * time),
        MathUtils.lerp(0.28, landing.z, travel) + 0.36 * Math.sin(Math.PI * time),
      );
      disc.current.quaternion.copy(upright).slerp(horizontal, MathUtils.smoothstep(time, 0.26, 0.87));
    } else {
      disc.current.position.copy(landing);
      recordPlayer.land(active.index);
      if (moving && !reduced.matches)
        rotation.current = (rotation.current + delta * turntableSpeed) % (Math.PI * 2);
      disc.current.rotation.set(0, rotation.current, 0);
    }
    if (
      inFlight ||
      (!reduced.matches && moving && recordPlayer.near) ||
      Math.abs(arm.current.rotation.y - armTarget) > 0.003 ||
      Math.abs(arm.current.rotation.x - (inFlight ? -0.17 : 0)) > 0.003
    )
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
      <Vinyl record={recordPlayer.record} disc={disc} />
      <group name="vinyl-turntable" position={deck}>
        <VoxelBlocks blocks={chassis} />
        <mesh position={[0, 0.18, 0]} userData={{ exhibitAction: recordPlayer.play }}>
          <boxGeometry args={[1.91, 0.36, 0.95]} />
          <meshBasicMaterial visible={false} />
        </mesh>
        <mesh position={[spindleX, 0.279, 0]}>
          <cylinderGeometry args={[0.385, 0.389, 0.066, 72]} />
          <meshStandardMaterial color="#a4a7a6" roughness={0.37} metalness={0.48} />
        </mesh>
        <mesh position={[spindleX, 0.318, 0]}>
          <cylinderGeometry args={[0.374, 0.385, 0.021, 64]} />
          <meshStandardMaterial color="#343538" roughness={0.84} />
        </mesh>
        <group position={[spindleX, 0.282, 0]}>
          <VoxelBlocks
            blocks={Array.from({ length: 48 }, (_, i) => {
              const angle = (i * Math.PI) / 24;
              return [
                Math.cos(angle) * 0.386,
                i % 2 ? 0.013 : -0.012,
                Math.sin(angle) * 0.386,
                0.012,
                0.012,
                0.012,
                "#444b4e",
              ];
            })}
          />
        </group>
        <mesh position={[spindleX, 0.352, 0]}>
          <cylinderGeometry args={[0.017, 0.023, 0.038, 16]} />
          <meshStandardMaterial color="#c5c1b9" roughness={0.25} metalness={0.55} />
        </mesh>
        <mesh position={[0.56, 0.279, -0.24]}>
          <cylinderGeometry args={[0.094, 0.124, 0.054, 24]} />
          <meshStandardMaterial color="#827e76" roughness={0.36} metalness={0.54} />
        </mesh>
        <group ref={arm} name="tonearm" position={[0.56, 0.298, -0.24]}>
          <mesh>
            <tubeGeometry args={[armCurve, 24, 0.022, 9, false]} />
            <meshStandardMaterial color="#b9b7ac" roughness={0.27} metalness={0.59} />
          </mesh>
          <mesh position={[0, 0.085, -0.122]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.048, 0.048, 0.096, 20]} />
            <meshStandardMaterial color="#777875" roughness={0.36} metalness={0.5} />
          </mesh>
          <VoxelBlocks
            blocks={[
              [-0.119, 0.056, 0.519, 0.091, 0.042, 0.108, "#303235"],
              [-0.122, 0.031, 0.548, 0.043, 0.03, 0.055, "#a77854"],
              [-0.123, 0.011, 0.551, 0.007, 0.026, 0.008, "#dad1b1"],
            ]}
          />
        </group>
        <mesh position={[-0.746, 0.267, 0.296]}>
          <cylinderGeometry args={[0.065, 0.07, 0.035, 24]} />
          <meshStandardMaterial color="#cfc1a7" roughness={0.33} metalness={0.57} />
        </mesh>
        <mesh position={[0.66, 0.244, 0.312]}>
          <boxGeometry args={[0.03, 0.017, 0.036]} />
          <meshBasicMaterial color={moving ? "#fdb25f" : "#6e4938"} />
        </mesh>
        <group position={[0, 0.28, -0.415]} rotation={[-0.24, 0, 0]}>
          <mesh position={[0, 0.324, 0]}>
            <boxGeometry args={[1.82, 0.65, 0.022]} />
            <meshStandardMaterial
              color="#b3c2c3"
              transparent
              opacity={0.15}
              depthWrite={false}
              roughness={0.16}
              metalness={0.08}
            />
          </mesh>
          <VoxelBlocks
            blocks={[
              [-0.903, 0.324, 0, 0.015, 0.65, 0.025, "#a6a9a0"],
              [0.903, 0.324, 0, 0.015, 0.65, 0.025, "#a6a9a0"],
              [0, 0.65, 0, 1.82, 0.015, 0.023, "#b7b9b1"],
              [-0.63, 0.016, 0.01, 0.19, 0.06, 0.057, "#77716a"],
              [0.63, 0.016, 0.01, 0.19, 0.06, 0.057, "#77716a"],
            ]}
          />
        </group>
      </group>
    </group>
  );
}
