import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./locked-constellation.css";

type StarState = "locked" | "unlocking" | "unlocked";

export interface LockedStarDef {
  /** Stable id — used for the localStorage key + ARIA wiring. Never reuse. */
  id: string;
  /** Position across the scene, as a percentage of the hero (left / top). */
  x: number;
  y: number;
  /** Outline / accent colour — gold or pale-blue to match the cockpit palette. */
  accent: "gold" | "blue";
  /** Short label announced to screen readers / shown as the tooltip eyebrow. */
  label: string;
  /** The EXACT mission or action required to unlock this star. */
  requirement: string;
}

export interface LockedConstellationProps {
  /** Namespaced so these keys never collide with the hero mission overlay. */
  storagePrefix?: string;
  stars?: LockedStarDef[];
  /** Override the reduced-motion flag; falls back to the media query if unset. */
  reduceMotion?: boolean;
  /** Fired once when a given star finishes unlocking. */
  onUnlock?: (id: string) => void;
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

// A comic-book starburst: alternating long/short spikes around the centre.
// Returns an SVG points string in a 0..100 viewBox.
function burstPoints(spikes: number, outer: number, inner: number): string {
  const cx = 50;
  const cy = 50;
  const step = Math.PI / spikes;
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = i * step - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(" ");
}

// Halftone-style spark accents — small dots scattered around the burst.
const SPARKS = [
  { cx: 18, cy: 24, r: 2.2 },
  { cx: 82, cy: 30, r: 1.6 },
  { cx: 74, cy: 78, r: 2.4 },
  { cx: 26, cy: 80, r: 1.5 },
  { cx: 50, cy: 12, r: 1.3 },
];

const DEFAULT_STARS: LockedStarDef[] = [
  { id: "chapter", x: 22, y: 20, accent: "blue", label: "Chapter node", requirement: "Join a Chapter to unlock." },
  { id: "honor-3", x: 79, y: 24, accent: "gold", label: "Honor node", requirement: "Reach Honor level 3 to unlock." },
  { id: "profile", x: 85, y: 52, accent: "blue", label: "Profile node", requirement: "Complete your profile to unlock." },
  { id: "mission", x: 13, y: 46, accent: "gold", label: "Mission node", requirement: "Complete mission to unlock this star." },
  { id: "owner", x: 70, y: 74, accent: "gold", label: "Owner node", requirement: "Owner access required." },
];

const GOLD_GRAD = { soft: "#e6c877", mid: "#d4a84b", deep: "#b8873a" };
const BLUE_GRAD = { soft: "#8cc5ff", mid: "#4aa3ff", deep: "#2f7fd6" };

interface StarNodeProps {
  def: LockedStarDef;
  storageKey: string;
  reduceMotion: boolean;
  coarse: boolean;
  onUnlock?: (id: string) => void;
}

function LockedStarNode({ def, storageKey, reduceMotion, coarse, onUnlock }: StarNodeProps) {
  const [state, setState] = useState<StarState>(() => {
    if (typeof window === "undefined") return "locked";
    try {
      return window.localStorage.getItem(storageKey) === "unlocked" ? "unlocked" : "locked";
    } catch {
      return "locked";
    }
  });
  const [tipOpen, setTipOpen] = useState(false);
  const [liveMsg, setLiveMsg] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const stash = timers.current;
    return () => stash.forEach(clearTimeout);
  }, []);

  const accent = def.accent === "blue" ? BLUE_GRAD : GOLD_GRAD;
  const gradId = `zk-lstar-${def.id}`;
  const tipId = `${gradId}-tip`;

  const finishUnlock = useCallback(() => {
    setState("unlocked");
    try {
      window.localStorage.setItem(storageKey, "unlocked");
    } catch {
      /* storage unavailable — unlock holds for this session only */
    }
    setLiveMsg(`${def.label} unlocked.`);
    onUnlock?.(def.id);
  }, [def.id, def.label, onUnlock, storageKey]);

  // Complete the mission (locked → unlocking → unlocked). No missions table
  // exists in this codebase, so completion is simulated + persisted locally,
  // mirroring StarUnlockMission. When a server mission ledger exists, gate this.
  const complete = useCallback(() => {
    if (state !== "locked") return;
    setTipOpen(false);
    setState("unlocking");
    const dur = reduceMotion ? 120 : 640;
    const t = setTimeout(finishUnlock, dur);
    timers.current.push(t);
  }, [finishUnlock, reduceMotion, state]);

  const onEnter = () => {
    if (!coarse) setTipOpen(true);
  };
  const onLeave = () => {
    if (!coarse) setTipOpen(false);
  };
  const onClick = () => {
    if (state === "locked") {
      if (coarse && !tipOpen) {
        setTipOpen(true); // first tap reveals the requirement
        return;
      }
      complete();
    }
    // unlocked → active node; no destination wired yet.
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    } else if (e.key === "Escape") {
      setTipOpen(false);
    }
  };

  const isLocked = state === "locked";
  const ariaLabel = isLocked
    ? `${def.label}, locked. ${def.requirement}`
    : `${def.label}, unlocked.`;

  return (
    <div
      className="zk-lstar"
      data-state={state}
      data-testid={`locked-star-${def.id}`}
      style={{ left: `${def.x}%`, top: `${def.y}%` }}
    >
      <div
        id={tipId}
        role="tooltip"
        className={`zk-lstar__tip ${tipOpen ? "is-open" : ""}`}
      >
        <p className="zk-lstar__tip-eyebrow">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
            <rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
          Locked node
        </p>
        <p className="zk-lstar__tip-body">{def.requirement}</p>
        <span className="zk-lstar__tip-hint">
          {coarse ? "Tap to complete mission" : "Complete the mission to unlock"}
        </span>
      </div>

      <button
        type="button"
        className="zk-lstar__hit"
        style={
          {
            "--zk-accent": accent.mid,
            "--zk-glow": def.accent === "blue" ? "rgba(74,163,255,0.55)" : "rgba(212,168,75,0.55)",
          } as React.CSSProperties
        }
        aria-label={ariaLabel}
        aria-describedby={isLocked ? tipId : undefined}
        aria-pressed={state === "unlocked"}
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        onFocus={() => setTipOpen(true)}
        onBlur={() => setTipOpen(false)}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <span className="zk-lstar__scene">
          <span className="zk-lstar__glow" />
          <span className="zk-lstar__shockwave" />

          <svg className="zk-lstar__glyph" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <radialGradient id={`${gradId}-fill`} cx="50%" cy="42%" r="62%">
                <stop offset="0%" stopColor={accent.soft} />
                <stop offset="60%" stopColor={accent.mid} />
                <stop offset="100%" stopColor={accent.deep} />
              </radialGradient>
            </defs>
            {/* comic-book pointed starburst, thin outline */}
            <polygon
              points={burstPoints(8, 46, 20)}
              fill={`url(#${gradId}-fill)`}
              stroke={accent.soft}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* inner facet for a crisp linework read */}
            <polygon
              points={burstPoints(8, 26, 11)}
              fill="none"
              stroke={accent.soft}
              strokeWidth="0.9"
              opacity="0.55"
            />
            {/* halftone spark accents */}
            <g className="zk-lstar__spark" fill={accent.soft}>
              {SPARKS.map((s, i) => (
                <circle key={i} cx={s.cx} cy={s.cy} r={s.r} />
              ))}
            </g>
          </svg>

          <svg className="zk-lstar__lock" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="21" fill="#0e1016" stroke="#4a4555" strokeWidth="2" />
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

      <span className="zk-lstar__sr" aria-live="polite">{liveMsg}</span>
    </div>
  );
}

/**
 * Locked constellation — multiple locked "map nodes" spread across the member
 * universe. Each is a comic-book starburst with a lock, dimmed while locked and
 * a hover tooltip naming the exact unlock requirement. Unlock state persists
 * per-star in localStorage (same pattern as StarUnlockMission); each star has a
 * stable id used for its key.
 */
export default function LockedConstellation({
  storagePrefix = "zk:lstar",
  stars = DEFAULT_STARS,
  reduceMotion: reduceMotionProp,
  onUnlock,
}: LockedConstellationProps) {
  const reduceMotionQuery = useMediaQuery("(prefers-reduced-motion: reduce)");
  const reduceMotion = reduceMotionProp ?? reduceMotionQuery;
  const coarse = useMediaQuery("(pointer: coarse)");

  const nodes = useMemo(
    () =>
      stars.map((def) => (
        <LockedStarNode
          key={def.id}
          def={def}
          storageKey={`${storagePrefix}:${def.id}`}
          reduceMotion={reduceMotion}
          coarse={coarse}
          onUnlock={onUnlock}
        />
      )),
    [coarse, onUnlock, reduceMotion, stars, storagePrefix]
  );

  return (
    <div className="zk-constellation" data-testid="locked-constellation">
      {nodes}
    </div>
  );
}
