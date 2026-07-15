/**
 * Universe Core — shared context.
 *
 * A single context stitches the independent engines together so the camera,
 * sphere, particles and achievement stars all react to one coherent pointer,
 * one intro timeline and one quality profile. Kept intentionally small —
 * engines remain individually testable and reusable.
 */
import {
  createContext,
  useContext,
  useRef,
  type ReactNode,
  type MutableRefObject,
} from "react";
import type * as THREE from "three";
import type { QualityProfile } from "./config";
import type { Achievement } from "./data/achievements";

export interface PointerState {
  x: number;
  y: number;
  tx: number;
  ty: number;
}

/** Cinematic navigation target — a star the camera is traveling toward. */
export interface FocusState {
  id: string | null;
  obj: THREE.Object3D | null;
}

export interface UniverseContextValue {
  quality: QualityProfile;
  reduced: boolean;
  isTouch: boolean;
  pointer: MutableRefObject<PointerState>;
  /** ms timestamp when the intro sequence began (0 = not started). */
  introStart: MutableRefObject<number>;
  /** 0..1 overall intro progress, updated each frame by the scene. */
  introProgress: MutableRefObject<number>;
  achievements: {
    list: Achievement[];
    isUnlocked: (id: string) => boolean;
    unlock: (id: string) => void;
    justUnlocked: string | null;
  };
  /** Performance Engine callback — sustained low FPS downgrades the tier. */
  reportFps?: (fps: number) => void;
  /** Cinematic navigation: the star the camera is traveling to (null = home). */
  focusRef: MutableRefObject<FocusState>;
  /** Reactive focus id (for the overlay return control). */
  focusId: string | null;
  /** Travel to a star (pass its Object3D), or pass null to return home. */
  setFocus: (id: string | null, obj: THREE.Object3D | null) => void;
}

const UniverseContext = createContext<UniverseContextValue | null>(null);

export function UniverseProvider({
  value,
  children,
}: {
  value: UniverseContextValue;
  children: ReactNode;
}) {
  return (
    <UniverseContext.Provider value={value}>
      {children}
    </UniverseContext.Provider>
  );
}

export function useUniverse(): UniverseContextValue {
  const ctx = useContext(UniverseContext);
  if (!ctx)
    throw new Error("useUniverse must be used within a UniverseProvider");
  return ctx;
}

/** Convenience hook to create the mutable refs the context needs. */
export function useUniverseRefs() {
  const pointer = useRef<PointerState>({ x: 0, y: 0, tx: 0, ty: 0 });
  const introStart = useRef(0);
  const introProgress = useRef(0);
  return { pointer, introStart, introProgress };
}
