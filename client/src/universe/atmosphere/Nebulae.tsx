/**
 * Atmosphere Engine — nebulae + cosmic fog.
 *
 * Layered additive radial-glow sprites in deep cosmic colors. They breathe
 * (opacity + position oscillation) on slow, independent phases so the deep
 * field never feels static. Faked volumetric lighting: stacked soft glows
 * read as distant nebular clouds without the cost of true volumetrics.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { makeGlowTexture } from "../lib/textures";
import { PALETTE } from "../config";

const NEBULA_DEFS = [
  { col: PALETTE.violet, x: -7, y: 2.5, z: -14, scale: 26, op: 0.42 },
  { col: PALETTE.ember, x: 8, y: -3.5, z: -16, scale: 24, op: 0.38 },
  { col: PALETTE.teal, x: 0, y: 5, z: -10, scale: 28, op: 0.46 },
  { col: "#4a3a1a", x: -5, y: -5, z: -11, scale: 20, op: 0.32 },
  { col: PALETTE.blueDeep, x: 6, y: 4, z: -18, scale: 30, op: 0.28 },
  { col: "#241033", x: 3, y: -6, z: -13, scale: 22, op: 0.36 },
];

export function Nebulae() {
  const { introProgress } = useUniverse();
  const textures = useMemo(
    () => NEBULA_DEFS.map((n) => makeGlowTexture(n.col)),
    []
  );
  const matsRef = useRef<THREE.SpriteMaterial[]>([]);
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = introProgress.current;
    const fade = Math.min(1, Math.max(0, (p - 0.2) / 0.5));
    const t = performance.now() / 1000;
    NEBULA_DEFS.forEach((n, i) => {
      const mat = matsRef.current[i];
      if (!mat) return;
      mat.opacity = n.op * fade * (0.7 + 0.3 * Math.sin(t * 0.13 + i * 1.3));
      const sprite = groupRef.current?.children[i] as THREE.Sprite | undefined;
      if (sprite) {
        sprite.position.x = n.x + Math.sin(t * 0.08 + i) * 0.6;
        sprite.position.y = n.y + Math.cos(t * 0.07 + i * 1.7) * 0.4;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {NEBULA_DEFS.map((n, i) => (
        <sprite key={i} scale={[n.scale, n.scale, 1]} position={[n.x, n.y, n.z]}>
          <spriteMaterial
            ref={(m) => {
              if (m) matsRef.current[i] = m;
            }}
            map={textures[i]}
            transparent
            opacity={n.op}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}
