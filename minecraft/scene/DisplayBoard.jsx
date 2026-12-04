import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter } from "three";
import contactPoster from "../assets/textures/contact-snow-ink.webp?inline";

export default function DisplayBoard({
  position,
  rotation = [0, 0, 0],
  title,
  kind = "journal",
}) {
  const invalidate = useThree(state => state.invalidate);
  const [map, setMap] = useState(null);
  const lost = kind === "lost";
  const entrance = kind === "entrance" || lost;
  const contact = kind === "contact";
  const width = entrance ? 5.5 : 3.5;
  const height = entrance ? 1.75 : 1.65;
  useEffect(() => {
    let cancelled = false;
    const canvas = document.createElement("canvas");
    canvas.width = 2560;
    canvas.height = (entrance ? 408 : 600) * 2;
    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = 8;
    let picture = null;
    function paint() {
      if (cancelled) return;
      const w = 1280,
        h = canvas.height / 2;
      ctx.fillStyle = entrance ? "#e8d9b5" : "#e8dfcc";
      ctx.fillRect(0, 0, w, h);
      // Understated inlay; all text remains inside a generous safe area.
      ctx.strokeStyle = "#716449";
      ctx.lineWidth = 3;
      if (entrance) ctx.strokeRect(24, 24, w - 48, h - 48);
      ctx.textAlign = "left";
      if (entrance) {
        ctx.fillStyle = "#796343";
        ctx.font = "22px Monocraft, monospace";
        ctx.textAlign = "center";
        ctx.fillText(lost ? "UNEXPLORED CHUNK" : "WELCOME TO", w / 2, 74);
        ctx.fillStyle = "#30291f";
        ctx.font = "100px Monocraft, monospace";
        ctx.fillText(lost ? "404" : "RUSSEL", w / 2, 192);
        ctx.font = "76px Monocraft, monospace";
        ctx.fillText(lost ? "WORLD NOT FOUND" : "DANIEL PAUL", w / 2, 282, 1160);
        ctx.fillStyle = "#796343";
        ctx.font = "22px Monocraft, monospace";
        ctx.fillText(lost ? "RETURN TO SPAWN" : "EXPLORE     BUILD     LEARN", w / 2, 352);
      } else if (contact) {
        ctx.save();
        ctx.scale(w / 2048, h / 768);
        if (picture) {
          ctx.drawImage(picture, 0, 0);
          // Use the poster's blank sky as the paper behind the live lettering.
          ctx.save();
          ctx.beginPath();
          ctx.rect(94, 116, 1330, 370);
          ctx.clip();
          for (let row = 0; row < 4; row++) {
            const mirrored = row % 2 === 1;
            ctx.save();
            ctx.translate(94, 116 + (row + Number(mirrored)) * 100);
            ctx.scale(1, mirrored ? -1 : 1);
            ctx.drawImage(picture, 94, 8, 1330, 100, 0, 0, 1330, 100);
            ctx.restore();
          }
          ctx.restore();
          ctx.drawImage(picture, 1100, 420, 410, 66, 1592, 542, 410, 66);
        } else {
          ctx.strokeStyle = "#b39d78";
          ctx.lineWidth = 4;
          ctx.strokeRect(47, 39, 1954, 690);
        }
        ctx.fillStyle = "#232620";
        ctx.font = "33px Monocraft, monospace";
        ctx.fillText("HAVE AN IDEA?", 109, 147);
        ctx.fillStyle = "#4c5438";
        ctx.fillRect(109, 177, 76, 14);
        ctx.fillStyle = "#22241f";
        ctx.font = "185px Monocraft, monospace";
        ctx.fillText(title, 109, 393, 1305);
        ctx.fillStyle = "#404631";
        ctx.font = "49px Monocraft, monospace";
        ctx.fillText("Good things start with a hello.", 109, 473, 1305);
        ctx.restore();
      } else {
        ctx.fillStyle = "#332d24";
        ctx.font = "100px Monocraft, monospace";
        ctx.fillText(title, 72, 300, 1128);
      }
      texture.needsUpdate = true;
      setMap(texture);
      invalidate();
    }
    if (contact) {
      const artwork = new Image();
      artwork.src = contactPoster;
      artwork.decode().then(() => {
        picture = artwork;
        paint();
      }, () => {});
    }
    paint();
    document.fonts.load("32px Monocraft").then(paint, () => {});
    return () => {
      cancelled = true;
      texture.dispose();
    };
  }, [title, entrance, contact, lost, invalidate]);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.06]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.16, height + 0.16, 0.16]} />
        <meshStandardMaterial color="#292a25" roughness={0.9} />
      </mesh>
      {[
        [-width / 2 - 0.055, 0, 0.055, height + 0.15],
        [width / 2 + 0.055, 0, 0.055, height + 0.15],
        [0, height / 2 + 0.055, width + 0.16, 0.055],
        [0, -height / 2 - 0.055, width + 0.16, 0.055],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.065]} castShadow>
          <boxGeometry args={[w, h, 0.12]} />
          <meshStandardMaterial
            color={entrance ? "#937244" : "#716044"}
            roughness={0.65}
            metalness={0.05}
          />
        </mesh>
      ))}
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((y) => (
          <mesh
            key={`${x}-${y}`}
            position={[x * (width / 2 + 0.05), y * (height / 2 + 0.05), 0.14]}
          >
            <boxGeometry args={[0.045, 0.045, 0.025]} />
            <meshStandardMaterial
              color="#e1c387"
              metalness={0.4}
              roughness={0.45}
            />
          </mesh>
        )),
      )}
      <mesh position={[0, 0, 0.055]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          key={map?.uuid || "loading"}
          map={map}
          color={map ? "#ffffff" : "#192526"}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
