/**
 * Atmosphere Engine — cosmic dust + space particles.
 *
 * A fine, slow-drifting field of tiny motes between the camera and the deep
 * field. Gives the void tangible depth and catches the bloom. Each mote has
 * its own speed, opacity and life — nothing moves identically.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { makeGlowTexture } from "../lib/textures";
import { makeRng } from "../lib/random";
import { PALETTE } from "../config";

export function CosmicDust() {
  const { quality, introProgress, pointer, reduced } = useUniverse();
  const texture = useMemo(() => makeGlowTexture(PALETTE.cream), []);
  const matRef = useRef<THREE.PointsMaterial>(null);
  const ptsRef = useRef<THREE.Points>(null);

  const { geometry, velocities } = useMemo(() => {
    const count = Math.round(420 * quality.density);
    const rng = makeRng(42);
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rng() - 0.5) * 22;
      pos[i * 3 + 1] = (rng() - 0.5) * 14;
      pos[i * 3 + 2] = (rng() - 0.5) * 18 - 4;
      vel[i * 3] = (rng() - 0.5) * 0.02;
      vel[i * 3 + 1] = (rng() - 0.5) * 0.012;
      vel[i * 3 + 2] = (rng() - 0.5) * 0.015;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geometry: g, velocities: vel };
  }, [quality.density]);

  useFrame((_, delta) => {
    const p = introProgress.current;
    const fade = Math.min(1, Math.max(0, (p - 0.3) / 0.4));
    if (matRef.current) matRef.current.opacity = 0.5 * fade;
    const pts = ptsRef.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const dt = Math.min(delta, 0.05) * 60;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += velocities[i] * dt;
      arr[i + 1] += velocities[i + 1] * dt;
      arr[i + 2] += velocities[i + 2] * dt;
      // wrap softly within the field bounds
      if (arr[i] > 11) arr[i] = -11;
      else if (arr[i] < -11) arr[i] = 11;
      if (arr[i + 1] > 7) arr[i + 1] = -7;
      else if (arr[i + 1] < -7) arr[i + 1] = 7;
      if (arr[i + 2] > 5) arr[i + 2] = -13;
      else if (arr[i + 2] < -13) arr[i + 2] = 5;
    }
    attr.needsUpdate = true;
    if (!reduced) {
      pts.rotation.y +=
        (pointer.current.x * 0.04 - pts.rotation.y) * 0.01;
    }
  });

  return (
    <points ref={ptsRef} geometry={geometry}>
      <pointsMaterial
        ref={matRef}
        map={texture}
        size={0.08}
        sizeAttenuation
        transparent
        opacity={0.5}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        color={PALETTE.cream}
      />
    </points>
  );
}
