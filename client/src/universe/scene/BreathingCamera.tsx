/**
 * Camera Engine — the breathing camera.
 *
 * The camera is never perfectly still. It drifts almost imperceptibly on slow
 * organic curves, breathes, and leans gently toward the pointer. During the
 * intro it drifts inward from a distant vantage as the Universe fades in.
 * No hard cuts, no sudden jumps — only cinematic, physical easing.
 */
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { CAMERA } from "../config";
import { damp, easeOutExpo } from "../lib/easings";

const _target = new THREE.Vector3(0, 0, 0);

export function BreathingCamera() {
  const { camera } = useThree();
  const { pointer, introProgress, reduced } = useUniverse();

  useFrame((_, delta) => {
    const t = performance.now() / 1000;
    const p = introProgress.current;

    // intro: drift from z ~ 11 down to base z, eased
    const introEase = easeOutExpo(Math.min(1, p / 0.85));
    const baseZ = THREE.MathUtils.lerp(11, CAMERA.baseZ, introEase);

    // organic drift — two layered sines at incommensurate frequencies
    const driftX = reduced ? 0 : Math.sin(t * 0.07) * CAMERA.driftRadius * 0.6;
    const driftY = reduced ? 0 : Math.cos(t * 0.053) * CAMERA.driftRadius * 0.45;
    const breathe = reduced ? 0 : Math.sin(t * 0.18) * 0.06;

    // pointer parallax (damped for smoothness)
    const px = reduced ? 0 : pointer.current.x * CAMERA.parallaxStrength;
    const py = reduced ? 0 : -pointer.current.y * CAMERA.parallaxStrength;

    const desiredX = driftX + px;
    const desiredY = driftY + py;
    const desiredZ = baseZ + breathe;

    camera.position.x = damp(camera.position.x, desiredX, 1.6, delta);
    camera.position.y = damp(camera.position.y, desiredY, 1.6, delta);
    camera.position.z = damp(camera.position.z, desiredZ, 2.2, delta);

    // look at origin with a tiny delayed offset so even the gaze feels alive
    _target.set(
      reduced ? 0 : Math.sin(t * 0.04) * 0.08,
      reduced ? 0 : Math.cos(t * 0.05) * 0.05,
      0
    );
    camera.lookAt(_target);
  });

  return null;
}
