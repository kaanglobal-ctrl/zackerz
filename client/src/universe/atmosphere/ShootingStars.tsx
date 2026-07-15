/**
 * Atmosphere Engine — shooting stars + rare celestial events.
 *
 * Occasionally a comet streaks across the deep field — a bright head with a
 * tapering tail. Events are rare and randomized in origin, angle and timing so
 * the Universe always feels alive and rewards patience. Disabled on low
 * quality / reduced motion.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { makeGlowTexture } from "../lib/textures";
import { PALETTE } from "../config";

interface Streak {
  active: boolean;
  startTime: number;
  duration: number;
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  group: THREE.Group;
  head: THREE.Sprite;
  tail: THREE.Mesh;
  headMat: THREE.SpriteMaterial;
  tailMat: THREE.MeshBasicMaterial;
}

const POOL = 2;

export function ShootingStars() {
  const { quality, introProgress, reduced } = useUniverse();
  const enabled = quality.rareEvents && !reduced;
  const glowTex = useMemo(() => makeGlowTexture(PALETTE.white), []);
  const tailTex = useMemo(() => makeGlowTexture(PALETTE.goldBright), []);
  const streaksRef = useRef<Streak[]>([]);
  const nextSpawnRef = useRef(performance.now() + 3000);

  const buildStreak = useMemo(() => {
    return (i: number): Streak => {
      const group = new THREE.Group();
      group.visible = false;

      const headMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: PALETTE.white,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const head = new THREE.Sprite(headMat);
      head.scale.set(0.9, 0.9, 1);
      group.add(head);

      const tailMat = new THREE.MeshBasicMaterial({
        map: tailTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      // a thin plane we stretch along the travel direction
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.18), tailMat);
      group.add(tail);

      void i;
      return {
        active: false,
        startTime: 0,
        duration: 0,
        origin: new THREE.Vector3(),
        dir: new THREE.Vector3(),
        group,
        head,
        tail,
        headMat,
        tailMat,
      };
    };
  }, [glowTex, tailTex]);

  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!enabled) return;
    const root = groupRef.current;
    if (!root) return;
    const p = introProgress.current;
    if (p < 0.5) return; // wait until the Universe has emerged

    // lazily build the pool
    if (streaksRef.current.length === 0) {
      for (let i = 0; i < POOL; i++) {
        const s = buildStreak(i);
        root.add(s.group);
        streaksRef.current.push(s);
      }
    }

    const now = performance.now();

    // spawn
    if (now > nextSpawnRef.current) {
      const free = streaksRef.current.find((s) => !s.active);
      if (free) {
        const origin = new THREE.Vector3(
          (Math.random() - 0.5) * 26,
          6 + Math.random() * 4,
          -10 - Math.random() * 6
        );
        const dir = new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          -1 - Math.random(),
          (Math.random() - 0.5) * 0.5
        ).normalize();
        free.active = true;
        free.startTime = now;
        free.duration = 1400 + Math.random() * 1200;
        free.origin.copy(origin);
        free.dir.copy(dir);
        free.group.visible = true;
      }
      nextSpawnRef.current = now + 6000 + Math.random() * 9000;
    }

    // update
    streaksRef.current.forEach((s) => {
      if (!s.active) return;
      const k = (now - s.startTime) / s.duration;
      if (k >= 1) {
        s.active = false;
        s.group.visible = false;
        return;
      }
      const eased = 1 - Math.pow(1 - k, 2);
      const dist = eased * 22;
      const pos = s.origin.clone().add(s.dir.clone().multiplyScalar(dist));
      s.head.position.copy(pos);
      // tail stretches from head backward along -dir
      const tailLen = 4 + eased * 3;
      s.tail.scale.set(tailLen / 6, 1, 1);
      s.tail.position.copy(pos.clone().add(s.dir.clone().multiplyScalar(-tailLen / 2)));
      // orient tail plane toward travel direction (face the camera roughly)
      s.tail.lookAt(pos.clone().add(s.dir).add(new THREE.Vector3(0, 0, 1)));
      const fade = Math.sin(Math.min(1, k) * Math.PI); // bright in the middle
      s.headMat.opacity = fade;
      s.tailMat.opacity = fade * 0.8;
    });
  });

  return <group ref={groupRef} />;
}
