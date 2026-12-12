import { HOUSE } from "../data/layout.js";
import { exhibitBoxes, exhibitGapSquared } from "../data/exhibitLayout.js";
import { pondFloor } from "../data/pond.js";
import gatewayBoxes from "../assets/models/gateway-collision.json" with { type: "json" };
import lanterns from "../assets/models/lanterns.json" with { type: "json" };
import { snowbankZ } from "../data/clearing.js";

const standingLanterns = lanterns.filter(lantern => lantern.floor);
const stairLanternBoxes = lanterns.flatMap(lantern => lantern.boxes ?? []);
const ravineAvatarClearance = 0.68;
// Doorway clearance includes the shield and trident carried beside the body.
const gatewayAvatarClearance = 0.8;
const standingHeight = 1.8;

function clearsEntranceTerrain(x, z, radius) {
  if (z < HOUSE.stairStart) return true;
  // The inner faces of the rail posts sit at x=±3.75. The banks end at z=24.
  if (z <= HOUSE.stairEnd) return Math.abs(x) < 3.75 - radius;
  const dx = Math.max(0, 4 - Math.abs(x));
  const dz = Math.max(0, z - 24);
  return dx * dx + dz * dz >= radius * radius;
}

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
  if (z < HOUSE.back + r || z > snowbankZ(x) - r) return null;
  if (!clearsEntranceTerrain(x, z, r)) return null;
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
  if (z < HOUSE.stairStart) return Math.abs(x) < 4.5 - r ? 0 : null;
  if (z <= HOUSE.stairEnd) return -(z - HOUSE.stairStart) / 2;
  const halfWidth = z >= 24 ? 9 : 7;
  return Math.abs(x) < halfWidth - r ? HOUSE.ground : null;
}

function clearsExhibits(x, z) {
  // Reserve a little more room for the avatar's armor at the displays.
  return !exhibitBoxes.some(box => exhibitGapSquared(x, z, box) < (HOUSE.radius + 0.09) ** 2);
}

export function cameraClearsObstacles(x, y, z) {
  const clearance = 0.17;
  const overlaps = box =>
    Math.abs(y - box[1]) < box[4] / 2 + clearance && exhibitGapSquared(x, z, box) < clearance ** 2;
  return !exhibitBoxes.some(overlaps)
    && !gatewayBoxes.some(overlaps)
    && (z < HOUSE.stairStart || z > HOUSE.stairEnd || !stairLanternBoxes.some(overlaps));
}

function walkerFloor(x, z, feetHeight, height = standingHeight) {
  if (z > HOUSE.stairEnd && !clearsEntranceTerrain(x, z, ravineAvatarClearance)) return null;
  const floor = floorAt(x, z);
  if (floor === null || !clearsExhibits(x, z)) return null;
  if (z > -gatewayAvatarClearance && z < HOUSE.stairStart + gatewayAvatarClearance
      && gatewayBoxes.some(box => exhibitGapSquared(x, z, box) < gatewayAvatarClearance ** 2)) return null;
  if (z < HOUSE.stairStart || z > HOUSE.stairEnd) return floor;

  const feet = feetHeight ?? floor;
  const head = feet + height;
  const touchesLantern = stairLanternBoxes.some(box =>
    feet < box[1] + box[4] / 2 && head > box[1] - box[4] / 2
      && exhibitGapSquared(x, z, box) < HOUSE.radius ** 2);
  return touchesLantern ? null : floor;
}

export function placeWalker(position) {
  const [x, , z] = position;
  if (walkerFloor(x, z) !== null) return position;
  // Bring old positions inside a bank or a display back toward the center of the path.
  const direction = Math.sign(x);
  const start = Math.min(Math.abs(x), HOUSE.halfWidth + 3);
  for (let offset = 0; offset < start; offset += 0.05) {
    const candidate = direction * (start - offset);
    const floor = walkerFloor(candidate, z);
    if (floor !== null) return [candidate, floor + HOUSE.eye, z];
  }
  const floor = walkerFloor(0, z);
  return floor === null ? null : [0, floor + HOUSE.eye, z];
}

export function moveWalker(position, dx, dz, feetHeight = position[1] - HOUSE.eye, height = standingHeight) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (HOUSE.radius / 2)));
  let [x, , z] = position;
  const canStand = (x, z) => {
    const floor = walkerFloor(x, z, feetHeight, height);
    return floor !== null && (floor <= 0 || feetHeight + 0.001 >= floor);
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
