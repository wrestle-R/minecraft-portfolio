import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from "three";
import { floorAt } from "../controls/navigation";

const radius = 0.215;
const home = [4.42, radius, -10.98];
const up = new Vector3(0, 1, 0);

function makePanels() {
  const ico = new IcosahedronGeometry(1);
  const source = ico.attributes.position;
  const vertices = new Map();
  const faces = [];
  const panelPoint = (a, b) =>
    a
      .clone()
      .lerp(b, 1 / 3)
      .normalize();
  for (let i = 0; i < source.count; i += 3) {
    const sides = [0, 1, 2].map((n) => new Vector3().fromBufferAttribute(source, i + n));
    const hexagon = [];
    sides.forEach((a, n) => {
      const b = sides[(n + 1) % 3];
      const point = panelPoint(a, b);
      hexagon.push(point, panelPoint(b, a));
      const key = a
        .toArray()
        .map((value) => value.toFixed(4))
        .join();
      if (!vertices.has(key)) vertices.set(key, { normal: a, points: new Map() });
      vertices.get(key).points.set(
        point
          .toArray()
          .map((value) => value.toFixed(4))
          .join(),
        point,
      );
    });
    faces.push([hexagon, i % 21 === 0 ? "#d18a54" : "#e4ddd0"]);
  }
  ico.dispose();
  for (const { normal, points } of vertices.values()) {
    const boundary = [...points.values()];
    const xAxis = boundary[0].clone().projectOnPlane(normal).normalize();
    const yAxis = normal.clone().cross(xAxis);
    const angle = (point) => Math.atan2(point.dot(yAxis), point.dot(xAxis));
    faces.push([boundary.sort((a, b) => angle(a) - angle(b)), "#21374d"]);
  }
  const position = [],
    normals = [],
    colors = [];
  for (const [boundary, tint] of faces) {
    const center = boundary.reduce((sum, v) => sum.add(v), new Vector3()).normalize();
    const color = new Color(tint);
    const rim = boundary.map((p) => p.clone().lerp(center, 0.046).normalize());
    for (let i = 0; i < rim.length; i++) {
      const a = rim[i],
        b = rim[(i + 1) % rim.length];
      const ordered = a.clone().cross(b).dot(center) >= 0 ? [a, b] : [b, a];
      for (const point of [center, ...ordered]) {
        normals.push(point.x, point.y, point.z);
        position.push(point.x * radius, point.y * radius, point.z * radius);
        colors.push(color.r, color.g, color.b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

export default function Football({ controller, onBallMoved }) {
  const mesh = useRef(null);
  const contact = useRef(false);
  const moved = useRef(false);
  const velocity = useRef(new Vector3());
  const direction = useRef(new Vector3());
  const invalidate = useThree((state) => state.invalidate);
  const panels = useMemo(makePanels, []);
  useEffect(() => () => panels.dispose(), [panels]);
  useEffect(() => {
    controller.resetFootball = () => {
      mesh.current.position.set(...home);
      mesh.current.rotation.set(0, 0, 0);
      velocity.current.set(0, 0, 0);
      contact.current = true;
      moved.current = false;
      onBallMoved(false);
      invalidate();
    };
    return () => {
      controller.resetFootball = null;
      onBallMoved(false);
    };
  }, [controller, invalidate, onBallMoved]);

  function kick(strength) {
    const ball = mesh.current.position;
    const [x, , z] = controller.position;
    direction.current.set(ball.x - x, 0, ball.z - z).normalize();
    velocity.current.addScaledVector(direction.current, strength).clampLength(0, 6.2);
    invalidate();
  }

  useFrame(({ invalidate: redraw }, delta) => {
    if (document.hidden || controller.mode !== "explore") return;
    const body = mesh.current,
      ball = body.position,
      speed = velocity.current;
    const [x, y, z] = controller.position;
    const close =
      Math.abs(y - 1.65 - (ball.y - radius)) < 0.65 && Math.hypot(ball.x - x, ball.z - z) < 0.63;
    if (close && !contact.current) kick(2.5);
    contact.current = close;
    if (speed.lengthSq() < 0.0025) return;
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
    ball.y = Math.max(surface + radius, ball.y - 4.1 * step);
    const roll = direction.current.set(ball.x - oldX, 0, ball.z - oldZ);
    const distance = roll.length();
    if (distance > 0.0001) body.rotateOnWorldAxis(roll.normalize().cross(up), -distance / radius);
    speed.multiplyScalar(Math.exp(-1.5 * step));
    if (!moved.current && Math.hypot(ball.x - home[0], ball.z - home[2]) > 0.15) {
      moved.current = true;
      onBallMoved(true);
    }
    redraw();
  });

  function kickFromClick() {
    const [x, , z] = controller.position;
    if (Math.hypot(mesh.current.position.x - x, mesh.current.position.z - z) < 2.2) kick(5.1);
  }
  return (
    <group ref={mesh} name="rollable-football" position={home}>
      <mesh userData={{ exhibitAction: kickFromClick }}>
        <sphereGeometry args={[radius * 0.934, 20, 14]} />
        <meshStandardMaterial color="#252523" roughness={0.87} />
      </mesh>
      <mesh geometry={panels} userData={{ exhibitAction: kickFromClick }}>
        <meshStandardMaterial vertexColors roughness={0.63} />
      </mesh>
    </group>
  );
}
