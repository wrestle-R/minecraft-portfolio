import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";
import headphones from "../assets/textures/interests/headphones.webp";
import arch from "../assets/textures/interests/arch-linux-mark.svg";
import VoxelBlocks from "./VoxelBlocks";
import Turntable from "./Turntable";
import { Guitar, RunningShoes } from "./InterestObjects";
import { interestsWallPosition } from "../data/records";

const wall = [
  [0, 2.49, 0, 3.7, 3.82, 0.14, "#543524"],
  [0.46, 1.21, 0.37, 2.76, 0.16, 0.89, "#865834"],
  [-0.55, 1.08, 0.27, 0.17, 0.19, 0.47, "#553522"],
  [1.3, 1.08, 0.27, 0.17, 0.19, 0.47, "#553522"],
];
const art = { headphones, arch };

function drawBoard(ctx, images) {
  ctx.fillStyle = "#694931";
  ctx.fillRect(0, 0, 1000, 1000);
  for (let y = 0; y < 1000; y += 14) {
    for (let x = 0; x < 1000; x += 22) {
      ctx.fillStyle = ((x * 17) ^ (y * 191)) % 11 < 5 ? "#ecd8b812" : "#24130c19";
      ctx.fillRect(x, y, 22, 14);
    }
  }

  function at(x, y, angle, paint) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    paint();
    ctx.restore();
  }
  function paper(w, h, color) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2 - 11, -h / 2 + 4);
    ctx.lineTo(w / 2, h / 2 - 10);
    ctx.lineTo(w / 2 - 19, h / 2);
    ctx.lineTo(-w / 2 + 4, h / 2 - 4);
    ctx.closePath();
    ctx.shadowColor = "#281b15b3";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.shadowColor = "transparent";
  }
  function tape(x, y, angle, color = "#cfbb86cf") {
    at(x, y, angle, () => {
      ctx.fillStyle = color;
      ctx.fillRect(-42, -16, 84, 32);
      ctx.fillStyle = "#fff0cd40";
      ctx.fillRect(-42, -15, 84, 4);
    });
  }
  function pin(x, y, color) {
    ctx.fillStyle = "#37291e";
    ctx.fillRect(x - 7, y - 4, 17, 17);
    ctx.fillStyle = color;
    ctx.fillRect(x - 8, y - 8, 15, 15);
    ctx.fillStyle = "#fff9df95";
    ctx.fillRect(x - 8, y - 8, 7, 4);
  }
  function label(str, y, size, color = "#33291f", font = "Monocraft, monospace") {
    ctx.font = `${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(str, 0, y);
  }
  function sticker(name, width, height) {
    const image = images[name];
    if (!image) return;
    const scale = Math.min(width / image.width, height / image.height);
    const w = image.width * scale,
      h = image.height * scale;
    ctx.shadowColor = "#1e140fc0";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    ctx.shadowColor = "transparent";
  }

  at(765, 325, 0.09, () => {
    paper(325, 248, "#50604e");
    ctx.strokeStyle = "#d6dcc367";
    ctx.lineWidth = 3;
    ctx.strokeRect(-133, -92, 266, 184);
    ctx.strokeRect(-58, -92, 116, 39);
    ctx.strokeRect(-58, 53, 116, 39);
    ctx.beginPath();
    ctx.moveTo(-133, 0);
    ctx.lineTo(133, 0);
    ctx.moveTo(41, 0);
    ctx.arc(0, 0, 41, 0, Math.PI * 2);
    ctx.stroke();
  });
  pin(799, 198, "#d88e51");
  at(757, 902, -0.07, () => {
    paper(320, 111, "#d3ba91");
    ctx.fillStyle = "#a73e2c";
    ctx.fillRect(-140, -42, 280, 26);
    label("RUNNING", -23, 16, "#f5e4bf");
    ctx.strokeStyle = "#ac9172";
    ctx.lineWidth = 2;
    for (const y of [0, 21, 42]) {
      ctx.beginPath();
      ctx.moveTo(-140, y);
      ctx.lineTo(140, y);
      ctx.stroke();
    }
  });

  at(268, 327, -0.15, () => {
    paper(156, 169, "#e2e0cb");
    at(0, -17, 0, () => sticker("arch", 121, 112));
    label("Arch Linux", 64, 18);
  });
  pin(260, 237, "#94a99f");

  at(458, 296, 0.14, () => sticker("headphones", 169, 161));

  at(225, 443, 0.07, () => {
    paper(239, 84, "#a77359");
    label("Sitcom reruns", 8, 21, "#fff0d2");
  });

  at(450, 100, -0.087, () => {
    paper(685, 129, "#e9d7ae");
    label("Wall of Interests", 21, 54);
  });
  tape(133, 121, -0.79);
  pin(731, 47, "#bd8c50");
}

function Pinboard() {
  const invalidate = useThree((state) => state.invalidate);
  const [map, setMap] = useState(null);
  useEffect(() => {
    let live = true;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1000;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const assets = Object.entries(art).map(async ([name, src]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return [name, image];
    });
    Promise.allSettled([...assets, document.fonts.load("54px Monocraft")]).then((results) => {
      if (!live) return;
      const images = Object.fromEntries(
        results
          .slice(0, assets.length)
          .flatMap((result) => (result.status === "fulfilled" ? [result.value] : [])),
      );
      drawBoard(canvas.getContext("2d"), images);
      texture.needsUpdate = true;
      setMap(texture);
      invalidate();
    });
    return () => {
      live = false;
      texture.dispose();
    };
  }, [invalidate]);
  return (
    map && (
      <mesh name="interest-pinboard" position={[0, 2.49, 0.071]}>
        <planeGeometry args={[3.7, 3.82]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    )
  );
}

export default function InterestsWall({ recordPlayer }) {
  return (
    <group name="Wall of Interests" position={interestsWallPosition} rotation={[0, -Math.PI / 2, 0]}>
      <VoxelBlocks blocks={wall} />
      <Pinboard />
      <Turntable recordPlayer={recordPlayer} />
      <Guitar />
      <RunningShoes />
      <pointLight color="#ffe0b7" intensity={4.6} distance={4} position={[0.2, 2.45, 1.6]} />
    </group>
  );
}
