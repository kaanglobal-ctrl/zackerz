/**
 * Universe Core — scene composition.
 *
 * Assembles every engine inside the Canvas: the breathing camera, cinematic
 * lighting, the deep background universe (starfields, nebulae, dust, distant
 * planets, shooting stars, thousands of hand-drawn stars), the living Zackerz
 * Sphere, the achievement-star constellation, and post-processing.
 *
 * A tiny driver system advances the intro timeline and smooths the shared
 * pointer so every engine reads one coherent, damped cursor.
 */
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useUniverse } from "../UniverseContext";
import { INTRO_TIMING } from "../config";
import { damp } from "../lib/easings";
import { BreathingCamera } from "./BreathingCamera";
import { Lighting } from "./Lighting";
import { PostFX } from "./PostFX";
import { StarField } from "../atmosphere/StarField";
import { DecorativeStars } from "../atmosphere/DecorativeStars";
import { Nebulae } from "../atmosphere/Nebulae";
import { CosmicDust } from "../atmosphere/CosmicDust";
import { DistantPlanets } from "../atmosphere/DistantPlanets";
import { ShootingStars } from "../atmosphere/ShootingStars";
import { ZackerzSphere } from "./ZackerzSphere";
import { AchievementStars } from "./AchievementStars";

function IntroAndPointerDriver() {
  const { pointer, introStart, introProgress, reduced } = useUniverse();
  useFrame((_, delta) => {
    // smooth the shared pointer (frame-rate independent)
    if (!reduced) {
      pointer.current.x = damp(pointer.current.x, pointer.current.tx, 0.25, delta);
      pointer.current.y = damp(pointer.current.y, pointer.current.ty, 0.25, delta);
    } else {
      pointer.current.x = 0;
      pointer.current.y = 0;
    }
    // advance the intro timeline
    const start = introStart.current;
    if (start > 0) {
      const elapsed = (performance.now() - start) / 1000;
      introProgress.current = Math.min(
        1,
        Math.max(0, elapsed / INTRO_TIMING.total)
      );
    }
  });
  return null;
}

export function UniverseScene() {
  const { quality, reportFps } = useUniverse();
  const fogRef = useRef(null);
  void fogRef;

  return (
    <>
      <PerformanceMonitor
        onChange={({ fps }) => reportFps?.(fps)}
      />
      <IntroAndPointerDriver />
      <BreathingCamera />
      <Lighting />

      {/* the deep background universe */}
      <StarField />
      <DecorativeStars />
      <Nebulae />
      <DistantPlanets />
      <CosmicDust />
      {quality.rareEvents && <ShootingStars />}

      {/* the living centerpiece + the achievement constellation */}
      <ZackerzSphere />
      <AchievementStars />

      <PostFX />
    </>
  );
}
