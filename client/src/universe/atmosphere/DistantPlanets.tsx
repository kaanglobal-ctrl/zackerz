/**
 * Atmosphere Engine — distant glowing planets.
 *
 * A handful of far, softly-shaded spheres with faint atmospheres — the sense
 * of a populated cosmos at the edge of perception. Each rotates very slowly
 * and drifts; none are the focus, but they reward observation over time.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { makeGlowTexture } from "../lib/textures";
import { PALETTE } from "../config";

const PLANETS = [
  { pos: [-12, 3, -20], r: 1.4, col: PALETTE.blueDeep, glow: PALETTE.blue },
  { pos: [11, -5, -22], r: 1.0, col: "#3a2a14", glow: PALETTE.gold },
  { pos: [-9, -7, -18], r: 0.7, col: "#102030", glow: PALETTE.teal },
  { pos: [8, 6, -24], r: 1.8, col: "#2a1330", glow: PALETTE.violet },
];

export function DistantPlanets() {
  const { introProgress } = useUniverse();
  const glowTex = useMemo(() => makeGlowTexture(PALETTE.white), []);
  const groupRef = useRef<THREE.Group>(null);
  const matsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const glowMatsRef = useRef<THREE.SpriteMaterial[]>([]);

  useFrame(() => {
    const p = introProgress.current;
    const fade = Math.min(1, Math.max(0, (p - 0.45) / 0.4));
    const t = performance.now() / 1000;
    PLANETS.forEach((_, i) => {
      const m = matsRef.current[i];
      if (m) m.opacity = fade;
      const g = glowMatsRef.current[i];
      if (g) g.opacity = 0.18 * fade * (0.7 + 0.3 * Math.sin(t * 0.2 + i));
    });
    if (groupRef.current) {
      groupRef.current.children.forEach((c, i) => {
        c.rotation.y = t * 0.02 * (i + 1);
      });
    }
  });

  return (
    <group ref={groupRef}>
      {PLANETS.map((pl, i) => (
        <group key={i} position={pl.pos as [number, number, number]}>
          <mesh>
            <sphereGeometry args={[pl.r, 32, 32]} />
            <meshStandardMaterial
              ref={(m) => {
                if (m) matsRef.current[i] = m;
              }}
              color={pl.col}
              roughness={0.95}
              metalness={0.1}
              transparent
              opacity={0}
              emissive={pl.glow}
              emissiveIntensity={0.05}
            />
          </mesh>
          <sprite scale={[pl.r * 6, pl.r * 6, 1]}>
            <spriteMaterial
              ref={(m) => {
                if (m) glowMatsRef.current[i] = m;
              }}
              map={glowTex}
              color={pl.glow}
              transparent
              opacity={0.18}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>
      ))}
    </group>
  );
}
