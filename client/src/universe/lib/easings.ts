/**
 * Animation Engine — easing curves.
 *
 * Physical, cinematic easing. Nothing linear, nothing mechanical.
 * Every transition in the Universe routes through these.
 */

export type Easing = (t: number) => number;

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** ease-out cubic — soft settle. */
export const easeOutCubic: Easing = (t) => 1 - Math.pow(1 - clamp01(t), 3);

/** ease-in-out cubic — symmetric, physical. */
export const easeInOutCubic: Easing = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** ease-out quint — premium, confident deceleration. */
export const easeOutQuint: Easing = (t) => 1 - Math.pow(1 - clamp01(t), 5);

/** ease-out expo — dramatic, cinematic arrivals. */
export const easeOutExpo: Easing = (t) =>
  clamp01(t) === 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t));

/** ease-in-out sine — extremely gentle, for breathing. */
export const easeInOutSine: Easing = (t) =>
  -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;

/**
 * Frame-rate-independent lerp. Use inside useFrame with delta.
 * `halfLife` is the seconds for the value to close half the remaining gap.
 */
export const damp = (
  current: number,
  target: number,
  halfLife: number,
  delta: number
): number => {
  if (halfLife <= 0) return target;
  const t = 1 - Math.pow(0.5, delta / halfLife);
  return current + (target - current) * t;
};

export const dampVec3 = (
  cur: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  halfLife: number,
  delta: number
) => {
  cur.x = damp(cur.x, target.x, halfLife, delta);
  cur.y = damp(cur.y, target.y, halfLife, delta);
  cur.z = damp(cur.z, target.z, halfLife, delta);
};
