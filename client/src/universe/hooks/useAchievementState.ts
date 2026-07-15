/**
 * Achievement Star Engine — state.
 *
 * Tracks which achievement stars are unlocked, persisted to localStorage so
 * the Universe remembers everything across visits. `unlock` triggers the
 * cinematic unlock (dissolving lock + golden particles), handled by the
 * star component itself; this hook only owns the boolean ledger.
 *
 * TODO(supabase): promote to a server-side merit ledger when one exists —
 * the call site is isolated in `unlock` so it is a single-line change.
 */
import { useCallback, useState } from "react";

const STORAGE_KEY = "zk:universe:achievements";

function readInitial(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function useAchievementState() {
  const [unlocked, setUnlocked] = useState<Record<string, boolean>>(readInitial);
  const [justUnlocked, setJustUnlocked] = useState<string | null>(null);

  const persist = (next: Record<string, boolean>) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — holds for the session */
    }
  };

  const isUnlocked = useCallback(
    (id: string) => !!unlocked[id],
    [unlocked]
  );

  const unlock = useCallback((id: string) => {
    setUnlocked((prev) => {
      if (prev[id]) return prev;
      // TODO(supabase): persist server-side, e.g.
      //   apiRequest("POST", "/api/achievements/unlock", { id });
      const next = { ...prev, [id]: true };
      persist(next);
      return next;
    });
    setJustUnlocked(id);
    // clear the "just unlocked" pulse after the celebration plays
    window.setTimeout(() => setJustUnlocked(null), 2600);
  }, []);

  return { isUnlocked, unlock, justUnlocked };
}
