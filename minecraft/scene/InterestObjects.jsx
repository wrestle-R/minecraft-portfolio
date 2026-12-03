import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import guitarImage from "../assets/textures/interests/guitar.webp";
import shoeImage from "../assets/textures/interests/running-shoe.webp";
import { guitarPosition, shoesPosition } from "../data/exhibitLayout";
import VoxelBlocks from "./VoxelBlocks";

// Dimensions and trim follow the original acoustic guitar photograph.
const guitarScale = 0.00405;
const guitarY = (pixel) => (529 - pixel) * guitarScale;
const guitarBody = new Shape();
guitarBody.moveTo(0, 0);
guitarBody.bezierCurveTo(-0.38, 0, -0.48, 0.11, -0.452, 0.36);
guitarBody.bezierCurveTo(-0.42, 0.56, -0.29, 0.67, -0.292, 0.78);
guitarBody.bezierCurveTo(-0.292, 0.92, -0.381, 1.09, -0.235, 1.14);
guitarBody.bezierCurveTo(-0.142, 1.187, 0.142, 1.187, 0.235, 1.14);
guitarBody.bezierCurveTo(0.381, 1.09, 0.292, 0.92, 0.292, 0.78);
guitarBody.bezierCurveTo(0.29, 0.67, 0.42, 0.56, 0.452, 0.36);
guitarBody.bezierCurveTo(0.48, 0.11, 0.38, 0, 0, 0);

const soundY = guitarY(333);
const nutY = guitarY(84);
const bridgeY = guitarY(420);
const bodyDepth = {
  depth: 0.175,
  bevelEnabled: true,
  bevelSegments: 3,
  bevelThickness: 0.014,
  bevelSize: 0.012,
};
const frets = Array.from({ length: 20 }, (_, i) => nutY - (nutY - bridgeY) * (1 - 2 ** (-(i + 1) / 12)));
const guitarHardware = [
  [0, 1.46, 0.119, 0.125, 0.86, 0.098, "#573627"],
  [0, 1.375, 0.19, 0.12, 0.844, 0.036, "#4d3529"],
  [0, 1.96, 0.123, 0.14, 0.29, 0.061, "#54382b"],
  [0, nutY, 0.215, 0.126, 0.013, 0.024, "#ecdbc3"],
  [0, bridgeY - 0.016, 0.206, 0.31, 0.046, 0.032, "#503125"],
  [0, bridgeY, 0.229, 0.204, 0.009, 0.009, "#e2d0aa"],
  ...frets.map((y, i) => [0, y, 0.213, 0.105 + i * 0.001, 0.003, 0.008, "#af9d82"]),
  ...[2, 4, 6, 8, 11, 14].map((i) => [
    0,
    (frets[i] + frets[i - 1]) / 2,
    0.211,
    0.008,
    0.008,
    0.005,
    "#d6ccc0",
  ]),
  ...[-1, 1].flatMap((side) =>
    [1.89, 1.968, 2.041].map((y) => [side * 0.088, y, 0.136, 0.05, 0.024, 0.04, "#bcafa0"]),
  ),
];

function useReference(src) {
  const texture = useLoader(TextureLoader, src);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const guitarNotes = [82.407, 110, 146.832, 195.998, 246.942, 329.628];

export function Guitar() {
  const wood = useReference(guitarImage);
  const face = useMemo(() => {
    const outline = guitarBody.clone();
    const soundHole = new Path();
    soundHole.absarc(0, soundY, 0.106, 0, Math.PI * 2, true);
    outline.holes.push(soundHole);
    const geometry = new ShapeGeometry(outline, 28);
    const vertices = geometry.attributes.position,
      uv = geometry.attributes.uv;
    for (let i = 0; i < vertices.count; i++) {
      uv.setXY(
        i,
        (180 + vertices.getX(i) / guitarScale) / 360,
        1 - (529 - vertices.getY(i) / guitarScale) / 540,
      );
    }
    return geometry;
  }, []);
  useEffect(() => () => face.dispose(), [face]);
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
    <group name="floor-acoustic-guitar" position={guitarPosition} rotation={[-0.15, 0.16, -0.1]}>
      <mesh>
        <extrudeGeometry args={[guitarBody, bodyDepth]} />
        <meshStandardMaterial color="#704229" roughness={0.44} />
      </mesh>
      <mesh geometry={face} position={[0, 0, 0.192]}>
        <meshStandardMaterial map={wood} roughness={0.48} />
      </mesh>
      <mesh position={[0, soundY, 0.195]}>
        <ringGeometry args={[0.106, 0.111, 48]} />
        <meshStandardMaterial color="#b39166" />
      </mesh>
      <mesh position={[0, soundY, 0.191]}>
        <circleGeometry args={[0.106, 40]} />
        <meshBasicMaterial color="#201711" />
      </mesh>
      <VoxelBlocks blocks={guitarHardware} />
      {guitarNotes.map((_, i) => {
        const x = (i - 2.5) * 0.017;
        return (
          <group key={i}>
            <mesh
              ref={(object) => {
                strings.current[i] = object;
              }}
              position={[x, (nutY + bridgeY) / 2, 0.232]}
            >
              <boxGeometry args={[0.006 - i * 0.00055, nutY - bridgeY, 0.005]} />
              <meshStandardMaterial
                color={playing?.index === i ? "#fff6cb" : "#ded2b5"}
                metalness={0.42}
              />
            </mesh>
            <mesh
              name={`guitar-string-${i + 1}`}
              position={[x, (nutY + bridgeY) / 2, 0.24]}
              userData={{ exhibitAction: () => pluck(i) }}
            >
              <planeGeometry args={[0.017, nutY - bridgeY]} />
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

// Cross-sections from heel to toe. The side UVs follow the original running shoe.
const shoeSections = [
  [9, 145, 153, 0.015],
  [19, 81, 159, 0.084],
  [40, 48, 166, 0.112],
  [65, 69, 170, 0.113],
  [94, 67, 170, 0.112],
  [115, 52, 170, 0.114],
  [145, 28, 170, 0.118],
  [177, 46, 172, 0.125],
  [207, 63, 173, 0.134],
  [236, 79, 174, 0.148],
  [268, 89, 173, 0.157],
  [296, 98, 170, 0.153],
  [322, 104, 163, 0.133],
  [342, 109, 150, 0.087],
  [353, 122, 133, 0.018],
];
const shoeScale = 0.00272;
const shoeX = (pixel) => (pixel - 180) * shoeScale;
const shoeY = (pixel) => (174 - pixel) * shoeScale;

function makeShoe() {
  const geometry = new BufferGeometry();
  const points = [],
    uv = [];
  const profile = [
    [0.1, 0.0],
    [0.77, 0.06],
    [1, 0.3],
    [0.91, 0.9],
    [0.62, 0.98],
    [0, 1],
    [-0.62, 0.98],
    [-0.91, 0.9],
    [-1, 0.3],
    [-0.77, 0.06],
    [-0.1, 0.0],
  ];
  const rings = shoeSections.map(([x, top, bottom, width]) =>
    profile.map(([z, height]) => ({
      x,
      y: bottom + (top - bottom) * height,
      z: z * width,
    })),
  );
  const add = ({ x, y, z }) => {
    points.push(shoeX(x), shoeY(y), z);
    uv.push(x / 360, 1 - y / 180);
  };
  const panels = [[], [], []];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < profile.length; j++) {
      const k = (j + 1) % profile.length;
      const material = j === 1 || j === 2 || j === 7 || j === 8 ? 0 : j === 0 || j > 8 ? 2 : 1;
      panels[material].push(
        rings[i][j],
        rings[i + 1][j],
        rings[i][k],
        rings[i][k],
        rings[i + 1][j],
        rings[i + 1][k],
      );
    }
  }
  for (const ring of [rings[0], rings.at(-1)]) {
    const center = { x: ring[0].x, y: (ring[0].y + ring[5].y) / 2, z: 0 };
    ring.forEach((point, index) => panels[1].push(center, point, ring[(index + 1) % ring.length]));
  }
  panels.forEach((vertices, material) => {
    geometry.addGroup(points.length / 3, vertices.length, material);
    vertices.forEach(add);
  });
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function RunningShoes() {
  const photo = useReference(shoeImage);
  const shape = useMemo(makeShoe, []);
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <group name="floor-running-shoes" position={shoesPosition}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.14, 0, side * 0.29]} rotation={[0, side * 0.15 - 0.38, 0]}>
          <mesh geometry={shape}>
            <meshStandardMaterial attach="material-0" map={photo} roughness={0.84} side={2} />
            <meshStandardMaterial attach="material-1" color="#dddcd5" roughness={0.91} side={2} />
            <meshStandardMaterial attach="material-2" color="#c6c3b9" roughness={0.94} side={2} />
          </mesh>
          <mesh
            position={[shoeX(62), shoeY(65), 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[1.35, 0.78, 1]}
          >
            <circleGeometry args={[0.081, 28]} />
            <meshStandardMaterial color="#424650" roughness={1} side={2} />
          </mesh>
          {[151, 166, 181, 196, 211, 226].map((x, i) => (
            <mesh
              key={x}
              position={[shoeX(x), shoeY(29 + i * 8.5), 0]}
              rotation={[Math.PI / 2, 0.07, 0.18]}
            >
              <cylinderGeometry args={[0.006, 0.006, 0.117 - i * 0.005, 6]} />
              <meshStandardMaterial color="#fff9ec" roughness={0.72} />
            </mesh>
          ))}
          <mesh
            position={[shoeX(53), shoeY(56), 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[1.64, 0.93, 1]}
          >
            <ringGeometry args={[0.084, 0.097, 28]} />
            <meshStandardMaterial color="#e8e4d8" roughness={0.85} side={2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
