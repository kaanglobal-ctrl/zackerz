/**
 * Camera Engine — the breathing camera with cinematic navigation.
 *
 * The camera is never perfectly still. It drifts almost imperceptibly on slow
 * organic curves, breathes, and leans gently toward the pointer. During the
 * intro it drifts inward from a distant vantage as the Universe fades in.
 *
 * When a star is selected as the focus, the camera dolls smoothly toward it
 * (tracking the star's live world position as the constellation slowly orbits),
 * framing the star with the sphere glowing beyond. No hard cuts, no sudden
 * jumps — only cinematic, physical easing. Clearing the focus flies home.
 */
import { useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { CAMERA } from "../config";
import { damp, easeOutExpo } from "../lib/easings";

const _star = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _side = new THREE.Vector3();

export function BreathingCamera() {
  const { camera } = useThree();
  const { pointer, introProgress, reduced, focusRef } = useUniverse();
  const lookRef = useRef(new THREE.Vector3(0, 0, 0));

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

    const focus = focusRef.current;
    const focused = !!focus.obj && p > 0.85;

    let desiredX: number;
    let desiredY: number;
    let desiredZ: number;
    let lookX: number;
    let lookY: number;
    let lookZ: number;

    if (focused && focus.obj) {
      // travel: approach the star from just outside, with a slight perpendicular
      // offset so the star frames against dark space and the sphere glows to
      // the side rather than directly behind it
      focus.obj.getWorldPosition(_star);
      _dir.copy(_star).normalize(); // outward direction from origin
      _side.set(_dir.y, -_dir.x, 0);
      if (_side.lengthSq() < 1e-4) _side.set(0, 0, 1);
      _side.normalize();
      const b = reduced ? 0 : Math.sin(t * 0.18) * 0.05 + Math.cos(t * 0.11) * 0.04;
      const off = 0.7; // perpendicular cinematic offset
      desiredX = _star.x + _dir.x * 1.3 + _side.x * off + b;
      desiredY = _star.y + _dir.y * 1.3 + _side.y * off + b * 0.8;
      desiredZ = _star.z + _dir.z * 1.3 + b;
      // minimal, gentle parallax while focused
      desiredX += px * 0.15;
      desiredY += py * 0.15;
      lookX = _star.x;
      lookY = _star.y;
      lookZ = _star.z;
    } else {
      desiredX = driftX + px;
      desiredY = driftY + py;
      desiredZ = baseZ + breathe;
      lookX = reduced ? 0 : Math.sin(t * 0.04) * 0.08;
      lookY = reduced ? 0 : Math.cos(t * 0.05) * 0.05;
      lookZ = 0;
    }

    // damp position (lambda = half-life in seconds). Travel is a deliberate
    // cinematic ease; the return home is snappier so it feels decisive.
    const posLambda = focused ? 0.85 : 0.6;
    const zLambda = focused ? 0.85 : 0.7;
    camera.position.x = damp(camera.position.x, desiredX, posLambda, delta);
    camera.position.y = damp(camera.position.y, desiredY, posLambda, delta);
    camera.position.z = damp(camera.position.z, desiredZ, zLambda, delta);

    // damp the gaze target; lead the position move when focused so the camera
    // turns to face the star as it travels (keeps the star centered in flight)
    const lookLambda = focused ? 0.35 : 0.5;
    lookRef.current.x = damp(lookRef.current.x, lookX, lookLambda, delta);
    lookRef.current.y = damp(lookRef.current.y, lookY, lookLambda, delta);
    lookRef.current.z = damp(lookRef.current.z, lookZ, lookLambda, delta);
    camera.lookAt(lookRef.current);
  });

  return null;
}
