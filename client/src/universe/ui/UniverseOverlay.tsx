/**
 * UI Overlay System — the minimal, luxurious interface layer above the Universe.
 *
 * Cinematic intro gate (black silence → "Enter the Universe" → fade), the
 * ZACKERZ wordmark settling in late, a glassmorphic audio control with mute +
 * volume, and a subtle hint. Nothing clutters. Every element earns its place.
 */
import { useEffect, useRef, useState } from "react";
import type { AmbientAudioController } from "../hooks/useAmbientAudio";
import { clamp01 } from "../lib/easings";

interface OverlayProps {
  entered: boolean;
  enter: () => void;
  audio: AmbientAudioController;
  introStartRef: React.MutableRefObject<number>;
  isTouch: boolean;
  focusId: string | null;
  onReturn: () => void;
}

export function UniverseOverlay({
  entered,
  enter,
  audio,
  introStartRef,
  isTouch,
  focusId,
  onReturn,
}: OverlayProps) {
  const [elapsed, setElapsed] = useState(0);
  const rafRef = useRef<number>(0);

  // Esc returns to the home vantage
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && focusId) onReturn();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusId, onReturn]);

  // drive DOM intro state from the shared intro timeline (ref → state, throttled)
  useEffect(() => {
    const tick = () => {
      const start = introStartRef.current;
      if (start > 0) {
        setElapsed((performance.now() - start) / 1000);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [introStartRef]);

  // black overlay: hold during silence, then fade to reveal stars
  const blackOpacity = clamp01(1 - elapsed / 1.2);
  // wordmark: a transient cinematic title — fades in late, holds, dissolves away
  const wmIn = clamp01((elapsed - 6) / 1.2);
  const wmOut = clamp01(1 - (elapsed - 8.8) / 1.4);
  const wordmarkOpacity = Math.min(wmIn, wmOut);
  const wordmarkSpread = 0.5 + (1 - wordmarkOpacity) * 0.4;
  // hint appears once the universe is live
  const hintOpacity = clamp01((elapsed - 6.8) / 0.8) * 0.9;

  return (
    <>
      {/* cinematic intro gate — black silence + enter */}
      <div
        className="zk-universe-gate"
        style={{ opacity: entered ? 0 : 1, pointerEvents: entered ? "none" : "auto" }}
        aria-hidden={entered}
      >
        <div className="zk-universe-gate__inner">
          <div className="zk-universe-gate__mark">ZACKERZ</div>
          <div className="zk-universe-gate__sub">A Living Digital Universe</div>
          <button
            type="button"
            className="zk-universe-enter"
            onClick={enter}
            aria-label="Enter the Universe and begin the ambient soundscape"
          >
            Enter the Universe
          </button>
        </div>
      </div>

      {/* black fade that holds during the intro silence */}
      <div
        className="zk-universe-black"
        style={{ opacity: entered ? blackOpacity : 0 }}
      />

      {/* return-to-home control when traveling to a star */}
      <button
        type="button"
        className="zk-universe-return"
        style={{
          opacity: focusId ? 1 : 0,
          pointerEvents: focusId ? "auto" : "none",
        }}
        onClick={onReturn}
        aria-label="Return to the Universe"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
        Return to the Universe
      </button>

      {/* vignette */}
      <div className="zk-universe-vignette" />

      {/* ZACKERZ wordmark */}
      <div
        className="zk-universe-wordmark"
        style={{
          opacity: wordmarkOpacity,
          letterSpacing: `${wordmarkSpread}em`,
        }}
      >
        <div className="zk-universe-wordmark__text">ZACKERZ</div>
        <div className="zk-universe-wordmark__eyebrow">The Universe</div>
      </div>

      {/* hint */}
      <div
        className={`zk-universe-hint${isTouch ? " zk-universe-hint--touch" : ""}`}
        style={{ opacity: hintOpacity }}
      >
        {isTouch ? "Tap the stars" : "Drift the cursor · hover the stars"}
      </div>

      {/* audio control */}
      <div
        className="zk-universe-audio"
        style={{ opacity: entered ? 1 : 0, pointerEvents: entered ? "auto" : "none" }}
      >
        <button
          type="button"
          className="zk-universe-audio__btn"
          onClick={audio.toggleMute}
          aria-label={audio.muted ? "Unmute ambient sound" : "Mute ambient sound"}
          title={audio.muted ? "Unmute" : "Mute"}
        >
          {audio.muted ? <IconMuted /> : <IconSound />}
        </button>
        <input
          className="zk-universe-audio__slider"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={audio.muted ? 0 : audio.volume}
          onChange={(e) => audio.setVolume(parseFloat(e.target.value))}
          aria-label="Ambient volume"
        />
      </div>
    </>
  );
}

function IconSound() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" opacity="0.5" />
    </svg>
  );
}

function IconMuted() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="m17 9 4 4m0-4-4 4" />
    </svg>
  );
}
