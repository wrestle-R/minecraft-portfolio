// The snowbank curves back toward the ravine walls on either side.
export function snowbankZ(x) {
  return 30 - Math.min(6, Math.floor(x * x / 20));
}
