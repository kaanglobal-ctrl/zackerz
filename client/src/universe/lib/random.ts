/**
 * Lightweight seeded RNG (mulberry32) so the Universe is deterministic
 * between renders within a session — stars don't reshuffle on re-render —
 * while still feeling organic and non-repeating at runtime.
 */

export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random point on a sphere surface (uniform). */
export function onSphere(
  rng: () => number,
  radius: number,
  out: { x: number; y: number; z: number }
) {
  const u = rng();
  const v = rng();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.max(0, radius);
  out.x = r * Math.sin(phi) * Math.cos(theta);
  out.y = r * Math.sin(phi) * Math.sin(theta);
  out.z = r * Math.cos(phi);
  return out;
}

/** Random point inside a spherical shell [rMin, rMax]. */
export function inShell(
  rng: () => number,
  rMin: number,
  rMax: number,
  out: { x: number; y: number; z: number }
) {
  onSphere(rng, 1, out);
  const r = rMin + rng() * (rMax - rMin);
  out.x *= r;
  out.y *= r;
  out.z *= r;
  return out;
}

export const rand = (rng: () => number, min: number, max: number) =>
  min + rng() * (max - min);

export const pick = <T>(rng: () => number, arr: readonly T[]): T =>
  arr[Math.floor(rng() * arr.length) % arr.length];
