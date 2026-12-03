import { HOUSE } from "../data/layout.js";
import { exhibitBoxes } from "../data/exhibitLayout.js";
import { pondFloor } from "../data/pond.js";
import lanterns from "../assets/models/lanterns.json" with { type: "json" };

const standingLanterns = lanterns.filter(lantern => lantern.floor);

function interiorFloor(x, z) {
  for (const { position: [centerX, , centerZ], floor } of standingLanterns) {
    const dx = Math.max(0, Math.abs(x - centerX) - floor.halfWidth);
    const dz = Math.max(0, Math.abs(z - centerZ) - floor.halfWidth);
    if (dx * dx + dz * dz < HOUSE.radius ** 2) return floor.height;
  }
  return pondFloor(x, z);
}

export function floorAt(x, z) {
  const r = HOUSE.radius;
  if (z < HOUSE.back + r || z > 25 - r) return null;
  if (z > -28.1 && z < -25.9 && Math.abs(x) > 3.7) return null;
  for (const center of [-5, -10, -15, -20, -25]) {
    if (Math.abs(z - center) > 1.7 + r) continue;
    if (Math.abs(x + 4.4) < 0.48 + r || (center <= -15 && Math.abs(x - 4.4) < 0.48 + r)) return null;
  }
  // Timber frames and the solid side partitions between display alcoves.
  for (const front of [-2, -7, -12, -17, -22, -27]) {
    if (
      z > front - 1 - r &&
      z < front + r &&
      (x < -3 + r || (x > 3 - r && ![-17, -22].includes(front)))
    )
      return null;
  }
  if (z > -r && z < 3.4 + r && Math.abs(x) > 3 - r) return null;
  if (z < 0) return Math.abs(x) < HOUSE.halfWidth - 0.7 - r ? interiorFloor(x, z) : null;
  if (z < 4) return Math.abs(x) < 4.5 - r ? 0 : null;
  if (z <= 16) return Math.abs(x) < 3.5 - r ? -(z - 4) / 2 : null;
  return Math.abs(x) < 7 - r ? -6 : null;
}

function overlapsFootprint(x, z, [centerX, , centerZ, width, , depth], radius) {
  const dx = Math.max(0, Math.abs(x - centerX) - width / 2);
  const dz = Math.max(0, Math.abs(z - centerZ) - depth / 2);
  return dx * dx + dz * dz < radius * radius;
}

function clearsExhibits(x, z) {
  // Reserve a little more room for the avatar's armor at the displays.
  return !exhibitBoxes.some(box => overlapsFootprint(x, z, box, HOUSE.radius + 0.09));
}

export function cameraClearsExhibits(x, y, z) {
  const clearance = 0.17;
  return !exhibitBoxes.some(box =>
    Math.abs(y - box[1]) < box[4] / 2 + clearance && overlapsFootprint(x, z, box, clearance));
}

export function positionOutsideExhibits(position) {
  const [x, , z] = position;
  if (clearsExhibits(x, z)) return position;
  // All of these fixtures are in right-hand alcoves. Return old saved positions to the aisle.
  for (let candidate = x - 0.05; candidate >= 0; candidate -= 0.05) {
    const floor = floorAt(candidate, z);
    if (floor !== null && clearsExhibits(candidate, z)) return [candidate, floor + HOUSE.eye, z];
  }
  return position;
}

export function moveWalker(position, dx, dz, feetHeight = position[1] - HOUSE.eye) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (HOUSE.radius / 2)));
  let [x, , z] = position;
  const canStand = (x, z) => {
    const floor = floorAt(x, z);
    return floor !== null && (floor <= 0 || feetHeight + 0.001 >= floor) && clearsExhibits(x, z);
  };
  for (let i = 0; i < steps; i++) {
    if (canStand(x + dx / steps, z)) x += dx / steps;
    if (canStand(x, z + dz / steps)) z += dz / steps;
  }
  return [x, (floorAt(x, z) ?? -6) + HOUSE.eye, z];
}
export function createController() {
  return {
    progress: 0,
    target: 0,
    yaw: 0,
    pitch: 0,
    mode: "tour",
    paused: false,
    locked: false,
    sensitivity: 0.0012,
    lookTouch: false,
    keys: new Set(),
    drag: null,
    moved: false,
    position: [0, -4.35, 23],
    saved: 0,
    jump: true,
  };
}
