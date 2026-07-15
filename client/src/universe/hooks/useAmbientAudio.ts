/**
 * Audio Engine — procedural ambient soundscape.
 *
 * No music. No loops. No samples. The entire soundscape is synthesized live
 * from oscillators and filtered noise, with very slow LFOs and randomized
 * detune so it never obviously repeats. It is meant to sit almost below
 * consciousness — warm evolving pads + a faint space ambience.
 *
 * Browser policy requires a user gesture to start audio, so `start()` is
 * called from the "Enter" interaction (and the intro sequence kicks off then).
 */
import { useCallback, useEffect, useRef, useState } from "react";

export interface AmbientAudioController {
  start: () => void;
  started: boolean;
  muted: boolean;
  volume: number;
  setVolume: (v: number) => void;
  toggleMute: () => void;
}

const STORAGE_KEY = "zk:universe:audio";

/** A few warm, open voicings the engine drifts between. */
const VOICINGS: Record<string, number[]> = {
  Am: [110.0, 164.81, 220.0, 329.63], // A2 / E3 / A3 / E4 — open fifth
  C: [130.81, 196.0, 261.63, 392.0], // C3 / G3 / C4 / G4
  F: [87.31, 130.81, 174.61, 261.63], // F2 / C3 / F3 / C4
  Em: [82.41, 123.47, 164.81, 246.94], // E2 / B2 / E3 / B3
};
const VOICING_NAMES = Object.keys(VOICINGS);

export function useAmbientAudio(): AmbientAudioController {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const padGainRef = useRef<GainNode | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);
  const schedulersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      return s ? JSON.parse(s).volume ?? 0.5 : 0.5;
    } catch {
      return 0.5;
    }
  });

  const persist = useCallback((v: number, m: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ volume: v, muted: m }));
    } catch {
      /* storage unavailable */
    }
  }, []);

  /** Schedule a slow, randomized drift so the pad never settles into a loop. */
  const scheduleDrift = useCallback(() => {
    if (!ctxRef.current) return;
    const ctx = ctxRef.current;
    const t = setTimeout(() => {
      // randomize detune of each oscillator gently
      oscillatorsRef.current.forEach((osc) => {
        const target = (Math.random() - 0.5) * 12; // ±6 cents-ish
        osc.detune.cancelScheduledValues(ctx.currentTime);
        osc.detune.linearRampToValueAtTime(
          target,
          ctx.currentTime + 6 + Math.random() * 6
        );
      });
      scheduleDrift();
    }, 9000 + Math.random() * 7000);
    schedulersRef.current.push(t);
  }, []);

  const start = useCallback(() => {
    if (ctxRef.current) {
      ctxRef.current.resume?.();
      setStarted(true);
      return;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    ctxRef.current = ctx;

    // master
    const master = ctx.createGain();
    master.gain.value = 0; // fade in
    master.connect(ctx.destination);
    masterRef.current = master;

    // ---- pad chain: oscs → pad gain → tremolo → lowpass(ler) → master ----
    const padGain = ctx.createGain();
    padGain.gain.value = 0.0;
    padGainRef.current = padGain;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;
    filter.Q.value = 0.6;

    const tremolo = ctx.createGain();
    tremolo.gain.value = 0.85;

    padGain.connect(filter);
    filter.connect(tremolo);
    tremolo.connect(master);

    // LFO modulating filter cutoff (very slow, meditative)
    const filterLfo = ctx.createOscillator();
    filterLfo.type = "sine";
    filterLfo.frequency.value = 0.06;
    const filterLfoGain = ctx.createGain();
    filterLfoGain.gain.value = 260;
    filterLfo.connect(filterLfoGain).connect(filter.frequency);
    filterLfo.start();

    // LFO modulating tremolo (subtle breathing of amplitude)
    const tremLfo = ctx.createOscillator();
    tremLfo.type = "sine";
    tremLfo.frequency.value = 0.09;
    const tremLfoGain = ctx.createGain();
    tremLfoGain.gain.value = 0.12;
    tremLfo.connect(tremLfoGain).connect(tremolo.gain);
    tremLfo.start();

    // oscillators — start on a warm open voicing
    const initial = VOICINGS[VOICING_NAMES[0]];
    initial.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sine" : i === 3 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 10;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.5 : 0.28 / (i + 1);
      osc.connect(g).connect(padGain);
      osc.start();
      oscillatorsRef.current.push(osc);
    });

    // slow voicing drift — drift between chords over very long arcs
    let voicingIdx = 0;
    const driftVoicing = () => {
      if (!ctxRef.current) return;
      voicingIdx = (voicingIdx + 1) % VOICING_NAMES.length;
      const next = VOICINGS[VOICING_NAMES[voicingIdx]];
      oscillatorsRef.current.forEach((osc, i) => {
        const target = next[i] ?? next[0];
        osc.frequency.cancelScheduledValues(ctxRef.current!.currentTime);
        osc.frequency.exponentialRampToValueAtTime(
          target,
          ctxRef.current!.currentTime + 8 + Math.random() * 4
        );
      });
      const t = setTimeout(driftVoicing, 26000 + Math.random() * 18000);
      schedulersRef.current.push(t);
    };
    const t0 = setTimeout(driftVoicing, 30000 + Math.random() * 10000);
    schedulersRef.current.push(t0);

    scheduleDrift();

    // ---- noise bed: filtered noise → very low gain → master ----
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let last = 0; // brown-ish noise (smoother than white)
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 380;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;
    noise.connect(noiseFilter).connect(noiseGain).connect(master);
    noise.start();
    noiseGainRef.current = noiseGain;

    // fade in
    const targetVol = muted ? 0 : volume;
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 4);
    padGain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 6);

    setStarted(true);
  }, [muted, volume, scheduleDrift]);

  const setVolume = useCallback(
    (v: number) => {
      const clamped = Math.max(0, Math.min(1, v));
      setVolumeState(clamped);
      persist(clamped, muted);
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (ctx && master && !muted) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.linearRampToValueAtTime(clamped, ctx.currentTime + 0.3);
      }
    },
    [muted, persist]
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      persist(volume, next);
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (ctx && master) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.linearRampToValueAtTime(
          next ? 0 : volume,
          ctx.currentTime + 0.4
        );
      }
      return next;
    });
  }, [volume, persist]);

  // cleanup
  useEffect(() => {
    return () => {
      schedulersRef.current.forEach(clearTimeout);
      schedulersRef.current = [];
      oscillatorsRef.current.forEach((o) => {
        try {
          o.stop();
        } catch {
          /* already stopped */
        }
      });
      oscillatorsRef.current = [];
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
    };
  }, []);

  return { start, started, muted, volume, setVolume, toggleMute };
}
