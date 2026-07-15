/**
 * Performance Engine + Interaction Engine — runtime hooks.
 *
 * - useReducedMotion: respects the OS-level setting; when true, the Universe
 *   is calmer (fewer particles, no parallax drift) but never broken.
 * - useQualityTier: picks a QualityProfile from device signals (memory, cores,
 *   viewport, coarse pointer, reduced motion) and lets drei's PerformanceMonitor
 *   downgrade it live on sustained low FPS.
 * - usePointer: smoothed, normalized pointer (-1..1) shared across engines so
 *   the camera, sphere and particles all react to one coherent cursor.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  QUALITY_PROFILES,
  type QualityProfile,
  type QualityTier,
} from "../config";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function useIsTouch(): boolean {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    setTouch(coarse || "ontouchstart" in window);
  }, []);
  return touch;
}

/** Initial quality guess from device capabilities, before runtime adaptation. */
export function pickInitialTier(reduced: boolean, isTouch: boolean): QualityTier {
  if (reduced) return "minimal";
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 4;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;

  if (isTouch || (mem != null && mem <= 4) || cores <= 4 || vw < 640) {
    return "light";
  }
  if ((mem != null && mem <= 8) || cores <= 6 || vw < 1280) {
    return "balanced";
  }
  return "cinematic";
}

export function useQuality(reduced: boolean, isTouch: boolean): {
  profile: QualityProfile;
  setTier: (t: QualityTier) => void;
  reportFps: (fps: number) => void;
} {
  const [tier, setTier] = useState<QualityTier>(() =>
    pickInitialTier(reduced, isTouch)
  );

  // React to changes in reduced-motion / touch (e.g. user toggles OS setting).
  useEffect(() => {
    setTier(pickInitialTier(reduced, isTouch));
  }, [reduced, isTouch]);

  // If reduced motion is on, force minimal regardless of device.
  const effectiveTier: QualityTier = reduced ? "minimal" : tier;
  const profile = useMemo(
    () => QUALITY_PROFILES[effectiveTier],
    [effectiveTier]
  );

  // Sustained-low-FPS downgrade (called from PerformanceMonitor's onDecline).
  const lastDowngrade = useRef(0);
  const reportFps = (fps: number) => {
    if (fps < 30 && Date.now() - lastDowngrade.current > 8000) {
      lastDowngrade.current = Date.now();
      setTier((prev) =>
        prev === "cinematic"
          ? "balanced"
          : prev === "balanced"
            ? "light"
            : prev === "light"
              ? "minimal"
              : prev
      );
    }
  };

  return { profile, setTier, reportFps };
}

/**
 * Smoothed normalized pointer. Components read `pointer.current` inside
 * useFrame; the raw value is updated by a single window listener.
 */
export function usePointer() {
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return pointer;
}
