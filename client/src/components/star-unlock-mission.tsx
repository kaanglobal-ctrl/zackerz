import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./star-unlock-mission.css";

type MissionState = "locked" | "arming" | "unlocking" | "unlocked";

interface Particle {
  px: string;
  py: string;
  delay: string;
}

export interface StarUnlockMissionProps {
  /** Stable id used for the localStorage key + ARIA wiring. */
  missionId?: string;
  eyebrow?: string;
  title?: string;
  objective?: string;
  /** Reward chip shown on success (omit to hide). */
  reward?: string;
  successTitle?: string;
  successBody?: string;
  /** Fired once when the star finishes unlocking. */
  onUnlock?: (missionId: string) => void;
}

const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
};

/**
 * Star Unlock mission — a locked→unlocked mission star with a two-stage
 * popover (locked objective → success celebration), particle burst, glow and
 * idle twinkle. Ported from the standalone demo; re-themed to ZACKERZ gold.
 *
 * Persistence: unlock state survives reload via localStorage. There is no
 * missions/achievements table in this codebase, so state is kept local.
 * See the `onUnlock` hook + the TODO below for where Supabase would plug in.
 */
export default function StarUnlockMission({
  missionId = "star-unlock",
  eyebrow = "Order · Mission 03",
  title = "Star Unlock",
  objective = "Recover the lost star to light the brotherhood's path.",
  reward = "+150 XP",
  successTitle = "Star Unlocked!",
  successBody = "Your path is illuminated.",
  onUnlock,
}: StarUnlockMissionProps) {
  const storageKey = `zk:mission:${missionId}`;

  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const coarse = useMediaQuery("(pointer: coarse)");

  const [state, setState] = useState<MissionState>(() => {
    if (typeof window === "undefined") return "locked";
    try {
      return window.localStorage.getItem(storageKey) === "unlocked"
        ? "unlocked"
        : "locked";
    } catch {
      return "locked";
    }
  });
  const [lockedOpen, setLockedOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [liveMsg, setLiveMsg] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const openBy = useRef<"hover" | "focus" | "tap" | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const isLocked = state === "locked";

  useEffect(() => {
    const stash = timers.current;
    return () => {
      clearTimeout(hoverTimer.current);
      stash.forEach(clearTimeout);
    };
  }, []);

  const closeLocked = useCallback(() => {
    if (openBy.current === "focus" && document.activeElement === buttonRef.current) {
      return; // keep open while focused
    }
    setLockedOpen(false);
    openBy.current = null;
  }, []);

  const openLocked = useCallback(
    (source: "hover" | "focus" | "tap") => {
      if (state !== "locked") return;
      openBy.current = source;
      setLockedOpen(true);
    },
    [state]
  );

  const makeParticles = useCallback(() => {
    const n = reduceMotion ? 0 : 10;
    const next: Particle[] = [];
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.3;
      const dist = 46 + Math.random() * 24;
      next.push({
        px: `${(Math.cos(ang) * dist).toFixed(1)}px`,
        py: `${(Math.sin(ang) * dist).toFixed(1)}px`,
        delay: `${(Math.random() * 60).toFixed(0)}ms`,
      });
    }
    setParticles(next);
  }, [reduceMotion]);

  const finishUnlock = useCallback(() => {
    setState("unlocked");
    try {
      window.localStorage.setItem(storageKey, "unlocked");
    } catch {
      /* storage unavailable — state stays for this session only */
    }
    // TODO(supabase): persist mission completion server-side here. This
    // codebase has no missions/achievements table, so state is local-only.
    // When a `mission_completions` (or the existing merit ledger) pattern
    // exists, replace the localStorage write above with an API call, e.g.
    //   apiRequest("POST", "/api/missions/complete", { missionId });
    onUnlock?.(missionId);

    setSuccessOpen(true);
    setLiveMsg(`${successTitle} ${successBody}`);

    const t = setTimeout(() => setSuccessOpen(false), 2600);
    timers.current.push(t);
  }, [missionId, onUnlock, storageKey, successBody, successTitle]);

  const beginMission = useCallback(() => {
    if (state !== "locked") return;
    setLockedOpen(false);
    openBy.current = null;
    setState("arming");

    const toUnlocking = setTimeout(
      () => {
        setState("unlocking");
        makeParticles();
        const burst = reduceMotion ? 120 : 700;
        const toFinish = setTimeout(finishUnlock, burst);
        timers.current.push(toFinish);
      },
      reduceMotion ? 0 : 180
    );
    timers.current.push(toUnlocking);
  }, [finishUnlock, makeParticles, reduceMotion, state]);

  // hover intent (desktop only)
  const onMouseEnter = () => {
    if (coarse) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => openLocked("hover"), 400);
  };
  const onMouseLeave = () => {
    if (coarse) return;
    clearTimeout(hoverTimer.current);
    closeLocked();
  };

  const onClick = () => {
    if (state !== "locked") return;
    if (coarse && !lockedOpen) {
      openLocked("tap"); // first tap reveals the objective; second starts
      return;
    }
    beginMission();
  };

  // outside click + Esc dismiss
  useEffect(() => {
    if (!lockedOpen && !successOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setLockedOpen(false);
        setSuccessOpen(false);
        openBy.current = null;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLockedOpen(false);
        setSuccessOpen(false);
        openBy.current = null;
      }
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [lockedOpen, successOpen]);

  const stateClass = useMemo(() => {
    switch (state) {
      case "arming":
        return "is-arming";
      case "unlocking":
        return "is-unlocking";
      case "unlocked":
        return "is-unlocked";
      default:
        return "is-locked";
    }
  }, [state]);

  const ctaLabel = coarse ? "Tap to begin mission" : "Begin the mission";
  const stateLabel = state === "unlocked" ? "Unlocked" : "Locked";
  const lockedTipId = `${missionId}-tip-locked`;

  return (
    <div ref={rootRef} className="zk-star" data-state={state}>
      {/* LOCKED popover */}
      <div
        id={lockedTipId}
        className={`zk-star__tip zk-star__tip--locked ${lockedOpen ? "is-open" : ""}`}
        role="status"
      >
        <p className="zk-star__tip-eyebrow">{eyebrow}</p>
        <p className="zk-star__tip-title">{title}</p>
        <p className="zk-star__tip-body">{objective}</p>
        <button
          type="button"
          className="zk-star__tip-cta"
          onClick={(e) => {
            e.stopPropagation();
            beginMission();
          }}
        >
          {ctaLabel}
        </button>
      </div>

      {/* SUCCESS popover */}
      <div
        className={`zk-star__tip zk-star__tip--success ${successOpen ? "is-open" : ""}`}
        role="status"
      >
        <p className="zk-star__tip-title">{successTitle}</p>
        <p className="zk-star__tip-body">{successBody}</p>
        {reward && <span className="zk-star__reward">{reward}</span>}
      </div>

      <button
        ref={buttonRef}
        type="button"
        className={`zk-star__button ${stateClass}`}
        aria-label={
          state === "unlocked"
            ? "Star unlocked"
            : state === "locked"
              ? "Start Star Unlock mission"
              : "Star Unlock mission starting"
        }
        aria-describedby={isLocked ? lockedTipId : undefined}
        aria-pressed={state === "unlocked"}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onFocus={() => openLocked("focus")}
        onBlur={closeLocked}
        onClick={onClick}
      >
        <span className="zk-star__scene">
          <span className="zk-star__glow" />
          <span className="zk-star__shockwave" />
          <span className="zk-star__particles">
            {particles.map((p, i) => (
              <span
                key={i}
                className="zk-star__particle"
                style={
                  {
                    "--zk-px": p.px,
                    "--zk-py": p.py,
                    animationDelay: p.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </span>

          <svg className="zk-star__glyph" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <linearGradient id={`${missionId}-goldGrad`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e6c877" />
                <stop offset="55%" stopColor="#d4a84b" />
                <stop offset="100%" stopColor="#b8873a" />
              </linearGradient>
            </defs>
            <polygon
              points="50,6 61,38 95,38 67,58 78,92 50,72 22,92 33,58 5,38 39,38"
              fill={`url(#${missionId}-goldGrad)`}
              stroke="rgba(0,0,0,0.15)"
              strokeWidth="1"
            />
          </svg>

          <svg className="zk-star__lock" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="22" fill="#0e1016" stroke="#4a4555" strokeWidth="2" />
            <path
              d="M17 23 v-3 a7 7 0 0 1 14 0 v3"
              fill="none"
              stroke="#b9b2c6"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <rect x="15" y="22" width="18" height="13" rx="3" fill="#b9b2c6" />
          </svg>
        </span>
      </button>

      {/* colour-independent state text + polite live region */}
      <span className="zk-star__sr">{stateLabel}</span>
      <span className="zk-star__sr" aria-live="polite">
        {liveMsg}
      </span>
    </div>
  );
}
