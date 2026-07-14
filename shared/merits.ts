// ZACKERZ Merit System v1
// -----------------------
// A merit is an award recorded as an append-only row in the `merit_awards`
// ledger (see migrations/0002_merits.sql). Points, route splits and ranks are
// all COMPUTED from that ledger — there is no points column on users.
//
// Earning is fully automatic: tracked app actions (check-ins, RSVPs, posts,
// comments, profile completion, event hosting) fire `ensureMerit`, which is
// idempotent via a unique `dedupe_key`. Admins may also grant manual merits.
//
// Two routes:
//   - "virtual": online actions inside ZACKERZ
//   - "real":    in-person actions (chapter gate check-ins, hosting events)
//
// Ranks I–V are derived from the total points.

export type MeritRoute = "virtual" | "real";

export interface MeritDef {
  key: string;
  title: string;
  description: string;
  route: MeritRoute;
  points: number;
  sourceType: string; // 'profile' | 'post' | 'comment' | 'rsvp' | 'checkin' | 'event_host' | ...
  // dedupe_key template; "{userId}" and "{sourceId}" are substituted at award
  // time. null => caller supplies a unique key (used for admin manual awards,
  // and for anything repeatable — bonds, donations, recruits — where a
  // member can earn the same merit key more than once).
  dedupe: string | null;
  // Groups this merit in the LEVELZ ledger UI. Purely a display grouping —
  // has no effect on award logic.
  category: "Identity" | "Kinship" | "Service" | "Financial" | "Engagement" | "Presence";
  // Documents that this merit can be granted to the same member more than
  // once (e.g. a new bond each time, a new donation each time). The ledger
  // itself already supports this via distinct dedupe_key/source_id rows —
  // this flag is informational, for the admin form and the LEVELZ UI.
  repeatable?: boolean;
}

export const MERITS: MeritDef[] = [
  // ----- Virtual route (existing, automated) -----
  {
    key: "profile_complete",
    title: "Identity Set",
    description: "Completed your profile — city, country, field and bio.",
    route: "virtual", points: 10, sourceType: "profile",
    dedupe: "profile_complete:{userId}", category: "Identity",
  },
  {
    key: "first_post",
    title: "First Word",
    description: "Published your first post.",
    route: "virtual", points: 5, sourceType: "post",
    dedupe: "first_post:{userId}", category: "Engagement",
  },
  {
    key: "first_comment",
    title: "First Reply",
    description: "Left your first comment.",
    route: "virtual", points: 3, sourceType: "comment",
    dedupe: "first_comment:{userId}", category: "Engagement",
  },
  {
    key: "first_rsvp",
    title: "First Commit",
    description: "RSVP'd to your first event.",
    route: "virtual", points: 5, sourceType: "rsvp",
    dedupe: "first_rsvp:{userId}", category: "Engagement",
  },
  {
    key: "posts_5",
    title: "Voice",
    description: "Published 5 posts.",
    route: "virtual", points: 10, sourceType: "post",
    dedupe: "posts_5:{userId}", category: "Engagement",
  },
  {
    key: "posts_25",
    title: "Chronicler",
    description: "Published 25 posts.",
    route: "virtual", points: 25, sourceType: "post",
    dedupe: "posts_25:{userId}", category: "Engagement",
  },
  // ----- Real route (existing, automated) -----
  {
    key: "first_checkin",
    title: "First Boots",
    description: "Checked in at a chapter gate for the first time.",
    route: "real", points: 10, sourceType: "checkin",
    dedupe: "first_checkin:{userId}", category: "Presence",
  },
  {
    key: "checkin_5",
    title: "Regular",
    description: "Checked in 5 times.",
    route: "real", points: 15, sourceType: "checkin",
    dedupe: "checkin_5:{userId}", category: "Presence",
  },
  {
    key: "checkin_25",
    title: "Anchor",
    description: "Checked in 25 times.",
    route: "real", points: 40, sourceType: "checkin",
    dedupe: "checkin_25:{userId}", category: "Presence",
  },
  {
    key: "event_hosted",
    title: "Convener",
    description: "Put up an event as a King or Gatekeeper.",
    route: "real", points: 20, sourceType: "event_host",
    dedupe: "event_hosted:{userId}", category: "Service",
  },

  // ----- New: Identity (admin-verified onboarding steps) -----
  {
    key: "join_chapter",
    title: "Chapter Member",
    description: "Became a member of a chapter.",
    route: "virtual", points: 50, sourceType: "chapter_join",
    dedupe: "join_chapter:{userId}", category: "Identity",
  },
  {
    key: "values_quiz",
    title: "Values Aligned",
    description: "Went through the values quiz.",
    route: "virtual", points: 20, sourceType: "quiz",
    dedupe: "values_quiz:{userId}", category: "Identity",
  },
  {
    key: "id_verified",
    title: "Verified",
    description: "ID verified.",
    route: "virtual", points: 60, sourceType: "verification",
    dedupe: "id_verified:{userId}", category: "Identity",
  },
  {
    key: "full_name",
    title: "Named",
    description: "Gave the Motherhood his full name.",
    route: "virtual", points: 20, sourceType: "verification",
    dedupe: "full_name:{userId}", category: "Identity",
  },
  {
    key: "signed_nda",
    title: "Bound",
    description: "Signed the NDA.",
    route: "virtual", points: 40, sourceType: "legal",
    dedupe: "signed_nda:{userId}", category: "Identity",
  },
  {
    key: "gave_location",
    title: "Located",
    description: "Gave the Motherhood his location.",
    route: "virtual", points: 20, sourceType: "verification",
    dedupe: "gave_location:{userId}", category: "Identity",
  },

  // ----- New: Kinship -----
  {
    key: "find_big_sibling",
    title: "Found a Big Brother/Sister",
    description: "Found a big brother or big sister.",
    route: "real", points: 40, sourceType: "kinship",
    dedupe: "find_big_sibling:{userId}", category: "Kinship",
  },
  {
    key: "meet_big_sibling",
    title: "Met the Big Brother/Sister",
    description: "Met a big brother or big sister in person.",
    route: "real", points: 30, sourceType: "kinship",
    dedupe: "meet_big_sibling:{userId}", category: "Kinship",
  },
  {
    key: "find_mentor",
    title: "Found a Mentor",
    description: "Found a mentor/coach.",
    route: "virtual", points: 40, sourceType: "mentorship",
    dedupe: "find_mentor:{userId}", category: "Kinship",
  },
  {
    key: "book_mentor",
    title: "Booked a Mentor",
    description: "Booked a session with a mentor/coach.",
    route: "virtual", points: 25, sourceType: "mentorship",
    dedupe: null, category: "Kinship", repeatable: true,
  },
  {
    key: "bond_formed",
    title: "Formed a Bond",
    description: "Formed a bond — a connection to another member.",
    route: "real", points: 15, sourceType: "bond",
    dedupe: null, category: "Kinship", repeatable: true,
  },

  // ----- New: Service -----
  {
    key: "motherhood_deed",
    title: "Served the Motherhood",
    description: "Did something for the Motherhood.",
    route: "real", points: 35, sourceType: "service",
    dedupe: null, category: "Service", repeatable: true,
  },
  {
    key: "recruited_member",
    title: "Recruiter",
    description: "Recruited a member.",
    route: "real", points: 100, sourceType: "referral",
    dedupe: null, category: "Service", repeatable: true,
  },
  {
    key: "cooperate_project",
    title: "Collaborator",
    description: "Cooperating with a member on a project.",
    route: "real", points: 50, sourceType: "project",
    dedupe: null, category: "Service", repeatable: true,
  },

  // ----- New: Financial -----
  {
    key: "donation",
    title: "Gave a Donation",
    description: "Made a donation.",
    route: "virtual", points: 40, sourceType: "donation",
    dedupe: null, category: "Financial", repeatable: true,
  },
  {
    key: "big_donation",
    title: "Major Donor",
    description: "Financial donation to the Motherhood.",
    route: "virtual", points: 150, sourceType: "donation",
    dedupe: null, category: "Financial", repeatable: true,
  },
  {
    key: "investment",
    title: "Committed Capital",
    description: "Committed investment.",
    route: "virtual", points: 200, sourceType: "investment",
    dedupe: null, category: "Financial", repeatable: true,
  },
  {
    key: "paying_member",
    title: "Dues Current",
    description: "Paying member — dues current.",
    route: "virtual", points: 25, sourceType: "dues",
    dedupe: null, category: "Financial", repeatable: true,
  },
];

export interface MeritRank {
  tier: number; // 1..9
  name: string;
  min: number; // points required
  note: string;
}

// The LEVELZ chain — one unified rank ladder for the whole order. Replaces
// the earlier 5-tier Initiate/Builder/Steward/Veteran/Legend system.
// NOTE: this is entirely separate from `membership.tier` (prospect / mindset
// / executive / og) in shared/schema.ts, which is the PAID plan a member
// bought at checkout, not an earned rank. Don't conflate the two in UI.
export const MERIT_RANKS: MeritRank[] = [
  { tier: 1, name: "Initiate", min: 0, note: "The vow is taken. First gathering attended." },
  { tier: 2, name: "Aspirant", min: 100, note: "A mentor assigned. First expedition logged." },
  { tier: 3, name: "Pathfinder", min: 300, note: "A solo expedition completed. Chapter dues paid in full." },
  { tier: 4, name: "Vanguard", min: 600, note: "An expedition led, or an aspirant mentored to Pathfinder." },
  { tier: 5, name: "Sentinel", min: 1000, note: "Chapter standards upheld. A dispute of honor resolved." },
  { tier: 6, name: "Warden", min: 1500, note: "Stewardship of a regional chapter." },
  { tier: 7, name: "Luminary", min: 2200, note: "A mentorship legacy spanning multiple chapters." },
  { tier: 8, name: "Elder", min: 3000, note: "Decades of service. Keeper of the order's rites." },
  { tier: 9, name: "Sovereign", min: 5000, note: "A founding voice on the global council." },
];

export function rankForPoints(points: number): MeritRank {
  let r = MERIT_RANKS[0];
  for (const rank of MERIT_RANKS) if (points >= rank.min) r = rank;
  return r;
}

export function nextRank(points: number): MeritRank | null {
  for (const rank of MERIT_RANKS) if (points < rank.min) return rank;
  return null;
}

export function meritByKey(key: string): MeritDef | undefined {
  return MERITS.find((m) => m.key === key);
}

// Standing badges — granted titles, not merit sources, sitting alongside a
// member's rank (e.g. "Chapter King", "Ring Holder"). Definitions only.
// NOT YET WIRED TO THE DATABASE: there's no column/table for a member's held
// badges yet. Awarding these for real needs a `member_badges` table (or a
// badges array/jsonb column on users) plus an admin UI to grant/revoke them,
// mirroring how merit_awards works. Until that lands, treat this as the
// reference list for the badge icon set in the UI.
export interface BadgeDef {
  id: string;
  label: string;
  icon?: "crown" | "network";
}

export const BADGES: BadgeDef[] = [
  { id: "chapter_king", label: "Chapter King", icon: "crown" },
  { id: "traplord", label: "Traplord", icon: "network" },
  { id: "emergency_member", label: "Emergency Member" },
  { id: "ring_holder", label: "Ring Holder" },
  { id: "solid_member", label: "Solid Member" },
  { id: "authority", label: "Authority" },
  { id: "zackers_admin", label: "Zackers Admin" },
  { id: "zackers_backend_admin", label: "Zackers Backend Admin" },
  { id: "zackerwatch", label: "Zackerwatch" },
  { id: "fitness_1", label: "Fitness I" },
  { id: "fitness_2", label: "Fitness II" },
  { id: "fitness_3", label: "Fitness III — Strong" },
];

// A merit award row (camelCase, for the client). Mirrors the Supabase row.
export interface MeritAward {
  id: number;
  userId: number;
  meritKey: string;
  route: MeritRoute;
  points: number;
  sourceType: string;
  sourceId: string | null;
  awardedByUserId: number | null;
  note: string | null;
  createdAt: string;
}

export interface MeritSummary {
  total: number;
  virtual: number;
  real: number;
  rank: MeritRank;
  nextRank: MeritRank | null;
  awards: MeritAward[];
}
