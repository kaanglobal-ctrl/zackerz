import { Redirect, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useInterfaceLevel } from "@/hooks/use-interface-level";
import { routeMinLevel, isLevelAtLeast } from "@/lib/interface-levels";

/**
 * Route guard for member-only pages. Reads the current location's minimum
 * interface level from ROUTE_MIN_LEVEL and:
 *  - shows a loader while auth resolves,
 *  - redirects unauthenticated viewers to /login,
 *  - redirects under-leveled members to the highest home their level allows
 *    (a safe redirect rather than a silent 404).
 *
 * Public routes (not listed in ROUTE_MIN_LEVEL) render straight through.
 */
export default function LevelRoute({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();
  const { level, homeForLevel } = useInterfaceLevel();

  const min = routeMinLevel(location);

  // Not a gated route → nothing to enforce.
  if (min === null) return <>{children}</>;

  if (isLoading) {
    return (
      <div className="flex h-[100svh] w-full items-center justify-center bg-[#05060a] text-sm text-muted-foreground">
        Checking access…
      </div>
    );
  }

  if (!isAuthenticated) return <Redirect to="/login" />;

  if (!isLevelAtLeast(level, min)) {
    const home = homeForLevel(level);
    // Guard against redirecting onto another forbidden/looping route.
    if (home !== location) return <Redirect to={home} />;
    return <Redirect to="/" />;
  }

  return <>{children}</>;
}
