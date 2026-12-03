import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, TextureLoader, Vector3 } from "three";
import footballPhoto from "../assets/textures/interests/football.webp";
import { footballStandBase, footballStandPosition } from "../data/exhibitLayout";
import { floorAt } from "../controls/navigation";
import VoxelBlocks from "./VoxelBlocks";

const radius = 0.215;
const standHeight = 0.27;
const home = [footballStandPosition[0], radius + standHeight, footballStandPosition[2]];
const kickContactMs = 170;
const stand = [
  footballStandBase,
  [0, 0.123, 0, 0.4, 0.12, 0.39, "#78533a"],
  [0, 0.202, 0, 0.52, 0.052, 0.5, "#a37d4d"],
  [0, 0.233, 0, 0.43, 0.074, 0.41, "#393330"],
  [0, 0.092, 0.249, 0.29, 0.06, 0.016, "#b58b55"],
];
const up = new Vector3(0, 1, 0);

function wrapFootball(image) {
  // Sample the supplied front view onto both hemispheres so the design stays on the ball as it rolls.
  const sample = document.createElement("canvas");
  sample.width = image.width;
  sample.height = image.height;
  const source = sample.getContext("2d", { willReadFrequently: true });
  source.drawImage(image, 0, 0);
  const pixels = source.getImageData(0, 0, sample.width, sample.height).data;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const frame = ctx.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    const theta = ((y + 0.5) * Math.PI) / canvas.height;
    const py = Math.round(140 - 111 * Math.cos(theta));
    for (let x = 0; x < canvas.width; x++) {
      const phi = ((x + 0.5) * Math.PI * 2) / canvas.width;
      const px = Math.round(139.5 + 111 * Math.sin(theta) * Math.sin(phi));
      const from = (py * sample.width + px) * 4,
        to = (y * canvas.width + x) * 4;
      frame.data[to] = pixels[from];
      frame.data[to + 1] = pixels[from + 1];
      frame.data[to + 2] = pixels[from + 2];
      frame.data[to + 3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export default function Football({ controller, onBallMoved }) {
  const mesh = useRef(null);
  const contact = useRef(false);
  const queued = useRef(null);
  const vertical = useRef(0);
  const moved = useRef(false);
  const velocity = useRef(new Vector3());
  const direction = useRef(new Vector3());
  const invalidate = useThree((state) => state.invalidate);
  const photo = useLoader(TextureLoader, footballPhoto);
  const skin = useMemo(() => wrapFootball(photo.image), [photo]);
  useEffect(() => () => skin.dispose(), [skin]);
  useEffect(() => {
    controller.resetFootball = () => {
      mesh.current.position.set(...home);
      mesh.current.rotation.set(0, 0, 0);
      velocity.current.set(0, 0, 0);
      contact.current = true;
      vertical.current = 0;
      queued.current = null;
      controller.ballKick = null;
      moved.current = false;
      onBallMoved(false);
      invalidate();
    };
    return () => {
      controller.resetFootball = null;
      onBallMoved(false);
    };
  }, [controller, invalidate, onBallMoved]);

  useEffect(() => {
    const kick = () => {
      const ball = mesh.current.position;
      const [x, y, z] = controller.position;
      if (
        queued.current ||
        Math.hypot(ball.x - x, ball.z - z) > 1.55 ||
        Math.abs(ball.y - y + 1.65) > 0.83
      )
        return;
      const at = performance.now();
      const yaw = Math.atan2(x - ball.x, z - ball.z);
      controller.ballKick = { at, yaw };
      queued.current = { at, yaw };
      invalidate();
    };
    controller.kickFootball = kick;
    return () => {
      controller.kickFootball = null;
      controller.ballKick = null;
    };
  }, [controller, invalidate]);

  useFrame(({ invalidate: redraw }, delta) => {
    if (document.hidden || controller.mode !== "explore") return;
    const body = mesh.current,
      ball = body.position,
      speed = velocity.current;
    const [x, y, z] = controller.position;
    const close =
      Math.abs(y - 1.65 - (ball.y - radius)) < 0.65 && Math.hypot(ball.x - x, ball.z - z) < 0.63;
    if (close && !contact.current && moved.current && !queued.current) {
      direction.current.set(ball.x - x, 0, ball.z - z).normalize();
      speed.addScaledVector(direction.current, 2).clampLength(0, 5.8);
    }
    contact.current = close;
    if (queued.current) {
      const { at, yaw } = queued.current;
      if (performance.now() - at < kickContactMs) {
        redraw();
        return;
      }
      speed.set(-Math.sin(yaw) * 5.15, 0, -Math.cos(yaw) * 5.15);
      vertical.current = 2.0;
      queued.current = null;
      if (!moved.current) {
        moved.current = true;
        onBallMoved(true);
      }
    }
    if (!moved.current || (speed.lengthSq() < 0.0025 && !vertical.current)) return;
    const step = Math.min(delta, 0.035);
    const oldX = ball.x,
      oldZ = ball.z;
    const floor = floorAt(oldX, oldZ) ?? 0;
    function canRoll(x, z) {
      const height = floorAt(x, z);
      return height !== null && height <= floor + 0.12;
    }
    const nextX = oldX + speed.x * step;
    if (canRoll(nextX, oldZ)) ball.x = nextX;
    else speed.x *= -0.55;
    const nextZ = oldZ + speed.z * step;
    if (canRoll(ball.x, nextZ)) ball.z = nextZ;
    else speed.z *= -0.55;
    const surface = floorAt(ball.x, ball.z) ?? floor;
    vertical.current -= 9.8 * step;
    ball.y += vertical.current * step;
    if (ball.y <= surface + radius) {
      ball.y = surface + radius;
      vertical.current = vertical.current < -0.8 ? -vertical.current * 0.29 : 0;
    }
    const roll = direction.current.set(ball.x - oldX, 0, ball.z - oldZ);
    const distance = roll.length();
    if (distance > 0.0001) body.rotateOnWorldAxis(roll.normalize().cross(up), -distance / radius);
    speed.multiplyScalar(Math.exp((vertical.current ? -0.5 : -1.5) * step));
    redraw();
  });

  const action = { exhibitAction: () => controller.kickFootball?.() };
  return (
    <>
      <group name="football-stand" position={footballStandPosition}>
        <VoxelBlocks blocks={stand} />
      </group>
      <group ref={mesh} name="rollable-football" position={home}>
        <mesh userData={action}>
          <sphereGeometry args={[radius, 40, 28]} />
          <meshStandardMaterial map={skin} roughness={0.63} />
        </mesh>
      </group>
    </>
  );
}
