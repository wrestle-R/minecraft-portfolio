import { exhibitBoxes, exhibitGapSquared } from "../data/exhibitLayout.js";
import { HOUSE } from "../data/layout.js";
import { floorAt } from "./navigation.js";

export const footballRadius = 0.215;

const gravity = 9.81;
const treadDepth = 0.5;
const treadRise = 0.25;
const stairGrade = treadRise / treadDepth;
const downhillAcceleration = gravity * (5 / 7) * stairGrade / (1 + stairGrade ** 2);
const contactTolerance = 0.002;

function onStairs(z) {
  return z >= HOUSE.stairStart && z < HOUSE.stairEnd;
}

function groundSupport(x, z) {
  const floor = floorAt(x, z);
  if (floor === null) return null;
  if (!onStairs(z)) return floor + footballRadius;

  // The visible stair model drops halfway through each half-block, including the first one.
  const distance = z - HOUSE.stairStart + treadDepth / 2;
  const tread = Math.floor(distance / treadDepth);
  const fromEdge = distance - tread * treadDepth;
  const height = -tread * treadRise;
  if (tread === 0 || fromEdge >= footballRadius) return height + footballRadius;
  return Math.max(height + footballRadius, height + treadRise + Math.sqrt(footballRadius ** 2 - fromEdge ** 2));
}

function supportAt(x, y, z) {
  let support = groundSupport(x, z);
  if (support === null) return null;
  for (const box of exhibitBoxes) {
    const top = box[1] + box[4] / 2;
    if (y < top || top + footballRadius <= support) continue;
    const gap = exhibitGapSquared(x, z, box);
    if (gap < footballRadius ** 2) support = Math.max(support, top + Math.sqrt(footballRadius ** 2 - gap));
  }
  return support;
}

function canRollTo(x, y, z) {
  const support = groundSupport(x, z);
  if (support === null || support > y + contactTolerance) return false;
  const radius = footballRadius - contactTolerance;
  return !exhibitBoxes.some(box => {
    const dy = Math.max(0, Math.abs(y - box[1]) - box[4] / 2);
    return dy * dy + exhibitGapSquared(x, z, box) < radius ** 2;
  });
}

export function stepFootball(position, velocity, delta) {
  const duration = Math.min(delta, 0.1);
  const count = Math.max(1, Math.ceil(duration * 120));
  const dt = duration / count;
  for (let i = 0; i < count; i++) {
    const support = supportAt(position.x, position.y, position.z);
    if (support === null) {
      velocity.set(0, 0, 0);
      return false;
    }

    const grounded = position.y <= support + contactTolerance && velocity.y <= 0;
    const downhill = grounded && onStairs(position.z);
    if (grounded && !downhill && !velocity.lengthSq()) return i > 0;
    if (downhill) velocity.z += downhillAcceleration * dt;

    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed) {
      const resistance = grounded ? 0.62 + 0.045 * speed ** 2 : 0.09 * speed;
      const retained = Math.max(0, 1 - resistance * dt / speed);
      velocity.x *= retained;
      velocity.z *= retained;
    }

    const x = position.x + velocity.x * dt;
    if (velocity.x && canRollTo(x, position.y, position.z)) position.x = x;
    else velocity.x *= -0.48;
    const z = position.z + velocity.z * dt;
    if (velocity.z && canRollTo(position.x, position.y, z)) position.z = z;
    else velocity.z *= -0.48;

    const nextSupport = supportAt(position.x, position.y, position.z) ?? support;
    velocity.y -= gravity * dt;
    position.y += velocity.y * dt;
    if (position.y <= nextSupport) {
      position.y = nextSupport;
      velocity.y = velocity.y < -0.85 ? -velocity.y * 0.36 : 0;
    }
  }
  return true;
}
