// ZACKERZ Interface Levels
// ------------------------
// A single source of truth for progressive member-interface gating. Each user
// resolves to exactly one `InterfaceLevel`; nav items and routes declare the
// minimum level required to see/enter them. Higher levels inherit everything
// below them (the ladder is strictly ordered).
//
// See `zackerz-interface-levels-spec.md` for the product ladder. The derivation
// reads fields that the backend may populate on the user row (see
// shared/schema.ts — the gating columns are additive/nullable). Until those
// columns exist in the database, `sanitize()` simply omits them, every gating
// field is `undefined`, and we fall back to BASELINE_LEVEL so existing members
// keep their current full access (no regression). The moment the migration
// adds the columns, `deriveInterfaceLevel` switches to the strict ladder.
//
// For local testing without touching the database, use the override path
// (localStorage key `zk:interface-level`, read by useInterfaceLevel).

export type InterfaceLevel =
  | "pre"
  | "onboarded"
  | "participation"
  | "flight"
  | "universe"
  | "admin";

// Ordered low → high. Index === rank; higher rank inherits lower access.
export const INTERFACE_LEVELS: InterfaceLevel[] = [
  "pre",
  "onboarded",
  "participation",
  "flight",
  "universe",
  "admin",
];

export const LEVEL_META: Record<
  InterfaceLevel,
  { name: string; short: string }
> = {
  pre: { name: "Pre-interface", short: "Onboarding" },
  onboarded: { name: "Member Onboarded", short: "Network + Chapters" },
  participation: { name: "Participation", short: "Full Chapters + Clubs" },
  flight: { name: "Flight Mode", short: "Flight Deck" },
  universe: { name: "ZACKERZ Universe", short: "Universe + Directory" },
  admin: { name: "ZACKERZ Admin", short: "Full access" },
};

// Brand tokens for lock / upgrade UI.
export const BRAND = { gold: "#d4a84b", blue: "#4aa3ff" } as const;

// When the backend has no gating data yet, authenticated members keep the
// access they have today (Universe + directory). Admins are always resolved by
// role, never by this baseline. Once real onboarding/flight/subscription data
// exists this constant is bypassed for those users.
export const BASELINE_LEVEL: InterfaceLevel = "universe";

export function levelRank(level: InterfaceLevel): number {
  return INTERFACE_LEVELS.indexOf(level);
}

export function isLevelAtLeast(
  level: InterfaceLevel,
  min: InterfaceLevel,
): boolean {
  return levelRank(level) >= levelRank(min);
}

export function isInterfaceLevel(v: unknown): v is InterfaceLevel {
  return typeof v === "string" && (INTERFACE_LEVELS as string[]).includes(v);
}

export function nextLevel(level: InterfaceLevel): InterfaceLevel | null {
  const i = levelRank(level);
  return i >= 0 && i < INTERFACE_LEVELS.length - 1
    ? INTERFACE_LEVELS[i + 1]
    : null;
}

// ---------------------------------------------------------------------------
// Derivation inputs
// ---------------------------------------------------------------------------
// The shape we read from the user object. Everything except `role` is optional
// because the columns are additive — see the note at the top of this file.
// TODO(backend): populate these on the users row (or compute server-side):
//   - onboardingCompletedAt: ISO string set when onboarding finishes.
//   - participationUnlocked:  boolean — participation phase opened.
//   - flightUnlocked:         boolean — Flight Mode entitlement.
//   - subscriptionMonths:     number — active subscription duration in months
//                             (Universe requires >= UNIVERSE_MIN_MONTHS). This
//                             can be computed from the `memberships` table
//                             (expiresAt - startedAt) at read time.
//   - universeAccess:         boolean — explicit paid Universe tier override.
//   - interfaceLevelOverride: InterfaceLevel — admin-set hard override.
export interface LevelInputs {
  role?: string | null;
  onboardingCompletedAt?: string | null;
  onboardingCompleted?: boolean | null;
  participationUnlocked?: boolean | null;
  flightUnlocked?: boolean | null;
  subscriptionMonths?: number | null;
  universeAccess?: boolean | null;
  interfaceLevelOverride?: string | null;
}

// Minimum active-subscription duration (months) for Universe access.
export const UNIVERSE_MIN_MONTHS = 4;

const GATING_KEYS: (keyof LevelInputs)[] = [
  "onboardingCompletedAt",
  "onboardingCompleted",
  "participationUnlocked",
  "flightUnlocked",
  "subscriptionMonths",
  "universeAccess",
  "interfaceLevelOverride",
];

// The backend is "managing" gating once any gating field is present on the row
// (even if null). A column that does not exist is omitted by `sanitize()` and
// therefore reads as `undefined` here.
function gatingActive(u: LevelInputs): boolean {
  return GATING_KEYS.some((k) => u[k] !== undefined && u[k] !== null);
}

function hasUniverseAccess(u: LevelInputs): boolean {
  if (u.universeAccess === true) return true;
  if (typeof u.subscriptionMonths === "number") {
    return u.subscriptionMonths >= UNIVERSE_MIN_MONTHS;
  }
  return false;
}

function onboardingComplete(u: LevelInputs): boolean {
  return u.onboardingCompleted === true || !!u.onboardingCompletedAt;
}

export interface DeriveOptions {
  /** Test/override level (e.g. from localStorage `zk:interface-level`). */
  override?: string | null;
}

/**
 * Resolve a user to a single interface level. Pass `null` for a signed-out
 * viewer (→ "pre"). The optional `override` short-circuits everything and is
 * the supported testing path while backend gating fields are not yet wired.
 */
export function deriveInterfaceLevel(
  user: LevelInputs | null | undefined,
  opts: DeriveOptions = {},
): InterfaceLevel {
  if (isInterfaceLevel(opts.override)) return opts.override;
  if (!user) return "pre";

  // Admin is role-driven and always wins.
  if (user.role === "admin") return "admin";

  // Admin-set hard override stored on the row.
  if (isInterfaceLevel(user.interfaceLevelOverride)) {
    return user.interfaceLevelOverride;
  }

  // No backend gating data yet → preserve legacy full member access.
  if (!gatingActive(user)) return BASELINE_LEVEL;

  // Strict ladder (highest match wins).
  if (hasUniverseAccess(user)) return "universe";
  if (user.flightUnlocked === true) return "flight";
  if (user.participationUnlocked === true) return "participation";
  if (onboardingComplete(user)) return "onboarded";
  return "pre";
}

// ---------------------------------------------------------------------------
// Route + nav access
// ---------------------------------------------------------------------------
// Member-only routes → minimum level required. Routes NOT listed here are
// treated as public (e.g. /, /order, /membership, /chapters, /events, /apply,
// /login) and are never gated by level. `/chapters` and `/events` intentionally
// stay public because they also appear in the public marketing nav.
export const ROUTE_MIN_LEVEL: Record<string, InterfaceLevel> = {
  "/network": "onboarded",
  "/feed": "participation",
  "/chat": "participation",
  "/messages": "participation",
  "/clubs": "participation",
  "/dashboard": "flight",
  "/members": "universe",
  "/universe": "universe",
  "/admin": "admin",
  "/admin/perks": "admin",
};

// Match a concrete location (which may include params like /members/12 or
// /messages/7) to a gated base route, returning its minimum level or null.
export function routeMinLevel(path: string): InterfaceLevel | null {
  const clean = path.split("?")[0];
  if (ROUTE_MIN_LEVEL[clean]) return ROUTE_MIN_LEVEL[clean];
  // Longest-prefix match for parameterized member routes.
  let best: InterfaceLevel | null = null;
  let bestLen = 0;
  for (const [base, lvl] of Object.entries(ROUTE_MIN_LEVEL)) {
    if ((clean === base || clean.startsWith(base + "/")) && base.length > bestLen) {
      best = lvl;
      bestLen = base.length;
    }
  }
  return best;
}

export function canAccessRoute(level: InterfaceLevel, path: string): boolean {
  const min = routeMinLevel(path);
  return min === null || isLevelAtLeast(level, min);
}

// Named member features → minimum level. Used by the navbar and any inline
// "locked" UI. Keep in sync with ROUTE_MIN_LEVEL where a feature maps to a route.
export type MemberFeature =
  | "network"
  | "chapters"
  | "clubs"
  | "events"
  | "chat"
  | "flightDeck"
  | "universe"
  | "directory"
  | "admin";

export const FEATURE_MIN_LEVEL: Record<MemberFeature, InterfaceLevel> = {
  network: "onboarded",
  chapters: "onboarded",
  events: "onboarded",
  clubs: "participation",
  chat: "participation",
  flightDeck: "flight",
  universe: "universe",
  directory: "universe",
  admin: "admin",
};

export function canAccessFeature(
  level: InterfaceLevel,
  feature: MemberFeature,
): boolean {
  return isLevelAtLeast(level, FEATURE_MIN_LEVEL[feature]);
}

// Highest "home" a level is allowed to land on — used as the redirect target
// when a deep link is forbidden. Signed-in-but-pre users go to onboarding
// (which currently lives on the dashboard/home shell; adjust if a dedicated
// onboarding route is added).
export const LEVEL_HOME: Record<InterfaceLevel, string> = {
  pre: "/",
  onboarded: "/network",
  participation: "/network",
  flight: "/dashboard",
  universe: "/universe",
  admin: "/universe",
};

export function homeForLevel(level: InterfaceLevel): string {
  return LEVEL_HOME[level] ?? "/";
}
