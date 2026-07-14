import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  deriveInterfaceLevel,
  canAccessRoute,
  canAccessFeature,
  isLevelAtLeast,
  isInterfaceLevel,
  homeForLevel,
  type InterfaceLevel,
  type MemberFeature,
} from "@/lib/interface-levels";

// Testing/override path: set localStorage `zk:interface-level` to any level
// code (pre | onboarded | participation | flight | universe | admin) to force
// the resolved level in the browser without backend data. Clear it to fall
// back to the real derivation. This exists because the gating columns are
// additive and may not be populated yet — see interface-levels.ts.
const OVERRIDE_KEY = "zk:interface-level";

function readOverride(): string | null {
  try {
    return localStorage.getItem(OVERRIDE_KEY);
  } catch {
    return null;
  }
}

export interface UseInterfaceLevel {
  level: InterfaceLevel;
  isAtLeast: (min: InterfaceLevel) => boolean;
  canRoute: (path: string) => boolean;
  canFeature: (feature: MemberFeature) => boolean;
  homeForLevel: (level: InterfaceLevel) => string;
  /** Force an override level in this browser (or clear with null). */
  setOverride: (level: InterfaceLevel | null) => void;
  override: InterfaceLevel | null;
}

export function useInterfaceLevel(): UseInterfaceLevel {
  const { user } = useAuth();
  const [override, setOverrideState] = useState<string | null>(() => readOverride());

  // Keep in sync if another tab / component changes the override.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === OVERRIDE_KEY) setOverrideState(readOverride());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setOverride = useCallback((next: InterfaceLevel | null) => {
    try {
      if (next) localStorage.setItem(OVERRIDE_KEY, next);
      else localStorage.removeItem(OVERRIDE_KEY);
    } catch {
      /* storage unavailable — override holds for this render only */
    }
    setOverrideState(next);
  }, []);

  const level = deriveInterfaceLevel(user, { override });

  return {
    level,
    isAtLeast: (min) => isLevelAtLeast(level, min),
    canRoute: (path) => canAccessRoute(level, path),
    canFeature: (feature) => canAccessFeature(level, feature),
    homeForLevel,
    setOverride,
    override: isInterfaceLevel(override) ? override : null,
  };
}
