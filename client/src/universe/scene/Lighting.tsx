/**
 * Lighting Engine — premium cinematic lighting.
 *
 * Gold key light + cool blue rim, both subtly orbiting so highlights on the
 * sphere slowly travel. Soft ambient fill keeps the blacks deep without
 * crushing detail. Bloom (in PostFX) carries the rest of the glow.
 */
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { PALETTE } from "../config";

export function Lighting() {
  const { introProgress } = useUniverse();
  const keyRef = useRef<THREE.PointLight>(null);
  const rimRef = useRef<THREE.PointLight>(null);
  const fillRef = useRef<THREE.AmbientLight>(null);

  useFrame(() => {
    const p = introProgress.current;
    const fade = Math.min(1, Math.max(0, (p - 0.35) / 0.45));
    const t = performance.now() / 1000;
    if (keyRef.current) {
      keyRef.current.position.x = Math.cos(t * 0.2) * 5;
      keyRef.current.position.z = Math.sin(t * 0.2) * 5 + 2;
      keyRef.current.intensity = 2.4 * fade;
    }
    if (rimRef.current) {
      rimRef.current.intensity = 1.6 * fade;
    }
    if (fillRef.current) {
      fillRef.current.intensity = 0.5 * fade;
    }
  });

  return (
    <>
      <ambientLight color={PALETTE.teal} intensity={0.0} ref={fillRef} />
      <pointLight
        ref={keyRef}
        color={PALETTE.goldBright}
        intensity={0}
        distance={50}
        decay={1.2}
        position={[4, 3, 6]}
      />
      <pointLight
        ref={rimRef}
        color={PALETTE.blue}
        intensity={0}
        distance={50}
        decay={1.2}
        position={[-5, -2, -3]}
      />
    </>
  );
}
