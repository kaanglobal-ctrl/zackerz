// ZACKERZ Perks — canonical config (V1 scaffold)
// -----------------------------------------------
// Single source of truth for the member value / perks program. Mirrors the
// pattern of shared/merits.ts: a typed definition list that both the client
// (Flight Deck Perks page) and the server (routes + service layer) import, and
// which is seeded into the `perk_definitions` table by migrations/0006_perks.sql.
//
// Master strategy (see zackerz-perks-superprompt.md): the order procures tools
// at the company level and passes them to members free. Two procurement models:
//   - metered  APIs  (AI, translation, image…) proxied through the backend,
//                     capped per-member via quotas. Highest leverage.
//   - seat     SaaS  (1Password, Coursera, Priority Pass…) — per-seat licenses,
//                     provisioned/revoked in the Flight Deck.
//   - external       partner discounts / access with no per-seat billing.
//   - credential     portable verifiable credentials minted from merits/Levels.
//
// V1 is scaffold only: no real vendor API calls. Usage / cost / provisioning
// numbers surfaced in the Flight Deck are mock (see server/perks.ts) until the
// V2 proxy + Supabase counters are wired.

export type PerkCategory = "metered" | "seat" | "external" | "credential";

// Where the perk is primarily consumed. Control always lives in the Flight
// Deck; this marks the member-facing surface (or "external" when there is none
// inside ZACKERZ).
export type PerkSurface = "flight_deck" | "universe" | "external";

// Metering unit for metered perks. Seat/external/credential perks have no unit.
export type PerkUnit =
  | "tokens"
  | "chars"
  | "images"
  | "minutes"
  | "queries"
  | "seats";

export interface PerkDef {
  key: string;
  name: string;
  category: PerkCategory;
  surface: PerkSurface;
  description: string;
  // Baseline per-member allowance for one quota period (metered → per day;
  // seat → seats, typically 1). null for external/credential perks that are
  // not metered. Higher Levels scale this — see quotaForLevel().
  defaultQuota: number | null;
  unit: PerkUnit | null;
}

// Membership Levels 1–5. Higher Levels unlock higher metered quotas and more
// seat entitlements (see §5.3 — learning licenses are tiered by Level).
export type MemberLevel = 1 | 2 | 3 | 4 | 5;
export const MEMBER_LEVELS: MemberLevel[] = [1, 2, 3, 4, 5];

// Per-Level multiplier applied to a metered perk's defaultQuota. Seat/external
// perks ignore this. Level 5 (Founding Circle) is effectively uncapped.
export const LEVEL_QUOTA_MULTIPLIER: Record<MemberLevel, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 20,
};

export const PERKS: PerkDef[] = [
  // ----- Metered (highest leverage; proxied + capped per member) -----
  {
    key: "ai_concierge",
    name: "AI Concierge",
    category: "metered",
    surface: "universe",
    description:
      "Members-only AI assistant — club info, mentorship matching, merit guidance. Routed by task, capped per member per day.",
    defaultQuota: 50,
    unit: "queries",
  },
  {
    key: "ai_image",
    name: "AI Image Generation",
    category: "metered",
    surface: "universe",
    description: "Avatars, club banners, event art and Universe visuals.",
    defaultQuota: 20,
    unit: "images",
  },
  {
    key: "translation",
    name: "Translation",
    category: "metered",
    surface: "universe",
    description:
      "Real-time translation for a 40-country membership. Aggressively cached so repeats cost zero.",
    defaultQuota: 200_000,
    unit: "chars",
  },
  {
    key: "voice_transcription",
    name: "Voice & Transcription",
    category: "metered",
    surface: "universe",
    description:
      "Transcribe events and voice messages; optional AI voice synthesis.",
    defaultQuota: 120,
    unit: "minutes",
  },
  {
    key: "research",
    name: "Research",
    category: "metered",
    surface: "universe",
    description: "Members-only cited answer engine for deep questions.",
    defaultQuota: 20,
    unit: "queries",
  },
  {
    key: "stockfish_analysis",
    name: "Stockfish Analysis",
    category: "metered",
    surface: "universe",
    description:
      "Post-game chess analysis + puzzle ratings. Completion feeds chess merit badges (merit-linked).",
    defaultQuota: 30,
    unit: "queries",
  },

  // ----- Seat-based SaaS (provisioned / revoked in the Flight Deck) -----
  { key: "1password", name: "1Password", category: "seat", surface: "external", description: "Password manager + secure crypto recovery-phrase storage.", defaultQuota: 1, unit: "seats" },
  { key: "vanity_email", name: "Vanity Email", category: "seat", surface: "external", description: "name@zackerz.com — status signal and free marketing.", defaultQuota: 1, unit: "seats" },
  { key: "tailscale", name: "Tailscale", category: "seat", surface: "external", description: "Members-only mesh VPN — the private inner sanctum.", defaultQuota: 1, unit: "seats" },
  { key: "vpn", name: "VPN (ProtonVPN)", category: "seat", surface: "external", description: "Per-member VPN. Privacy as a stated value.", defaultQuota: 1, unit: "seats" },
  { key: "proton_suite", name: "Proton Mail / Drive", category: "seat", surface: "external", description: "Encrypted email and storage — data sovereignty.", defaultQuota: 1, unit: "seats" },
  { key: "workspace_docs", name: "Workspace & Docs", category: "seat", surface: "external", description: "Google Workspace / Proton — email, calendar, docs.", defaultQuota: 1, unit: "seats" },
  { key: "notion", name: "Notion", category: "seat", surface: "external", description: "Club knowledge base, chapter notes, book club.", defaultQuota: 1, unit: "seats" },
  { key: "identity_protection", name: "Identity-Theft Protection", category: "seat", surface: "external", description: "Aura / LifeLock / Norton monitoring + restoration.", defaultQuota: 1, unit: "seats" },
  { key: "crypto_tax", name: "Crypto Tax Software", category: "seat", surface: "external", description: "CoinTracker / Koinly licenses for crypto holders.", defaultQuota: 1, unit: "seats" },
  { key: "multi_currency", name: "Multi-Currency (Wise / Revolut)", category: "seat", surface: "external", description: "Cheaper FX and transfers across 40 countries.", defaultQuota: 1, unit: "seats" },
  { key: "priority_pass", name: "Priority Pass", category: "seat", surface: "external", description: "Airport lounge access worldwide.", defaultQuota: 1, unit: "seats" },
  { key: "travel_insurance", name: "Travel Insurance", category: "seat", surface: "external", description: "SafetyWing / Allianz group policy for members traveling to events.", defaultQuota: 1, unit: "seats" },
  { key: "brilliant", name: "Brilliant.org", category: "seat", surface: "external", description: "Interactive logic / math / CS. Tied to Levels; completion feeds merits.", defaultQuota: 1, unit: "seats" },
  { key: "coursera", name: "Coursera Plus", category: "seat", surface: "external", description: "University courses + professional certs. Tiered by Level.", defaultQuota: 1, unit: "seats" },
  { key: "board_game_arena", name: "Board Game Arena", category: "seat", surface: "external", description: "Sanctioned backgammon / bridge / go ladders feeding the merit system.", defaultQuota: 1, unit: "seats" },
  { key: "scheduling", name: "Cal.com / Calendly", category: "seat", surface: "external", description: "Mentorship and 1:1 booking.", defaultQuota: 1, unit: "seats" },
  { key: "livekit", name: "LiveKit", category: "seat", surface: "external", description: "Managed WebRTC — chapter / event / mentorship calls.", defaultQuota: 1, unit: "seats" },
  { key: "streamyard", name: "StreamYard", category: "seat", surface: "external", description: "Chapters broadcast events to wider audiences.", defaultQuota: 1, unit: "seats" },
  { key: "canva_figma", name: "Canva Pro / Figma", category: "seat", surface: "external", description: "Chapter posters and club art.", defaultQuota: 1, unit: "seats" },
  { key: "audible", name: "Audible", category: "seat", surface: "external", description: "Audiobook credits for the book club.", defaultQuota: 1, unit: "seats" },
  { key: "spotify", name: "Spotify", category: "seat", surface: "external", description: "Music + audiobooks, the all-in-one option.", defaultQuota: 1, unit: "seats" },
  { key: "ebooks", name: "Ebooks", category: "seat", surface: "external", description: "Kindle Unlimited / Scribd / Everand.", defaultQuota: 1, unit: "seats" },
  { key: "pressreader", name: "Pressreader", category: "seat", surface: "external", description: "7,000+ newspapers and magazines — huge for a 40-country membership.", defaultQuota: 1, unit: "seats" },
  { key: "medium", name: "Medium", category: "seat", surface: "external", description: "Reading + members publish order essays.", defaultQuota: 1, unit: "seats" },
  { key: "substack", name: "Substack", category: "seat", surface: "external", description: "Chapter leaders run local newsletters.", defaultQuota: 1, unit: "seats" },
  { key: "calm_headspace", name: "Calm / Headspace", category: "seat", surface: "external", description: "Mental wellness — fits the values ethos.", defaultQuota: 1, unit: "seats" },
  { key: "strava", name: "Strava", category: "seat", surface: "external", description: "For runners / cyclists; leaderboards could feed the merit system.", defaultQuota: 1, unit: "seats" },
  { key: "dev_tools", name: "GitHub Copilot / Cursor", category: "seat", surface: "external", description: "Dev seats for the builder share of the membership.", defaultQuota: 1, unit: "seats" },

  // ----- External / credential -----
  {
    key: "verifiable_credentials",
    name: "Verifiable Credentials",
    category: "credential",
    surface: "universe",
    description:
      "Merit badges and Levels issued as portable W3C Verifiable Credentials / Open Badges 3.0, shareable to LinkedIn.",
    defaultQuota: null,
    unit: null,
  },
  {
    key: "hardware_wallet",
    name: "Hardware Wallet",
    category: "external",
    surface: "external",
    description: "Ledger / Trezor member pricing — secure crypto storage.",
    defaultQuota: null,
    unit: null,
  },
  {
    key: "crypto_onramp",
    name: "Crypto On-ramp",
    category: "external",
    surface: "external",
    description: "Transak / MoonPay with member fee waivers.",
    defaultQuota: null,
    unit: null,
  },
];

export const PERK_CATEGORIES: PerkCategory[] = ["metered", "seat", "external", "credential"];

export const CATEGORY_LABEL: Record<PerkCategory, string> = {
  metered: "Metered APIs",
  seat: "Seat licenses",
  external: "External / partner",
  credential: "Verifiable credentials",
};

export function perkByKey(key: string): PerkDef | undefined {
  return PERKS.find((p) => p.key === key);
}

export function perksByCategory(category: PerkCategory): PerkDef[] {
  return PERKS.filter((p) => p.category === category);
}

// Effective per-period quota for a metered perk at a given Level. Returns null
// for perks that are not metered.
export function quotaForLevel(perk: PerkDef, level: MemberLevel): number | null {
  if (perk.category !== "metered" || perk.defaultQuota == null) return null;
  return perk.defaultQuota * LEVEL_QUOTA_MULTIPLIER[level];
}
