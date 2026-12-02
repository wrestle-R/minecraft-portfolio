// The first right-hand alcove is bounded by timber at z = -7 and -3.
export const pond = {
  x: 4.5, z: -5, halfWidth: 1.5, halfDepth: 2,
  waterHalfWidth: 0.95, waterHalfDepth: 1.42, rimHeight: 0.62,
};

export function pondFloor(x, z) {
  const dx = Math.abs(x - pond.x), dz = Math.abs(z - pond.z);
  if (dx > pond.halfWidth || dz > pond.halfDepth) return 0;
  if (dx < pond.waterHalfWidth && dz < pond.waterHalfDepth) return null;
  return pond.rimHeight;
}
