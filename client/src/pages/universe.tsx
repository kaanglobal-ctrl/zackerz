import { lazy, Suspense, useState } from "react";
import { Redirect } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import Navbar from "@/components/navbar";

const MemberUniverseHero = lazy(() => import("@/components/member-universe-hero"));
const MemberUniverseHeroNova = lazy(() => import("@/components/member-universe-hero-nova"));
const UniverseExperience = lazy(() => import("@/universe/UniverseExperience"));

const VARIANT_KEY = "zackerz_universe_variant";
type Variant = "genesis" | "classic" | "nova";

/**
 * Dedicated "Universe" page — the full 3D member universe hero on its own route.
 * Logged-in members only; the nav collapses to just the (blue) Universe pill here.
 *
 * Three variants:
 *  - "genesis" (default): the living digital universe — R3F + GLSL cinematic
 *    experience: breathing camera, infinite background universe, the living
 *    Zackerz Sphere, thousands of hand-drawn stars with hidden achievement
 *    locks, procedural ambient audio, and bloom post-processing.
 *  - "classic": the original design, unchanged.
 *  - "nova": the reworked globe with orbiting nodes.
 * A small pill lets a member switch between them; the choice is remembered
 * per-browser via localStorage.
 */
export default function UniversePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const [variant, setVariant] = useState<Variant>(() => {
    try {
      const stored = localStorage.getItem(VARIANT_KEY);
      if (stored === "classic" || stored === "nova" || stored === "genesis")
        return stored;
      return "genesis";
    } catch {
      return "genesis";
    }
  });

  const setAndPersist = (v: Variant) => {
    setVariant(v);
    try {
      localStorage.setItem(VARIANT_KEY, v);
    } catch {
      /* storage unavailable — selection holds for this session only */
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[100svh] w-full items-center justify-center bg-[#05060a] text-sm text-muted-foreground">
        Opening the Member Universe…
      </div>
    );
  }
  if (!isAuthenticated) return <Redirect to="/login" />;

  return (
    <div className="min-h-[100svh] bg-[#05060a]">
      <Navbar />

      {/* Genesis / Classic / Nova toggle */}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-cream/15 bg-[#0b0d14]/90 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setAndPersist("genesis")}
            data-testid="universe-variant-genesis"
            className={`rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] transition-colors ${
              variant === "genesis" ? "bg-cream/10 text-cream" : "text-cream/50 hover:text-cream/80"
            }`}
          >
            Genesis
          </button>
          <button
            type="button"
            onClick={() => setAndPersist("classic")}
            data-testid="universe-variant-classic"
            className={`rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] transition-colors ${
              variant === "classic" ? "bg-cream/10 text-cream" : "text-cream/50 hover:text-cream/80"
            }`}
          >
            Classic
          </button>
          <button
            type="button"
            onClick={() => setAndPersist("nova")}
            data-testid="universe-variant-nova"
            className={`rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] transition-colors ${
              variant === "nova" ? "bg-cream/10 text-cream" : "text-cream/50 hover:text-cream/80"
            }`}
          >
            New (beta)
          </button>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="flex h-[100svh] w-full items-center justify-center bg-[#05060a] text-sm text-muted-foreground">
            Opening the Member Universe…
          </div>
        }
      >
        {variant === "genesis" ? (
          <UniverseExperience />
        ) : variant === "nova" ? (
          <MemberUniverseHeroNova />
        ) : (
          <MemberUniverseHero />
        )}
      </Suspense>
    </div>
  );
}
