/**
 * Universe Core — central configuration for the ZACKERZ Living Universe.
 *
 * All tunable constants live here so every engine reads from one source of
 * truth: palette, scales, counts, timings and quality tiers. Editing the feel
 * of the Universe should rarely require touching the engine components.
 */

/** The ZACKERZ brand palette, expressed for the Universe. */
export const PALETTE = {
  void: "#04050a", // deep black — the canvas of the Universe
  voidDeep: "#020308",
  gold: "#d4a84b", // medallion gold — achievements, sphere rim
  goldBright: "#f5d27a",
  goldDeep: "#7a5a1a",
  cream: "#f1ede4", // cream — wordmark / type
  creamDim: "rgba(241,237,228,0.62)",
  blue: "#4aa3ff", // cool blue accent — focus, energy
  blueDeep: "#1a2a5c",
  ember: "#5c1f2a", // nebula warmth
  violet: "#3a1f5c",
  teal: "#103040",
  white: "#f6f4ff",
} as const;

/** Quality tiers — chosen at runtime by the Performance Engine. */
export type QualityTier = "cinematic" | "balanced" | "light" | "minimal";

export interface QualityProfile {
  tier: QualityTier;
  /** Max device pixel ratio the renderer will use. */
  dpr: [number, number];
  /** Multiplier applied to all particle / star counts. */
  density: number;
  /** Whether post-processing (bloom + vignette) is enabled. */
  postFX: boolean;
  /** Whether shooting stars + rare events spawn. */
  rareEvents: boolean;
  /** Energy particle count emitted by the Sphere. */
  sphereParticles: number;
  /** MSAA-style antialias on the canvas. */
  antialias: boolean;
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  cinematic: {
    tier: "cinematic",
    dpr: [1, 2],
    density: 1,
    postFX: true,
    rareEvents: true,
    sphereParticles: 220,
    antialias: true,
  },
  balanced: {
    tier: "balanced",
    dpr: [1, 1.5],
    density: 0.66,
    postFX: true,
    rareEvents: true,
    sphereParticles: 140,
    antialias: true,
  },
  light: {
    tier: "light",
    dpr: [1, 1.25],
    density: 0.42,
    postFX: true,
    rareEvents: false,
    sphereParticles: 80,
    antialias: false,
  },
  minimal: {
    tier: "minimal",
    dpr: [0.75, 1],
    density: 0.28,
    postFX: false,
    rareEvents: false,
    sphereParticles: 36,
    antialias: false,
  },
};

/** Cinematic timing (seconds) for the intro sequence. */
export const INTRO_TIMING = {
  blackHold: 0.9, // pure black silence before anything
  starsFade: 3.2, // stars slowly appear
  sphereEmerge: 4.2, // sphere emerges from darkness
  wordmark: 6.0, // ZACKERZ wordmark settles in
  total: 7.5, // intro considered complete
} as const;

/** Camera breathing amplitude (world units). */
export const CAMERA = {
  baseZ: 6.2,
  driftRadius: 0.45,
  parallaxStrength: 0.5,
  breatheSpeed: 0.18,
} as const;

/** The Zackerz Sphere. */
export const SPHERE = {
  radius: 1.5,
  pulseSpeed: 0.7,
  pulseAmp: 0.03,
  pointerInfluence: 0.16,
  rotationSpeed: 0.04,
} as const;

/** Achievement star shell — radius on which achievement stars live. */
export const ACHIEVEMENT_SHELL = {
  radius: 4.6,
  decorativeRadius: 9.5,
  decorativeCount: 90, // hand-drawn decorative stars scattered in the foreground
  hoverScale: 1.35,
  lockRevealDelay: 0.35,
} as const;
