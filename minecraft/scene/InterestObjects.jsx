import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Path, Shape } from "three";
import VoxelBlocks from "./VoxelBlocks";

const guitarBody = new Shape();
guitarBody.moveTo(0, 0);
guitarBody.bezierCurveTo(-0.39, 0, -0.5, 0.31, -0.32, 0.58);
guitarBody.bezierCurveTo(-0.2, 0.73, -0.42, 0.82, -0.27, 1.02);
guitarBody.bezierCurveTo(-0.16, 1.15, 0.16, 1.15, 0.27, 1.02);
guitarBody.bezierCurveTo(0.42, 0.82, 0.2, 0.73, 0.32, 0.58);
guitarBody.bezierCurveTo(0.5, 0.31, 0.39, 0, 0, 0);
const guitarTop = guitarBody.clone();
const soundHole = new Path();
soundHole.absarc(0, 0.73, 0.131, 0, Math.PI * 2, true);
guitarTop.holes.push(soundHole);
const bodyDepth = {
  depth: 0.17,
  bevelEnabled: true,
  bevelSegments: 2,
  bevelThickness: 0.017,
  bevelSize: 0.017,
};
const topDepth = { depth: 0.014, bevelEnabled: false };
const frets = Array.from({ length: 13 }, (_, i) => 1.97 - 0.88 * (1 - 2 ** (-i / 12)));
const guitarHardware = [
  [0, 1.49, 0.127, 0.17, 1.01, 0.1, "#62412c"],
  [0, 1.51, 0.196, 0.143, 0.95, 0.03, "#3b2c24"],
  [0, 2.05, 0.123, 0.21, 0.3, 0.074, "#5b3826"],
  [0, 1.982, 0.222, 0.166, 0.025, 0.025, "#e3d2b5"],
  [0, 0.403, 0.207, 0.247, 0.082, 0.026, "#502f23"],
  [0, 0.42, 0.232, 0.19, 0.016, 0.014, "#e3d2b5"],
  ...frets.map((y) => [0, y, 0.214, 0.144, 0.009, 0.012, "#baad91"]),
  ...[-1, 1].flatMap((side) =>
    [2.02, 2.11, 2.2].map((y) => [side * 0.123, y, 0.14, 0.063, 0.03, 0.042, "#d2c19e"]),
  ),
];
const guitarNotes = [82.407, 110, 146.832, 195.998, 246.942, 329.628];

export function Guitar() {
  const context = useRef(null);
  const buffers = useRef(new Map());
  const strings = useRef([]);
  const timer = useRef();
  const invalidate = useThree((state) => state.invalidate);
  const [playing, setPlaying] = useState(null);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      context.current?.close().catch(() => {});
    },
    [],
  );

  function pluck(index) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      const audio = (context.current ??= new Audio());
      if (audio.state === "suspended") audio.resume().catch(() => {});
      if (!buffers.current.has(index)) {
        const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 1.45), audio.sampleRate);
        const result = buffer.getChannelData(0);
        const delay = Math.round(audio.sampleRate / guitarNotes[index]);
        for (let i = 0; i < delay; i++) result[i] = Math.random() * 2 - 1;
        for (let i = delay; i < result.length; i++) {
          result[i] = 0.499 * (result[i - delay] + result[i - delay + 1]);
        }
        buffers.current.set(index, buffer);
      }
      const voice = audio.createBufferSource();
      const gain = audio.createGain();
      gain.gain.value = 0.31;
      voice.buffer = buffers.current.get(index);
      voice.connect(gain).connect(audio.destination);
      voice.onended = () => {
        voice.disconnect();
        gain.disconnect();
      };
      voice.start();
      if (playing) strings.current[playing.index].rotation.z = 0;
      const start = performance.now();
      setPlaying({ index, start });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setPlaying(null), 310);
      invalidate();
    } catch {
      /* The showpiece still works on browsers without Web Audio. */
    }
  }

  useFrame(({ invalidate: redraw }) => {
    if (!playing) return;
    const age = (performance.now() - playing.start) / 1000;
    const string = strings.current[playing.index];
    string.rotation.z = 0.014 * Math.cos(150 * age) * Math.exp(-10 * age);
    if (age < 0.31) redraw();
    else string.rotation.z = 0;
  });

  return (
    <group name="floor-acoustic-guitar" position={[-1.13, 0.04, 0.92]} rotation={[-0.15, 0.16, -0.1]}>
      <mesh>
        <extrudeGeometry args={[guitarBody, bodyDepth]} />
        <meshStandardMaterial color="#704229" roughness={0.44} />
      </mesh>
      <mesh position={[0, 0, 0.187]}>
        <extrudeGeometry args={[guitarTop, topDepth]} />
        <meshStandardMaterial color="#e3ae66" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.73, 0.206]}>
        <ringGeometry args={[0.132, 0.157, 40]} />
        <meshStandardMaterial color="#7a522e" />
      </mesh>
      <mesh position={[0, 0.73, 0.191]}>
        <circleGeometry args={[0.131, 32]} />
        <meshBasicMaterial color="#2b1a12" />
      </mesh>
      <mesh position={[0.144, 0.56, 0.207]} scale={[0.74, 1.3, 1]} rotation={[0, 0, -0.37]}>
        <circleGeometry args={[0.114, 21]} />
        <meshStandardMaterial color="#3d2926" roughness={0.34} />
      </mesh>
      <VoxelBlocks blocks={guitarHardware} />
      {guitarNotes.map((_, i) => {
        const x = (i - 2.5) * 0.023;
        return (
          <group key={i}>
            <mesh
              ref={(object) => {
                strings.current[i] = object;
              }}
              position={[x, 1.2, 0.237]}
            >
              <boxGeometry args={[0.006 - i * 0.00055, 1.56, 0.006]} />
              <meshStandardMaterial
                color={playing?.index === i ? "#fff6cb" : "#ded2b5"}
                metalness={0.42}
              />
            </mesh>
            <mesh
              name={`guitar-string-${i + 1}`}
              position={[x, 1.17, 0.245]}
              userData={{ exhibitAction: () => pluck(i) }}
            >
              <planeGeometry args={[0.023, 1.58]} />
              <meshBasicMaterial visible={false} />
            </mesh>
          </group>
        );
      })}
      <mesh
        name="guitar-body-play"
        position={[0, 0.46, 0.236]}
        userData={{
          exhibitAction(point, object) {
            const local = object.worldToLocal(point.clone());
            pluck(Math.max(0, Math.min(5, Math.round((local.x + 0.26) / 0.104))));
          },
        }}
      >
        <planeGeometry args={[0.55, 0.73]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}

const sole = new Shape();
sole.moveTo(-0.39, 0.02);
sole.quadraticCurveTo(-0.46, 0.05, -0.4, 0.125);
sole.lineTo(0.22, 0.13);
sole.quadraticCurveTo(0.47, 0.11, 0.43, 0.06);
sole.quadraticCurveTo(0.39, -0.01, 0.21, 0);
sole.lineTo(-0.39, 0.02);
const upper = new Shape();
upper.moveTo(-0.39, 0.1);
upper.lineTo(-0.32, 0.325);
upper.lineTo(-0.21, 0.32);
upper.quadraticCurveTo(-0.15, 0.25, -0.04, 0.29);
upper.quadraticCurveTo(0.04, 0.34, 0.13, 0.235);
upper.lineTo(0.34, 0.185);
upper.quadraticCurveTo(0.455, 0.16, 0.42, 0.098);
upper.lineTo(-0.39, 0.1);
const shoeDepth = {
  depth: 0.265,
  bevelEnabled: true,
  bevelSegments: 2,
  bevelSize: 0.023,
  bevelThickness: 0.028,
};
const shoeDetails = [
  [-0.34, 0.275, 0.284, 0.092, 0.07, 0.027, "#d64436"],
  [-0.28, 0.057, 0.299, 0.31, 0.025, 0.013, "#ee7163"],
  [0.25, 0.051, 0.299, 0.29, 0.024, 0.012, "#d64845"],
  ...[-0.151, -0.043, 0.065].map((x) => [x, 0.178, 0.298, 0.053, 0.123, 0.008, "#292e33"]),
  ...[0, 1, 2, 3].map((i) => [i * 0.045, 0.282 - i * 0.022, 0.14, 0.027, 0.02, 0.221, "#f4eee0"]),
];
export function RunningShoes() {
  return (
    <group name="floor-running-shoes" position={[0.26, 0.029, 1.17]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.15, 0, side * 0.32]} rotation={[0, side * 0.32 - 0.58, 0]}>
          <mesh>
            <extrudeGeometry args={[sole, shoeDepth]} />
            <meshStandardMaterial color="#f3e9dc" roughness={0.73} />
          </mesh>
          <mesh>
            <extrudeGeometry args={[upper, shoeDepth]} />
            <meshStandardMaterial color="#c2c5c1" roughness={0.86} />
          </mesh>
          <VoxelBlocks blocks={shoeDetails} />
        </group>
      ))}
    </group>
  );
}
