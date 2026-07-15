/**
 * Atmosphere Engine — deep starfields.
 *
 * Three layers of star points at different depths and drift speeds create true
 * parallax. Nothing repeats obviously: each layer drifts on its own slow
 * vector and twinkles on its own phase. Stars fade in during the intro as the
 * Universe fades into existence.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { makePointStarTexture } from "../lib/textures";
import { makeRng } from "../lib/random";
import { PALETTE } from "../config";

interface LayerSpec {
  count: number;
  rMin: number;
  rMax: number;
  size: number;
  palette: THREE.Color[];
  opacity: number;
  drift: [number, number];
  twinkleAmp: number;
  twinkleSpeed: number;
}

interface BuiltLayer {
  pts: THREE.Points;
  mat: THREE.PointsMaterial;
  spec: LayerSpec;
}

function buildLayer(spec: LayerSpec, texture: THREE.Texture, seed: number): BuiltLayer {
  const rng = makeRng(seed);
  const pos = new Float32Array(spec.count * 3);
  const col = new Float32Array(spec.count * 3);
  for (let i = 0; i < spec.count; i++) {
    const r = spec.rMin + rng() * (spec.rMax - spec.rMin);
    const t = rng() * Math.PI * 2;
    const p = Math.acos(2 * rng() - 1);
    pos[i * 3] = r * Math.sin(p) * Math.cos(t);
    pos[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
    pos[i * 3 + 2] = r * Math.cos(p);
    const c = spec.palette[Math.floor(rng() * spec.palette.length)];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    map: texture,
    size: spec.size,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: spec.opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  return { pts, mat, spec };
}

export function StarField() {
  const { quality, introProgress, pointer, reduced } = useUniverse();
  const texture = useMemo(() => makePointStarTexture(), []);
  const groupRef = useRef<THREE.Group>(null);

  const layers = useMemo<BuiltLayer[]>(() => {
    const d = quality.density;
    const gold = new THREE.Color(PALETTE.gold);
    const warm = new THREE.Color(PALETTE.cream);
    const white = new THREE.Color(PALETTE.white);
    const blue = new THREE.Color(PALETTE.blue);
    const specs: LayerSpec[] = [
      {
        count: Math.round(2600 * d),
        rMin: 18, rMax: 44, size: 0.06,
        palette: [warm, white, blue], opacity: 0.7,
        drift: [0.00018, 0.00007], twinkleAmp: 0.06, twinkleSpeed: 0.5,
      },
      {
        count: Math.round(900 * d),
        rMin: 9, rMax: 20, size: 0.1,
        palette: [gold, warm], opacity: 0.85,
        drift: [-0.00011, 0.00004], twinkleAmp: 0.1, twinkleSpeed: 0.8,
      },
      {
        count: Math.round(160 * d),
        rMin: 5, rMax: 11, size: 0.24,
        palette: [gold, white], opacity: 0.95,
        drift: [0.00031, -0.00012], twinkleAmp: 0.16, twinkleSpeed: 1.1,
      },
    ];
    return specs.map((s, i) => buildLayer(s, texture, 1000 + i * 7));
  }, [quality.density, texture]);

  useFrame((_, delta) => {
    const p = introProgress.current;
    const fade = Math.min(1, Math.max(0, (p - 0.12) / 0.4));
    const t = performance.now() / 1000;
    layers.forEach((layer) => {
      const twinkle =
        1 -
        layer.spec.twinkleAmp * (0.5 + 0.5 * Math.sin(t * layer.spec.twinkleSpeed));
      layer.mat.opacity = layer.spec.opacity * fade * twinkle;
      layer.pts.rotation.y += layer.spec.drift[0] * delta * 60;
      layer.pts.rotation.x += layer.spec.drift[1] * delta * 60;
    });
    if (groupRef.current && !reduced) {
      groupRef.current.rotation.y +=
        (pointer.current.x * 0.02 - groupRef.current.rotation.y) * 0.02;
      groupRef.current.rotation.x +=
        (-pointer.current.y * 0.02 - groupRef.current.rotation.x) * 0.02;
    }
  });

  return (
    <group ref={groupRef}>
      {layers.map((l, i) => (
        <primitive key={i} object={l.pts} />
      ))}
    </group>
  );
}
