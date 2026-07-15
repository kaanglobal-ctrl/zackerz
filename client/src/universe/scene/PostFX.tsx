/**
 * Rendering Engine — post-processing.
 *
 * Soft bloom + vignette give the Universe its cinematic glow and deep edges.
 * Skipped entirely on minimal quality (where bloom would cost more than it
 * returns). Luminance threshold keeps bloom on the highlights (stars, sphere
 * rim, energy) rather than washing out the whole frame.
 */
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { KernelSize, BlendFunction } from "postprocessing";
import { useUniverse } from "../UniverseContext";

export function PostFX() {
  const { quality } = useUniverse();
  if (!quality.postFX) return null;
  return (
    <EffectComposer multisampling={quality.antialias ? 4 : 0}>
      <Bloom
        intensity={0.85}
        luminanceThreshold={0.22}
        luminanceSmoothing={0.5}
        mipmapBlur
        kernelSize={KernelSize.LARGE}
      />
      <Vignette
        eskil={false}
        offset={0.25}
        darkness={0.85}
        blendFunction={BlendFunction.NORMAL}
      />
    </EffectComposer>
  );
}
