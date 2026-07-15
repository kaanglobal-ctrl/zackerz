/**
 * Procedural texture factory for the Universe.
 *
 * Every texture is drawn to an offscreen 2D canvas at runtime — no binary
 * assets are fetched, which keeps the bundle tiny and the experience instant.
 *
 * The signature piece is `makeHandDrawnStarTexture`: a handcrafted, slightly
 * imperfect five-point star with a soft gold gradient and a pencil-soft edge.
 * It is the visual identity of ZACKERZ achievement stars — never a flat glyph.
 */
import * as THREE from "three";

export interface StarStyle {
  /** Seed so each star looks individually hand-drawn. */
  seed?: number;
  /** Core fill colors (top → bottom gradient). */
  colors?: [string, string, string];
  /** Outer glow color. */
  glow?: string;
  /** Glow intensity 0..1. */
  glowIntensity?: number;
  /** How "sketched" the outline is (0 = clean, 1 = very rough). */
  rough?: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Draw a single hand-drawn five-point star path onto a 2D context.
 * Points alternate between outer + inner radius with tiny per-point jitter
 * and a gentle rotation so no two stars are identical — handcrafted, not
 * stamped. Returns the center coordinates used.
 */
function traceStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  rng: () => number,
  rough = 0.5
) {
  const spikes = 5;
  const innerRatio = 0.42 + rng() * 0.06; // a touch of variation in point depth
  const inner = outer * innerRatio;
  const rot = -Math.PI / 2 + (rng() - 0.5) * 0.08; // slight tilt
  const step = Math.PI / spikes;

  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    // organic jitter — the "hand-drawn" quality
    const j = (rng() - 0.5) * rough * outer * 0.06;
    const a = rot + i * step;
    const x = cx + Math.cos(a) * (r + j);
    const y = cy + Math.sin(a) * (r + j);
    if (i === 0) ctx.moveTo(x, y);
    else {
      // quadratic curves between points give a softer, drawn-by-hand line
      const prevA = rot + (i - 1) * step;
      const prevR = (i - 1) % 2 === 0 ? outer : inner;
      const mx = cx + Math.cos((prevA + a) / 2) * ((prevR + r) / 2) * 0.92;
      const my = cy + Math.sin((prevA + a) / 2) * ((prevR + r) / 2) * 0.92;
      ctx.quadraticCurveTo(mx, my, x, y);
    }
  }
  ctx.closePath();
}

/**
 * The hand-drawn ZACKERZ star texture — a sprite map (with alpha) used for both
 * achievement stars (with an optional lock overlay drawn separately) and the
 * thousands of decorative background stars (scaled down, lower opacity).
 */
export function makeHandDrawnStarTexture(
  style: StarStyle = {}
): THREE.Texture {
  const {
    seed = Math.floor(Math.random() * 1e9),
    colors = ["#f7e2a6", "#d4a84b", "#a9762f"],
    glow = "#f5d27a",
    glowIntensity = 0.5,
    rough = 0.5,
  } = style;

  const size = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d")!;
  const rng = mulberry32(seed);
  const cx = size / 2;
  const cy = size / 2;

  // soft outer glow halo
  const halo = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.5);
  halo.addColorStop(0, hexToRgba(glow, 0.55 * glowIntensity));
  halo.addColorStop(0.35, hexToRgba(glow, 0.22 * glowIntensity));
  halo.addColorStop(1, hexToRgba(glow, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // the star body — gold radial gradient for a soft metallic sheen
  const outer = size * 0.4;
  traceStarPath(ctx, cx, cy, outer, rng, rough);

  const fill = ctx.createRadialGradient(
    cx - outer * 0.18,
    cy - outer * 0.22,
    outer * 0.05,
    cx,
    cy,
    outer
  );
  fill.addColorStop(0, colors[0]);
  fill.addColorStop(0.55, colors[1]);
  fill.addColorStop(1, colors[2]);
  ctx.fillStyle = fill;
  ctx.fill();

  // a faint inner highlight to read as light catching the surface
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const sheen = ctx.createRadialGradient(
    cx - outer * 0.2,
    cy - outer * 0.25,
    0,
    cx - outer * 0.2,
    cy - outer * 0.25,
    outer * 0.5
  );
  sheen.addColorStop(0, "rgba(255,250,235,0.55)");
  sheen.addColorStop(1, "rgba(255,250,235,0)");
  ctx.fillStyle = sheen;
  traceStarPath(ctx, cx, cy, outer * 0.96, rng, rough);
  ctx.fill();
  ctx.restore();

  // pencil-soft outline
  ctx.lineWidth = Math.max(1, size * 0.006);
  ctx.strokeStyle = "rgba(60,40,10,0.28)";
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A small lock glyph texture, drawn hidden until a star is hovered. */
export function makeLockTexture(color = "#0e1016"): THREE.Texture {
  const size = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d")!;
  const cx = size / 2;

  // soft circular dark glass backdrop
  const bg = ctx.createRadialGradient(cx, cx, 2, cx, cx, size * 0.5);
  bg.addColorStop(0, "rgba(14,16,22,0.92)");
  bg.addColorStop(0.7, "rgba(14,16,22,0.7)");
  bg.addColorStop(1, "rgba(14,16,22,0)");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cx, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // shackle
  ctx.strokeStyle = "rgba(225,222,235,0.92)";
  ctx.lineWidth = size * 0.05;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cx - size * 0.06, size * 0.14, Math.PI, 0);
  ctx.stroke();

  // body
  ctx.fillStyle = "rgba(225,222,235,0.95)";
  const bw = size * 0.3;
  const bh = size * 0.22;
  const r = size * 0.04;
  roundRect(ctx, cx - bw / 2, cx - size * 0.02, bw, bh, r);
  ctx.fill();

  // keyhole
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cx + size * 0.07, size * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - size * 0.012, cx + size * 0.07, size * 0.024, size * 0.06);

  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft radial glow sprite — nebulae, sphere halo, energy. */
export function makeGlowTexture(color = "#ffffff"): THREE.Texture {
  const size = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d")!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, hexToRgba(color, 1));
  g.addColorStop(0.4, hexToRgba(color, 0.5));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft round pinpoint star sprite for background starfields. */
export function makePointStarTexture(): THREE.Texture {
  const size = 64;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d")!;
  const c = size / 2;
  const halo = ctx.createRadialGradient(c, c, 0, c, c, c);
  halo.addColorStop(0, "rgba(255,255,255,1)");
  halo.addColorStop(0.25, "rgba(255,255,255,0.7)");
  halo.addColorStop(0.5, "rgba(255,255,255,0.2)");
  halo.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);
  const core = ctx.createRadialGradient(c, c, 0, c, c, 6);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Shaded ring cross-section: bright core filament, darker falloff edges. */
export function makeRingTexture(): THREE.Texture {
  const w = 64;
  const h = 4;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0.0, "rgba(122,90,26,0)");
  g.addColorStop(0.35, "rgba(217,192,138,0.5)");
  g.addColorStop(0.5, "rgba(255,240,200,1)");
  g.addColorStop(0.65, "rgba(217,192,138,0.5)");
  g.addColorStop(1.0, "rgba(122,90,26,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* --------------------------------- helpers -------------------------------- */

function hexToRgba(hex: string, alpha: number): string {
  if (hex.startsWith("rgba") || hex.startsWith("rgb")) return hex;
  const h = hex.replace("#", "");
  const v =
    h.length === 3
      ? h.split("").map((c) => c + c).join("")
      : h.padEnd(6, "0").slice(0, 6);
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
