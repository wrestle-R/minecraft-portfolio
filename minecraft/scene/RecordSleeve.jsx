import { useEffect, useState } from "react";
import { sleeveHeight } from "../data/exhibitLayout";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";

export default function RecordSleeve({ record, index, active, onSelect }) {
  const [label, setLabel] = useState(null);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    let live = true;
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 440;
    const ink = canvas.getContext("2d");
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    function paint() {
      if (!live) return;
      ink.fillStyle = record.color;
      ink.fillRect(0, 0, 384, 440);
      ink.strokeStyle = "#f8e9c8b3";
      ink.lineWidth = 3;
      ink.strokeRect(17, 17, 350, 406);
      ink.fillStyle = "#2b282d";
      ink.beginPath();
      ink.arc(192, 189, 104, 0, Math.PI * 2);
      ink.fill();
      for (let r = 45; r < 100; r += 9) {
        ink.beginPath();
        ink.arc(192, 189, r, 0, Math.PI * 2);
        ink.strokeStyle = "#eee2cd22";
        ink.stroke();
      }
      ink.fillStyle = "#e8c891";
      ink.beginPath();
      ink.arc(192, 189, 34, 0, Math.PI * 2);
      ink.fill();
      ink.fillStyle = "#f6e8c5";
      ink.font = "26px Monocraft, monospace";
      ink.textAlign = "center";
      ink.fillText(String(index + 1).padStart(2, "0"), 192, 55);
      ink.font = record.title.length > 18 ? "23px Monocraft, monospace" : "29px Monocraft, monospace";
      ink.fillText(record.title, 192, 346, 330);
      if (record.artist) {
        ink.font = "23px Monocraft, monospace";
        ink.fillText(record.artist, 192, 390, 330);
      }
      map.needsUpdate = true;
      invalidate();
    }
    paint();
    setLabel(map);
    document.fonts.load("29px Monocraft").then(paint, () => {});
    return () => {
      live = false;
      map.dispose();
    };
  }, [record, index, invalidate]);

  return (
    <group
      name={`record-sleeve-${index + 1}`}
      position={[-0.72 + index * 0.62, active ? sleeveHeight + 0.06 : sleeveHeight, active ? 0.169 : 0.115]}
      rotation={[0, 0, (1.5 - index) * 0.038]}
    >
      <mesh>
        <boxGeometry args={[0.59, 0.68, 0.044]} />
        <meshLambertMaterial color={record.color} />
      </mesh>
      {label && (
        <mesh position={[0, 0, 0.024]} userData={{ exhibitAction: () => onSelect(index) }}>
          <planeGeometry args={[0.58, 0.67]} />
          <meshBasicMaterial map={label} toneMapped={false} />
        </mesh>
      )}
      {active && (
        <mesh position={[0, -0.37, 0.041]}>
          <boxGeometry args={[0.35, 0.037, 0.037]} />
          <meshBasicMaterial color="#f2c880" />
        </mesh>
      )}
    </group>
  );
}
