import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";
import arch from "../assets/textures/interests/arch-linux-mark.svg";
import VoxelBlocks from "./VoxelBlocks";
import Turntable from "./Turntable";
import { Guitar, RunningShoes } from "./InterestObjects";
import { interestsWallPosition, turntableShelf } from "../data/exhibitLayout";

const wall = [
  [0, 2.49, 0, 3.7, 3.82, 0.14, "#543524"],
  ...turntableShelf,
];

function drawBoard(ctx, logo) {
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
  at(172, 276, -0.055, () => {
    paper(238, 74, "#d3ba91");
    ctx.fillStyle = "#a73e2c";
    ctx.fillRect(-114, -26, 228, 23);
    label("RUNNING", -9, 16, "#f5e4bf");
    ctx.strokeStyle = "#ac9172";
    ctx.lineWidth = 2;
    for (const y of [10, 24]) {
      ctx.beginPath();
      ctx.moveTo(-114, y);
      ctx.lineTo(114, y);
      ctx.stroke();
    }
  });

  at(435, 329, -0.035, () => {
    paper(214, 230, "#f5f1df");
    if (logo) ctx.drawImage(logo, -84, -94, 168, 168);
    label("Arch Linux", 95, 24);
  });
  pin(435, 217, "#94a99f");

  at(164, 395, 0.07, () => {
    paper(223, 64, "#a77359");
    label("Sitcom reruns", 7, 21, "#fff0d2");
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
    const logo = new Image();
    logo.src = arch;
    Promise.allSettled([logo.decode(), document.fonts.load("54px Monocraft")]).then(() => {
      if (!live) return;
      drawBoard(canvas.getContext("2d"), logo.naturalWidth ? logo : null);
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
