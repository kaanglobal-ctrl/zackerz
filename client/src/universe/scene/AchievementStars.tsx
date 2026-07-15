/**
 * Achievement Star Engine — the signature feature of ZACKERZ.
 *
 * Hand-drawn star sprites float among thousands of decorative stars. A chosen
 * few secretly contain a small lock. On hover the lock softly appears, the star
 * glows, and a glassmorphism tooltip fades in explaining what the member must
 * accomplish. On unlock the lock dissolves, golden particles bloom, and the
 * star shines brighter forever. The Universe remembers everything (localStorage).
 */
import { useMemo, useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import {
  makeHandDrawnStarTexture,
  makeLockTexture,
  makeGlowTexture,
} from "../lib/textures";
import { ACHIEVEMENTS, achievementWorldPosition } from "../data/achievements";
import { ACHIEVEMENT_SHELL, PALETTE } from "../config";
import { damp, easeOutCubic } from "../lib/easings";

/* ------------------------------ unlock burst ------------------------------ */

const BURST_N = 16;

function UnlockBurst({ active }: { active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const tex = useMemo(() => makeGlowTexture(PALETTE.goldBright), []);
  const seeds = useMemo(
    () => Array.from({ length: BURST_N }, () => Math.random()),
    []
  );
  const dirs = useMemo(
    () =>
      Array.from({ length: BURST_N }, () => {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        return new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.sin(phi) * Math.sin(theta),
          Math.cos(phi)
        );
      }),
    []
  );
  const spritesRef = useRef<THREE.Sprite[]>([]);
  const matsRef = useRef<THREE.SpriteMaterial[]>([]);
  const startRef = useRef(0);
  const runningRef = useRef(false);

  useEffect(() => {
    if (active) {
      startRef.current = performance.now();
      runningRef.current = true;
    }
  }, [active]);

  useFrame(() => {
    if (!runningRef.current) return;
    const elapsed = (performance.now() - startRef.current) / 1000;
    const DURATION = 1.4;
    if (elapsed >= DURATION) {
      runningRef.current = false;
      matsRef.current.forEach((m) => (m.opacity = 0));
      return;
    }
    const k = elapsed / DURATION;
    const dist = easeOutCubic(k) * 1.4;
    spritesRef.current.forEach((s, i) => {
      if (!s) return;
      const d = dirs[i];
      s.position.set(d.x * dist, d.y * dist, d.z * dist);
      const scale = (1 - k) * (0.18 + seeds[i] * 0.12);
      s.scale.setScalar(Math.max(0.001, scale));
      const m = matsRef.current[i];
      if (m) m.opacity = (1 - k) * 0.9;
    });
  });

  if (!active && !runningRef.current) return null;

  return (
    <group ref={groupRef}>
      {Array.from({ length: BURST_N }).map((_, i) => (
        <sprite
          key={i}
          ref={(s) => {
            if (s) spritesRef.current[i] = s;
          }}
        >
          <spriteMaterial
            ref={(m) => {
              if (m) matsRef.current[i] = m;
            }}
            map={tex}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

/* --------------------------- a single star ------------------------------- */

interface StarProps {
  id: string;
  position: [number, number, number];
  title: string;
  objective: string;
  reward?: string;
  scale: number;
  unlocked: boolean;
  justUnlocked: boolean;
  onUnlock: (id: string) => void;
  starTex: THREE.Texture;
  lockTex: THREE.Texture;
}

function AchievementStar({
  id,
  position,
  title,
  objective,
  reward,
  scale,
  unlocked,
  justUnlocked,
  onUnlock,
  starTex,
  lockTex,
}: StarProps) {
  const { introProgress, setFocus, focusId } = useUniverse();
  const [hovered, setHovered] = useState(false);
  const starRef = useRef<THREE.Sprite>(null);
  const starMatRef = useRef<THREE.SpriteMaterial>(null);
  const lockRef = useRef<THREE.Sprite>(null);
  const lockMatRef = useRef<THREE.SpriteMaterial>(null);
  const groupRef = useRef<THREE.Group>(null);
  const hoverAmt = useRef(0);
  const lockReveal = useRef(0);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();
  const baseScale = 0.42 * scale;
  const seed = useMemo(() => Math.random(), []);

  useFrame((_, delta) => {
    const t = performance.now() / 1000;
    // gentle idle twinkle + drift
    hoverAmt.current = damp(
      hoverAmt.current,
      hovered ? 1 : 0,
      0.4,
      delta
    );
    // lock reveals softly after a short hover delay
    lockReveal.current = damp(
      lockReveal.current,
      hovered && !unlocked ? 1 : 0,
      0.5,
      delta
    );

    if (starRef.current) {
      const twinkle = 0.85 + 0.15 * Math.sin(t * (1.2 + seed));
      const focusBoost = focusId === id ? 1.5 : 1;
      const s =
        baseScale * twinkle * (1 + hoverAmt.current * 0.35) * (unlocked ? 1.25 : 1) * focusBoost;
      starRef.current.scale.setScalar(s);
      // slow orbit drift around its shell anchor (the group is already
      // positioned at the shell anchor, so drift is local to the origin)
      const ang = t * 0.05 + seed * 6;
      starRef.current.position.x = Math.sin(ang) * 0.04;
      starRef.current.position.y = Math.cos(ang * 0.8) * 0.04;
    }
    if (starMatRef.current) {
      const glow = unlocked ? 1 : 0.7 + hoverAmt.current * 0.5;
      starMatRef.current.opacity = Math.min(1, glow);
      starMatRef.current.color.set(
        unlocked ? PALETTE.goldBright : PALETTE.gold
      );
    }
    if (lockRef.current) {
      const s = baseScale * 0.5 * (0.6 + lockReveal.current * 0.6);
      lockRef.current.scale.setScalar(s);
    }
    if (lockMatRef.current) {
      lockMatRef.current.opacity = lockReveal.current * 0.95;
    }
  });

  const handleEnter = () => {
    setHovered(true);
    document.body.style.cursor = "pointer";
  };
  const handleLeave = () => {
    setHovered(false);
    document.body.style.cursor = "auto";
  };
  const handleTravel = () => {
    // only allow travel once the universe is live
    if (introProgress.current <= 0.85) return;
    setFocus(id, groupRef.current);
  };

  return (
    <group position={position} ref={groupRef}>
      {/* the hand-drawn star */}
      <sprite
        ref={starRef}
        scale={[baseScale, baseScale, 1]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter();
        }}
        onPointerOut={() => handleLeave()}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (!unlocked) handleEnter();
        }}
        onClick={(e) => {
          e.stopPropagation();
          handleTravel();
        }}
        onPointerMove={(e) => e.stopPropagation()}
      >
        <spriteMaterial
          ref={starMatRef}
          map={starTex}
          transparent
          opacity={0.8}
          depthWrite={false}
          color={PALETTE.gold}
        />
      </sprite>

      {/* the hidden lock */}
      {!unlocked && (
        <sprite ref={lockRef} scale={[baseScale * 0.3, baseScale * 0.3, 1]}>
          <spriteMaterial
            ref={lockMatRef}
            map={lockTex}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </sprite>
      )}

      {/* golden unlock burst */}
      <UnlockBurst active={justUnlocked} />

      {/* glassmorphism tooltip — hidden while this star is the travel focus
          (the drei Html scales with proximity and would overwhelm up close) */}
      {hovered && focusId !== id && (
        <Html
          center
          distanceFactor={9}
          position={[0, baseScale * 1.4, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="zk-star-tip" style={{ pointerEvents: "none" }}>
            {unlocked ? (
              <>
                <p className="zk-star-tip__title">{title}</p>
                <p className="zk-star-tip__body zk-star-tip__body--done">
                  Achievement unlocked. The star shines forever.
                </p>
                {reward && <span className="zk-star-tip__reward">{reward}</span>}
              </>
            ) : (
              <>
                <p className="zk-star-tip__eyebrow">Achievement</p>
                <p className="zk-star-tip__title">{title}</p>
                <p className="zk-star-tip__body">{objective}</p>
                <button
                  type="button"
                  className="zk-star-tip__cta"
                  style={{ pointerEvents: "auto" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUnlock(id);
                  }}
                >
                  Unlock
                </button>
              </>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

/* ------------------------------ the constellation ------------------------------ */

export function AchievementStars() {
  const { achievements, introProgress } = useUniverse();
  const starTex = useMemo(
    () => makeHandDrawnStarTexture({ seed: 7777, glowIntensity: 0.7 }),
    []
  );
  const lockTex = useMemo(() => makeLockTexture(), []);
  const groupRef = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = introProgress.current;
    const fade = Math.min(1, Math.max(0, (p - 0.7) / 0.3));
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.0006;
      groupRef.current.children.forEach((c) => {
        c.visible = fade > 0.01;
      });
      groupRef.current.scale.setScalar(fade);
    }
  });

  return (
    <group ref={groupRef}>
      <group ref={matRef}>
        {achievements.list.map((a) => {
          const pos = achievementWorldPosition(a);
          return (
            <AchievementStar
              key={a.id}
              id={a.id}
              position={pos}
              title={a.title}
              objective={a.objective}
              reward={a.reward}
              scale={a.scale ?? 1}
              unlocked={achievements.isUnlocked(a.id)}
              justUnlocked={achievements.justUnlocked === a.id}
              onUnlock={(id) => achievements.unlock(id || "")}
              starTex={starTex}
              lockTex={lockTex}
            />
          );
        })}
      </group>
    </group>
  );
}

void ACHIEVEMENT_SHELL;
