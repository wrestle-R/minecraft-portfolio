import { useEffect, useMemo, useState } from "react";
import { useLoader, useThree } from "@react-three/fiber";
import { CanvasTexture, NearestFilter, SRGBColorSpace, TextureLoader } from "three";
import oakUrl from "../build-guides/grand-castle-40-70x60/renders/textures/block/oak_planks.png";
import { preview } from "../data/content";

function Timber({ at, size, grain }) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size} /><meshStandardMaterial map={grain} roughness={0.95} />
  </mesh>;
}

function writeLines(ctx, text, x, y, width, leading) {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > width) {
      ctx.fillText(line, x, y, width);
      y += leading;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, x, y, width);
}

function Page({ entry, book }) {
  const invalidate = useThree(state => state.invalidate);
  const [map, setMap] = useState(null);
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = book ? 620 : 740;
    const ctx = canvas.getContext("2d");
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const img = new Image();
    let live = true;
    function paint() {
      if (!live) return;
      ctx.fillStyle = book ? "#efe0b7" : "#302219";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (book) {
        ctx.fillStyle = "#e3cfa5";
        ctx.fillRect(0, 0, 588, 620);
        ctx.fillStyle = "#ad9168";
        ctx.fillRect(584, 0, 9, 620);
        ctx.fillStyle = "#655236";
        ctx.font = "30px Monocraft, monospace";
        ctx.fillText("INTERNSHIP", 46, 68);
        if (img.naturalWidth) {
          const scale = Math.min(420 / img.naturalWidth, 94 / img.naturalHeight);
          ctx.drawImage(img, 46, 112, img.naturalWidth * scale, img.naturalHeight * scale);
        }
        ctx.fillStyle = "#302a20";
        ctx.font = "52px Monocraft, monospace";
        writeLines(ctx, entry.company, 46, 296, 510, 64);
        ctx.font = "36px Monocraft, monospace";
        writeLines(ctx, entry.role, 46, 456, 490, 48);
        ctx.fillStyle = "#765238";
        ctx.font = "30px Monocraft, monospace";
        ctx.fillText(entry.period, 634, 70, 516);
        ctx.fillRect(634, 106, 516, 4);
        ctx.fillStyle = "#332d21";
        ctx.font = "44px Monocraft, monospace";
        writeLines(ctx, entry.summary, 634, 196, 508, 57);
      } else {
        if (img.naturalWidth) {
          const scale = Math.min(1176 / img.naturalWidth, 594 / img.naturalHeight);
          const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
          ctx.drawImage(img, (1200-w)/2, (604-h)/2, w, h);
        }
        ctx.fillStyle = "#eed8a9";
        ctx.fillRect(0, 606, 1200, 134);
        ctx.fillStyle = "#35291c";
        ctx.font = "65px Monocraft, monospace";
        ctx.fillText(entry.name, 38, 700);
      }
      texture.needsUpdate = true;
      setMap(texture);
      invalidate();
    }
    img.onload = paint;
    img.src = book ? entry.logo : preview(entry, "dark");
    paint();
    document.fonts.load("32px Monocraft").then(paint, () => {});
    return () => { live = false; img.onload = null; texture.dispose(); };
  }, [entry, book, invalidate]);
  return <mesh position={[0,0,0.105]}>
    <planeGeometry args={book ? [3.12,1.61] : [3.12,1.924]} />
    <meshBasicMaterial key={map?.uuid || "loading"} map={map} toneMapped={false} />
  </mesh>;
}

export default function Exhibit({ entry, index, book = false }) {
  const source = useLoader(TextureLoader, oakUrl);
  const grain = useMemo(() => {
    const texture = source.clone();
    texture.colorSpace = SRGBColorSpace;
    texture.magFilter = NearestFilter;
    return texture;
  }, [source]);
  useEffect(() => () => grain.dispose(), [grain]);
  return <group position={[book ? 4.4 : -4.4, 0, -(book ? 15 : 5) - index*5]} rotation={[0, book ? -Math.PI/2 : Math.PI/2, 0]}>
    <Timber at={[0,0.14,0]} size={[book ? 1.5 : 2.9,0.28,0.96]} grain={grain} />
    {(book ? [0] : [-1.1,1.1]).map(x => <Timber key={x} at={[x,0.91,-0.26]} size={[book ? 0.86 : 0.24,1.7,0.4]} grain={grain} />)}
    <group position={[0,book ? 1.85 : 2.1,0]} rotation={[book ? -0.38 : -0.06,0,0]}>
      <Timber at={[0,0,-0.08]} size={[3.4,book ? 1.84 : 2.2,0.26]} grain={grain} />
      {book && <mesh><boxGeometry args={[3.22,1.7,0.20]}/><meshStandardMaterial color="#ceb78b"/></mesh>}
      <Page entry={entry} book={book} />
    </group>
  </group>;
}
