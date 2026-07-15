/**
 * Atmosphere Engine — the thousands of decorative hand-drawn stars.
 *
 * The same handcrafted star glyph as the achievement stars, instanced as a
 * GPU point field so thousands can live in the Universe at no cost. Each has
 * its own size, color, twinkle phase and slow drift — the deep field that the
 * achievement stars hide among. Nothing repeats obviously.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import { makeHandDrawnStarTexture } from "../lib/textures";
import { makeRng } from "../lib/random";
import { PALETTE } from "../config";

const VERT = /* glsl */ `
  attribute float size;
  attribute float phase;
  attribute vec3 col;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vCol;
  varying float vTw;
  void main() {
    vCol = col;
    float tw = 0.6 + 0.4 * sin(uTime * 0.9 + phase * 6.2831);
    vTw = tw;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float s = size * (0.7 + 0.6 * tw);
    gl_PointSize = s * uPixelRatio * (300.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uOpacity;
  varying vec3 vCol;
  varying float vTw;
  void main() {
    vec4 tex = texture2D(uTex, gl_PointCoord);
    if (tex.a < 0.01) discard;
    gl_FragColor = vec4(vCol * (0.8 + 0.5 * vTw), tex.a * uOpacity);
  }
`;

export function DecorativeStars() {
  const { quality, introProgress, reduced } = useUniverse();
  const tex = useMemo(() => makeHandDrawnStarTexture({ seed: 31337, glowIntensity: 0.4 }), []);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const ptsRef = useRef<THREE.Points>(null);

  const { geometry } = useMemo(() => {
    const count = Math.round(1800 * quality.density);
    const rng = makeRng(99);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(PALETTE.gold),
      new THREE.Color(PALETTE.cream),
      new THREE.Color(PALETTE.white),
      new THREE.Color(PALETTE.goldBright),
    ];
    for (let i = 0; i < count; i++) {
      // distribute on a large shell with bias toward the back hemisphere
      const r = 12 + rng() * 18;
      const u = rng();
      const v = rng();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi) - 6; // push toward back
      // most small, a few bright — like real stars
      const rr = rng();
      size[i] = rr < 0.85 ? 0.5 + rr * 0.6 : 1.2 + rr * 1.4;
      phase[i] = rng();
      const c = palette[Math.floor(rng() * palette.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("size", new THREE.BufferAttribute(size, 1));
    g.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
    g.setAttribute("col", new THREE.BufferAttribute(col, 3));
    return { geometry: g };
  }, [quality.density]);

  useFrame((_, delta) => {
    const p = introProgress.current;
    const fade = Math.min(1, Math.max(0, (p - 0.15) / 0.45));
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = performance.now() / 1000;
      (matRef.current.uniforms.uOpacity as { value: number }).value = fade;
    }
    if (ptsRef.current && !reduced) {
      ptsRef.current.rotation.y += 0.00008 * delta * 60;
    }
  });

  return (
    <points ref={ptsRef} geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={{
          uTex: { value: tex },
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
          uOpacity: { value: 0 },
        }}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
