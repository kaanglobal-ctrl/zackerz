/**
 * The Zackerz Sphere — the living energy source of the Universe.
 *
 * A custom-shaded core (fresnel rim + slow procedural surface motion + pulse)
 * wrapped in a backside atmosphere shell, a tubular halo ring and an outer
 * glow sprite. It breathes, emits energy particles, and reacts to the cursor:
 * it leans toward the pointer and its glow intensifies with movement. During
 * the intro it emerges from darkness — scaling and brightening into being.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUniverse } from "../UniverseContext";
import {
  makeGlowTexture,
  makeRingTexture,
} from "../lib/textures";
import { makeRng } from "../lib/random";
import { PALETTE, SPHERE } from "../config";
import { damp, easeOutExpo } from "../lib/easings";

/* ------------------------------- shaders --------------------------------- */

const coreVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const coreFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uPointer;
  uniform vec3 uCore;
  uniform vec3 uRim;
  uniform vec3 uGlow;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  varying vec2 vUv;

  // cheap value-noise so the surface slowly evolves without a texture
  float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
  float vnoise(vec3 p){
    vec3 i = floor(p); vec3 f = fract(p);
    f = f*f*(3.0-2.0*f);
    float n = mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
                       mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                       mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
    return n;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vView);
    float fres = 1.0 - max(dot(N, V), 0.0);
    float rim = pow(fres, 3.0);

    // slow procedural surface motion — two octaves drifting in different dirs
    vec3 p1 = vPos * 1.6 + vec3(uTime * 0.05, 0.0, uTime * 0.03);
    vec3 p2 = vPos * 3.2 + vec3(0.0, uTime * 0.04, -uTime * 0.06);
    float n = vnoise(p1) * 0.6 + vnoise(p2) * 0.4;

    // energy veins — bright filaments where noise crosses a threshold
    float vein = smoothstep(0.52, 0.62, n);
    float pulse = uPulse + uPointer * 0.4;

    vec3 base = mix(uCore, uRim, rim);
    vec3 col = base + uGlow * vein * (0.25 + 0.35 * pulse);
    col += uGlow * rim * (0.6 + 0.6 * pulse);

    // a soft inner core glow that breathes
    float inner = smoothstep(0.0, 0.5, 1.0 - fres);
    col += uGlow * inner * 0.05 * pulse;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const atmoVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-(mv).xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const atmoFragment = /* glsl */ `
  uniform vec3 uGlow;
  uniform float uPulse;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
    float intensity = pow(rim, 5.0) * (0.8 + 0.4 * uPulse);
    gl_FragColor = vec4(uGlow * intensity, intensity);
  }
`;

/* --------------------------- energy particles ---------------------------- */

interface ParticleSystem {
  points: THREE.Points;
  positions: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  seed: Float32Array;
  mat: THREE.PointsMaterial;
}

export function ZackerzSphere() {
  const { quality, introProgress, pointer, reduced } = useUniverse();
  const groupRef = useRef<THREE.Group>(null);
  const glowMatRef = useRef<THREE.SpriteMaterial>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pointerActivity = useRef(0);
  const prevPointer = useRef({ x: 0, y: 0 });

  const glowTex = useMemo(() => makeGlowTexture(PALETTE.goldBright), []);
  const ringTex = useMemo(() => makeRingTexture(), []);

  const coreMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 0 },
          uPointer: { value: 0 },
          uCore: { value: new THREE.Color(PALETTE.goldDeep) },
          uRim: { value: new THREE.Color(PALETTE.gold) },
          uGlow: { value: new THREE.Color(PALETTE.goldBright) },
        },
        vertexShader: coreVertex,
        fragmentShader: coreFragment,
      }),
    []
  );

  const atmoMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uGlow: { value: new THREE.Color(PALETTE.goldBright) },
          uPulse: { value: 0 },
        },
        vertexShader: atmoVertex,
        fragmentShader: atmoFragment,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  );

  // energy particles
  const particles = useMemo<ParticleSystem>(() => {
    const count = quality.sphereParticles;
    const positions = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const maxLife = new Float32Array(count);
    const seed = new Float32Array(count);
    const rng = makeRng(7);
    for (let i = 0; i < count; i++) {
      const u = rng();
      const v = rng();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = SPHERE.radius;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      life[i] = rng() * 3;
      maxLife[i] = 3 + rng() * 3;
      seed[i] = rng();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: glowTex,
      size: 0.14,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: PALETTE.goldBright,
    });
    const points = new THREE.Points(geo, mat);
    return { points, positions, life, maxLife, seed, mat };
  }, [quality.sphereParticles, glowTex]);

  useFrame((_, delta) => {
    const t = performance.now() / 1000;
    const p = introProgress.current;
    const emerge = easeOutExpo(Math.min(1, Math.max(0, (p - 0.45) / 0.4)));

    // pointer activity — how much the cursor is moving, smoothed
    const dx = pointer.current.x - prevPointer.current.x;
    const dy = pointer.current.y - prevPointer.current.y;
    prevPointer.current.x = pointer.current.x;
    prevPointer.current.y = pointer.current.y;
    const movement = Math.min(1, Math.hypot(dx, dy) * 60);
    pointerActivity.current = damp(
      pointerActivity.current,
      movement,
      0.6,
      delta
    );

    const pulse = reduced
      ? 0.2
      : 0.5 + 0.5 * Math.sin(t * SPHERE.pulseSpeed) * SPHERE.pulseAmp +
        Math.sin(t * SPHERE.pulseSpeed * 0.37) * SPHERE.pulseAmp * 0.5;

    // shader uniforms
    coreMat.uniforms.uTime.value = t;
    coreMat.uniforms.uPulse.value = pulse;
    coreMat.uniforms.uPointer.value = pointerActivity.current;
    atmoMat.uniforms.uPulse.value = pulse;

    // group emerges + breathes + leans toward pointer
    if (groupRef.current) {
      const breath = reduced ? 1 : 1 + Math.sin(t * SPHERE.pulseSpeed) * SPHERE.pulseAmp;
      const scale = emerge * breath;
      groupRef.current.scale.setScalar(scale);
      groupRef.current.rotation.y += SPHERE.rotationSpeed * delta * (reduced ? 0.2 : 1);
      const tiltX = reduced ? 0 : -pointer.current.y * SPHERE.pointerInfluence;
      const tiltY = reduced ? 0 : pointer.current.x * SPHERE.pointerInfluence;
      groupRef.current.rotation.x = damp(groupRef.current.rotation.x, tiltX, 1.2, delta);
      groupRef.current.rotation.z = damp(groupRef.current.rotation.z, 0, 1.2, delta);
      void tiltY;
    }

    // glow + ring fade in with the sphere
    if (glowMatRef.current) glowMatRef.current.opacity = 0.16 * emerge * (0.8 + 0.4 * pulse);
    if (ringMatRef.current) ringMatRef.current.opacity = 0.6 * emerge;

    // energy particles drift outward and recycle
    const arr = particles.positions;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < particles.life.length; i++) {
      particles.life[i] += dt;
      const k = particles.life[i] / particles.maxLife[i];
      if (k >= 1) {
        // respawn at the surface
        const r = SPHERE.radius;
        const len =
          Math.hypot(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]) || 1;
        arr[i * 3] = (arr[i * 3] / len) * r;
        arr[i * 3 + 1] = (arr[i * 3 + 1] / len) * r;
        arr[i * 3 + 2] = (arr[i * 3 + 2] / len) * r;
        particles.life[i] = 0;
        continue;
      }
      const speed = 0.25 + particles.seed[i] * 0.35;
      const len =
        Math.hypot(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]) || 1;
      arr[i * 3] += (arr[i * 3] / len) * speed * dt;
      arr[i * 3 + 1] += (arr[i * 3 + 1] / len) * speed * dt;
      arr[i * 3 + 2] += (arr[i * 3 + 2] / len) * speed * dt;
    }
    (particles.points.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    // twinkle + fade with life
    const opacityBase = 0.8 * emerge;
    particles.mat.opacity = opacityBase;
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* shaded core */}
      <mesh material={coreMat}>
        <sphereGeometry args={[SPHERE.radius, 96, 96]} />
      </mesh>

      {/* fresnel atmosphere shell */}
      <mesh material={atmoMat}>
        <sphereGeometry args={[SPHERE.radius * 1.04, 64, 64]} />
      </mesh>

      {/* dark inner core for depth (slightly smaller, very subtle) */}
      <mesh>
        <sphereGeometry args={[SPHERE.radius * 0.985, 48, 48]} />
        <meshStandardMaterial
          color={PALETTE.voidDeep}
          roughness={0.9}
          metalness={0.2}
          transparent
          opacity={0.0}
        />
      </mesh>

      {/* outer glow sprite */}
      <sprite scale={[5.2, 5.2, 1]}>
        <spriteMaterial
          ref={glowMatRef}
          map={glowTex}
          color={PALETTE.goldBright}
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* tubular halo ring */}
      <mesh rotation={[Math.PI / 2.4, 0, 0.3]}>
        <ringGeometry args={[SPHERE.radius * 1.42, SPHERE.radius * 1.46, 128]} />
        <meshBasicMaterial
          ref={ringMatRef}
          map={ringTex}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* energy particles */}
      <primitive object={particles.points} />
    </group>
  );
}
