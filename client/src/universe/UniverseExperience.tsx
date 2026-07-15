/**
 * Universe Core — the top-level ZACKERZ Living Universe experience.
 *
 * Owns the React Three Fiber Canvas, the shared engine context, the cinematic
 * intro gate + ambient audio, and the minimal UI overlay. This is the single
 * entry point rendered on the /universe route (the "Genesis" variant).
 *
 * Every engine is a separate, reusable module; this component only stitches
 * them together and owns the cross-cutting state (pointer, quality, intro
 * timeline, achievements, audio) that the engines read from context.
 */
import { Suspense, useMemo, useRef, useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import "./universe.css";
import {
  UniverseProvider,
  type UniverseContextValue,
  type FocusState,
} from "./UniverseContext";
import {
  useReducedMotion,
  useIsTouch,
  useQuality,
  usePointer,
} from "./hooks/useUniverseHooks";
import { useAmbientAudio } from "./hooks/useAmbientAudio";
import { useAchievementState } from "./hooks/useAchievementState";
import { ACHIEVEMENTS } from "./data/achievements";
import { UniverseScene } from "./scene/UniverseScene";
import { UniverseOverlay } from "./ui/UniverseOverlay";

export default function UniverseExperience() {
  const reduced = useReducedMotion();
  const isTouch = useIsTouch();
  const { profile, reportFps } = useQuality(reduced, isTouch);
  const pointer = usePointer();
  const introStart = useRef(0);
  const introProgress = useRef(0);
  const achievements = useAchievementState();
  const audio = useAmbientAudio();
  const [entered, setEntered] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const focusRef = useRef<FocusState>({ id: null, obj: null });
  const [focusId, setFocusId] = useState<string | null>(null);

  const enter = useCallback(() => {
    audio.start();
    introStart.current = performance.now();
    setEntered(true);
  }, [audio]);

  const setFocus = useCallback(
    (id: string | null, obj: THREE.Object3D | null) => {
      focusRef.current = { id, obj };
      setFocusId(id);
    },
    []
  );

  const ctx = useMemo<UniverseContextValue>(
    () => ({
      quality: profile,
      reduced,
      isTouch,
      pointer,
      introStart,
      introProgress,
      achievements: {
        list: ACHIEVEMENTS,
        isUnlocked: achievements.isUnlocked,
        unlock: achievements.unlock,
        justUnlocked: achievements.justUnlocked,
      },
      reportFps,
      focusRef,
      focusId,
      setFocus,
    }),
    [
      profile,
      reduced,
      isTouch,
      pointer,
      achievements.isUnlocked,
      achievements.unlock,
      achievements.justUnlocked,
      reportFps,
      focusId,
      setFocus,
    ]
  );

  if (webglFailed) {
    return (
      <div className="zk-universe-root" style={{ background: "#04050a" }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "rgba(241,237,228,0.6)",
            fontFamily: "var(--font-serif), Georgia, serif",
            fontSize: "1.4rem",
            letterSpacing: "0.3em",
          }}
        >
          ZACKERZ
        </div>
      </div>
    );
  }

  return (
    <div className="zk-universe-root">
      <Canvas
        className="zk-universe-canvas"
        dpr={profile.dpr}
        gl={{
          antialias: profile.antialias,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        camera={{ fov: 55, near: 0.1, far: 120, position: [0, 0, 11] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.12;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerMissed={() => setFocus(null, null)}
        onError={() => setWebglFailed(true)}
      >
        <color attach="background" args={["#04050a"]} />
        <fog attach="fog" args={["#04050a", 18, 60]} />
        <Suspense fallback={null}>
          <UniverseProvider value={ctx}>
            <UniverseScene />
          </UniverseProvider>
        </Suspense>
      </Canvas>

      <UniverseOverlay
        entered={entered}
        enter={enter}
        audio={audio}
        introStartRef={introStart}
        isTouch={isTouch}
        focusId={focusId}
        onReturn={() => setFocus(null, null)}
      />
    </div>
  );
}
