import { MERIT_RANKS, type MeritRank } from "@shared/merits";

function LevelzSeal({ unlocked, current, uid }: { unlocked: boolean; current: boolean; uid: string }) {
  const accent = "#5C8374";
  const ringId = `levelz-ring-${uid}`;
  const metalId = `levelz-metal-${uid}`;
  const shineId = `levelz-shine-${uid}`;

  return (
    <svg
      width="52"
      height="52"
      viewBox="0 0 60 60"
      style={{
        display: "block",
        opacity: unlocked ? 1 : 0.55,
        filter: current
          ? `drop-shadow(0 3px 6px rgba(0,0,0,0.55)) drop-shadow(0 0 5px ${accent}55)`
          : "drop-shadow(0 2px 4px rgba(0,0,0,0.45))",
      }}
    >
      <defs>
        <radialGradient id={metalId} cx="33%" cy="28%" r="75%">
          {unlocked ? (
            <>
              <stop offset="0%" stopColor="#8C9A93" />
              <stop offset="45%" stopColor="#556259" />
              <stop offset="100%" stopColor="#252B27" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#43443F" />
              <stop offset="55%" stopColor="#2A2B27" />
              <stop offset="100%" stopColor="#161715" />
            </>
          )}
        </radialGradient>
        <linearGradient id={ringId} x1="10%" y1="0%" x2="90%" y2="100%">
          {unlocked ? (
            <>
              <stop offset="0%" stopColor="#9FB8AC" />
              <stop offset="100%" stopColor="#3F5449" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#4A4B46" />
              <stop offset="100%" stopColor="#2A2B27" />
            </>
          )}
        </linearGradient>
        <radialGradient id={shineId} cx="32%" cy="24%" r="30%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={unlocked ? 0.35 : 0.12} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="30" cy="30" r="27" fill={`url(#${metalId})`} stroke={`url(#${ringId})`} strokeWidth={current ? 2.5 : 1.5} />
      <circle cx="30" cy="30" r="27" fill={`url(#${shineId})`} />
      <circle cx="30" cy="30" r="20.5" fill="none" stroke={`url(#${ringId})`} strokeWidth="1" opacity="0.65" />
      <path
        d="M30 16 L34.3 25.7 L44 27 L36.8 34 L38.4 44 L30 39 L21.6 44 L23.2 34 L16 27 L25.7 25.7 Z"
        fill="none"
        stroke={`url(#${ringId})`}
        strokeWidth="1.25"
        opacity={unlocked ? 0.95 : 0.45}
      />
    </svg>
  );
}

export function rankIndexForTotal(total: number, ranks: MeritRank[] = MERIT_RANKS): number {
  let idx = 0;
  ranks.forEach((r: MeritRank, i: number) => {
    if (total >= r.min) idx = i;
  });
  return idx;
}

export default function LevelzChain({ total }: { total: number }) {
  const ranks = MERIT_RANKS;
  const curIdx = rankIndexForTotal(total, ranks);
  const next = ranks[curIdx + 1];
  const prev = ranks[curIdx];
  const span = next ? next.min - prev.min : 1;
  const progressed = next ? total - prev.min : 1;
  const pct = next ? Math.min(100, Math.round((progressed / span) * 100)) : 100;

  return (
    <div className="relative flex flex-col rounded-lg border border-[#2A2B27] bg-[#0B0D0C] p-5">
      <div
        className="absolute left-[46px] top-[46px] bottom-[46px] w-px"
        style={{
          background:
            "repeating-linear-gradient(to bottom, #3A3A36 0, #3A3A36 4px, transparent 4px, transparent 8px)",
        }}
      />
      {ranks.map((rank, i) => {
        const unlocked = i <= curIdx;
        const isCurrent = i === curIdx;
        return (
          <div key={rank.name} className="relative z-10 flex gap-4 py-3">
            <div className="flex flex-shrink-0 flex-col items-center">
              <LevelzSeal unlocked={unlocked} current={isCurrent} uid={String(i)} />
              {isCurrent && next && (
                <div className="relative mt-1.5 w-0.5 flex-1 bg-[#242320]" style={{ minHeight: 16 }}>
                  <div
                    className="absolute left-0 top-0 w-full bg-[#5C8374]"
                    style={{ height: `${pct}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex-1 pt-1">
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <h3
                  className="m-0 font-display text-base"
                  style={{ color: unlocked ? "#E8E1D3" : "#5B5A54" }}
                >
                  {rank.name}
                </h3>
                <span
                  className="whitespace-nowrap font-mono text-sm font-medium"
                  style={{ color: unlocked ? "#5C8374" : "#4A4944" }}
                >
                  {rank.min.toLocaleString()} MRT
                </span>
              </div>
              <p className="m-0 text-[13.5px] leading-snug" style={{ color: unlocked ? "#B7AF9E" : "#4A4944" }}>
                {isCurrent ? "Current rank — " : !unlocked ? "Sealed — " : ""}
                {rank.note}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
