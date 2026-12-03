import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, DoubleSide, MathUtils, SRGBColorSpace } from "three";
import { journalPosition, journalPosts } from "../data/blogJournal";
import VoxelBlocks from "./VoxelBlocks";

const bookWidth = 1.48,
  bookHeight = 0.97;
const leafWidth = bookWidth / 2;
const pageTurnMs = 430;
const base = [
  [0, 0.09, -0.08, 1.14, 0.18, 0.88, "#69482f"],
  [0, 0.215, -0.08, 0.88, 0.116, 0.68, "#ad7e4c"],
  [0, 0.61, -0.22, 0.44, 0.86, 0.44, "#765136"],
  [0, 0.4, -0.01, 0.52, 0.097, 0.048, "#ad824e"],
  [0, 0.93, -0.3, 0.63, 0.12, 0.44, "#986a44"],
];

function wrapText(ctx, text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > width) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

function paintSpread(canvas, index) {
  const { title, date, summary } = journalPosts[index];
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f2e2bd";
  ctx.fillRect(0, 0, 1400, 920);
  const binding = ctx.createLinearGradient(636, 0, 762, 0);
  binding.addColorStop(0, "#d2b68800");
  binding.addColorStop(0.46, "#806241a8");
  binding.addColorStop(0.53, "#82674870");
  binding.addColorStop(1, "#d2b68800");
  ctx.fillStyle = binding;
  ctx.fillRect(636, 0, 126, 920);
  ctx.strokeStyle = "#b8996a";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 24, 636, 874);
  ctx.strokeRect(736, 24, 636, 874);
  ctx.fillStyle = "#735740";
  ctx.font = "33px Monocraft, monospace";
  ctx.fillText("THE JOURNAL", 77, 121);
  ctx.fillText(`${String(index + 1).padStart(2, "0")} / ${journalPosts.length}`, 785, 121);
  ctx.strokeStyle = "#a68358";
  ctx.beginPath();
  ctx.moveTo(78, 154);
  ctx.lineTo(595, 154);
  ctx.moveTo(785, 154);
  ctx.lineTo(1315, 154);
  ctx.stroke();
  ctx.fillStyle = "#32281c";
  ctx.font = "bold 83px Georgia, serif";
  ctx.fillText("Notes by", 76, 326);
  ctx.fillText("Russel", 76, 420);
  ctx.font = "34px Inter, sans-serif";
  ctx.fillText(date, 79, 528);
  ctx.font = "bold 63px Georgia, serif";
  const titleLines = wrapText(ctx, title, 534);
  titleLines.forEach((line, n) => ctx.fillText(line, 783, 256 + n * 72));
  const summaryY = 306 + titleLines.length * 72;
  ctx.font = "43px Inter, sans-serif";
  wrapText(ctx, summary, 535).forEach((line, n) => ctx.fillText(line, 785, summaryY + n * 55));
  ctx.fillStyle = "#694d31";
  ctx.font = "33px Monocraft, monospace";
  if (index > 0) ctx.fillText("‹ Previous", 79, 834);
  ctx.fillText("Read post ↗", 786, 834);
  if (index < journalPosts.length - 1) ctx.fillText("Next ›", 1150, 834);
}

function texture(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export default function BlogLectern({ controller }) {
  const invalidate = useThree((state) => state.invalidate);
  const [index, setIndex] = useState(0);
  const page = useRef(0);
  const active = useRef(null);
  const pendingDirection = useRef(0);
  const leaf = useRef(null);
  const reduced = useRef(window.matchMedia("(prefers-reduced-motion: reduce)"));
  const [{ spread, turning }] = useState(() => ({
    spread: texture(1400, 920),
    turning: texture(700, 920),
  }));

  useEffect(() => {
    let live = true;
    function redraw() {
      if (!live) return;
      paintSpread(spread.image, page.current);
      spread.needsUpdate = true;
      invalidate();
    }
    redraw();
    Promise.allSettled([document.fonts.load("33px Monocraft"), document.fonts.load("43px Inter")]).then(
      redraw,
    );
    return () => {
      live = false;
      spread.dispose();
      turning.dispose();
    };
  }, [spread, turning, invalidate]);

  useEffect(() => {
    const flip = (direction) => {
      const [x, , z] = controller.position;
      const next = page.current + direction;
      if (
        Math.hypot(x - journalPosition[0], z - journalPosition[2]) > 3.3 ||
        next < 0 ||
        next >= journalPosts.length
      )
        return;
      if (active.current) {
        pendingDirection.current = direction;
        return;
      }
      if (!reduced.current.matches) {
        turning.image
          .getContext("2d")
          .drawImage(spread.image, direction === 1 ? 700 : 0, 0, 700, 920, 0, 0, 700, 920);
        turning.needsUpdate = true;
        active.current = { at: performance.now(), direction };
      }
      page.current = next;
      paintSpread(spread.image, next);
      spread.needsUpdate = true;
      setIndex(next);
      invalidate();
    };
    controller.flipJournal = flip;
    return () => {
      controller.flipJournal = null;
    };
  }, [controller, invalidate, spread, turning]);

  useFrame(({ invalidate: redraw }) => {
    const turn = active.current;
    const paper = leaf.current;
    paper.visible = !!turn;
    if (!turn || document.hidden) return;
    const progress = Math.min(1, (performance.now() - turn.at) / pageTurnMs);
    const angle = Math.PI * MathUtils.smoothstep(progress, 0, 1);
    paper.position.set(
      (turn.direction * Math.cos(angle) * leafWidth) / 2,
      0,
      0.017 + Math.sin(angle) * 0.36,
    );
    paper.rotation.y = -turn.direction * angle;
    if (progress >= 1) {
      active.current = null;
      paper.visible = false;
      const queued = pendingDirection.current;
      pendingDirection.current = 0;
      if (queued) controller.flipJournal?.(queued);
    }
    redraw();
  });

  function controls(x, width, action, name) {
    return (
      <mesh name={name} position={[x, -0.404, 0.014]} userData={{ exhibitAction: action }}>
        <planeGeometry args={[width, 0.152]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    );
  }

  return (
    <group name="blog-lectern" position={journalPosition} rotation={[0, -Math.PI / 2, 0]}>
      <VoxelBlocks blocks={base} />
      <group position={[0, 1.24, 0]} rotation={[-0.32, 0, 0]}>
        <VoxelBlocks
          blocks={[
            [0, 0, -0.067, 1.57, 1.05, 0.12, "#95683c"],
            [0, 0, -0.016, 1.5, 0.99, 0.034, "#b49b6d"],
            [0, -0.51, 0.005, 1.5, 0.045, 0.115, "#bb8a57"],
          ]}
        />
        <mesh name={`journal-page-${index + 1}`} position={[0, 0, 0.008]}>
          <planeGeometry args={[bookWidth, bookHeight]} />
          <meshBasicMaterial map={spread} toneMapped={false} />
        </mesh>
        <mesh name="journal-turning-leaf" ref={leaf} visible={false}>
          <planeGeometry args={[leafWidth, bookHeight]} />
          <meshBasicMaterial map={turning} toneMapped={false} side={DoubleSide} />
        </mesh>
        {index > 0 && controls(-0.52, 0.38, () => controller.flipJournal?.(-1), "journal-previous")}
        {index < journalPosts.length - 1 &&
          controls(0.57, 0.29, () => controller.flipJournal?.(1), "journal-next")}
        {controls(
          0.26,
          0.37,
          () => window.open(journalPosts[index].url, "_blank", "noopener,noreferrer"),
          "journal-open-post",
        )}
      </group>
    </group>
  );
}
