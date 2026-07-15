// ZACKERZ Perks — server service layer (V1 scaffold, no real vendor calls).
// ------------------------------------------------------------------------
// Two responsibilities:
//
//   1. Metered-perk proxy stubs (askConcierge, translateText, generateImage,
//      transcribe, research). In V2 these become the backend proxy documented
//      below; in V1 they throw PerkNotImplementedError so nothing silently
//      pretends to work. Never call a vendor API from the client — keys,
//      quotas and caching all live behind these functions.
//
//   2. Mock admin summaries for the Flight Deck Perks page (usage & costs,
//      provisioning, credentials). These are DETERMINISTIC placeholders derived
//      from shared/perks.ts + the member list, clearly flagged `mock: true`.
//      TODO(V2): replace the mock builders with real Supabase reads against
//      perk_usage / perk_costs / member_perk_access / member_credentials
//      (migrations/0006_perks.sql).
//
// -------------------------------------------------------------------------
// Proxy architecture (V2) — see zackerz-perks-superprompt.md §6.
// All metered perks are consumed through per-feature backend routes:
//
//     POST /api/perks/ai         -> askConcierge
//     POST /api/perks/translate  -> translateText
//     POST /api/perks/image      -> generateImage
//     POST /api/perks/voice      -> transcribe
//     POST /api/perks/research   -> research
//
// Each route (V2) will: authenticate the member, resolve their Level, look up
// perk_usage for the current period, reject with 429 when used >= limit,
// otherwise call the vendor, then increment perk_usage + append a perk_costs
// row. Translation/AI responses are cached so repeat requests cost zero.
// -------------------------------------------------------------------------

import {
  PERKS,
  perksByCategory,
  quotaForLevel,
  MEMBER_LEVELS,
  type PerkDef,
  type PerkCategory,
  type MemberLevel,
} from "../shared/perks";

// ---------- Service-layer proxy stubs (V2 wiring TODO) ----------

export class PerkNotImplementedError extends Error {
  readonly status = 501;
  readonly perkKey: string;
  constructor(perkKey: string) {
    super(`Perk "${perkKey}" is not implemented in V1 (no vendor proxy yet).`);
    this.name = "PerkNotImplementedError";
    this.perkKey = perkKey;
  }
}

export interface ConciergeRequest { memberId: number; prompt: string }
export interface TranslateRequest { memberId: number; text: string; targetLang: string }
export interface ImageRequest { memberId: number; prompt: string }
export interface VoiceRequest { memberId: number; audioUrl: string }
export interface ResearchRequest { memberId: number; query: string }

// TODO(V2): proxy to Gemini 2.5 Flash (route stronger models by task); enforce
// perk_usage cap for "ai_concierge" before the call; cache canonical answers.
export async function askConcierge(_req: ConciergeRequest): Promise<never> {
  throw new PerkNotImplementedError("ai_concierge");
}

// TODO(V2): proxy to Azure Translator; cache by (hash(text), targetLang) so
// repeat translations are free; enforce the "translation" char quota.
export async function translateText(_req: TranslateRequest): Promise<never> {
  throw new PerkNotImplementedError("translation");
}

// TODO(V2): proxy to FLUX / GPT Image; enforce the "ai_image" per-day cap;
// store assets in Supabase Storage / Vercel Blob.
export async function generateImage(_req: ImageRequest): Promise<never> {
  throw new PerkNotImplementedError("ai_image");
}

// TODO(V2): proxy to Whisper / AssemblyAI; enforce the "voice_transcription"
// minutes quota; write transcripts back to Supabase.
export async function transcribe(_req: VoiceRequest): Promise<never> {
  throw new PerkNotImplementedError("voice_transcription");
}

// TODO(V2): proxy to Perplexity Sonar; enforce the "research" per-day cap.
export async function research(_req: ResearchRequest): Promise<never> {
  throw new PerkNotImplementedError("research");
}

// ---------- Admin summary response shapes ----------

export interface PerkMeter {
  key: string;
  name: string;
  unit: string | null;
  used: number;
  limit: number;
  estCostCents: number;
  activeMembers: number;
}

export interface QuotaByLevelRow {
  key: string;
  name: string;
  unit: string | null;
  quotas: { level: MemberLevel; quota: number | null }[];
}

export interface UsageCostsResponse {
  mock: true;
  meters: PerkMeter[];
  totalEstCostCents: number;
  quotaByLevel: QuotaByLevelRow[];
}

export interface ProvisioningRow {
  key: string;
  name: string;
  category: PerkCategory;
  active: number;
  pending: number;
  revoked: number;
  total: number;
}

export interface ProvisioningResponse {
  mock: true;
  members: number;
  rows: ProvisioningRow[];
}

export interface CredentialRow {
  id: string;
  memberId: number;
  memberName: string;
  credentialType: string;
  credentialUrl: string | null;
  credentialId: string | null;
  status: "issued" | "revoked" | "pending";
  issuedAt: string;
}

export interface CredentialsResponse {
  mock: true;
  credentials: CredentialRow[];
}

export interface MemberRef {
  id: number;
  name: string;
}

// ---------- Deterministic mock helpers ----------
// A tiny stable hash so mock numbers don't jump between requests.
function hash(...parts: (string | number)[]): number {
  let h = 2166136261;
  const s = parts.join(":");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function pct(seed: number, min: number, max: number): number {
  return min + (seed % 1000) / 1000 * (max - min);
}

// Rough per-unit cost estimate in cents, for the mock cost column only.
const UNIT_COST_CENTS: Record<string, number> = {
  queries: 2,
  images: 3,
  chars: 0.001,
  minutes: 1,
  tokens: 0.00008,
  seats: 0,
};

// ---------- Mock builders (TODO(V2): replace with Supabase reads) ----------

export function buildUsageCosts(members: MemberRef[]): UsageCostsResponse {
  const metered = perksByCategory("metered");
  const memberCount = Math.max(members.length, 1);
  let totalEstCostCents = 0;

  const meters: PerkMeter[] = metered.map((perk) => {
    const seed = hash(perk.key);
    const limit = (perk.defaultQuota ?? 0) * memberCount;
    // Members use somewhere between 15% and 70% of the pooled allowance.
    const used = Math.round(limit * pct(seed, 0.15, 0.7));
    const unitCost = perk.unit ? UNIT_COST_CENTS[perk.unit] ?? 0 : 0;
    const estCostCents = Math.round(used * unitCost);
    totalEstCostCents += estCostCents;
    const activeMembers = Math.round(memberCount * pct(seed >> 3, 0.4, 0.95));
    return {
      key: perk.key,
      name: perk.name,
      unit: perk.unit,
      used,
      limit,
      estCostCents,
      activeMembers,
    };
  });

  const quotaByLevel: QuotaByLevelRow[] = metered.map((perk) => ({
    key: perk.key,
    name: perk.name,
    unit: perk.unit,
    quotas: MEMBER_LEVELS.map((level) => ({ level, quota: quotaForLevel(perk, level) })),
  }));

  return { mock: true, meters, totalEstCostCents, quotaByLevel };
}

export function buildProvisioning(members: MemberRef[]): ProvisioningResponse {
  const seatPerks: PerkDef[] = [
    ...perksByCategory("seat"),
    ...perksByCategory("external"),
  ];
  const memberCount = Math.max(members.length, 1);

  const rows: ProvisioningRow[] = seatPerks.map((perk) => {
    const seed = hash("prov", perk.key);
    const active = Math.round(memberCount * pct(seed, 0.05, 0.6));
    const pending = Math.round(memberCount * pct(seed >> 4, 0.0, 0.15));
    const revoked = Math.round(memberCount * pct(seed >> 8, 0.0, 0.1));
    return {
      key: perk.key,
      name: perk.name,
      category: perk.category,
      active,
      pending,
      revoked,
      total: active + pending + revoked,
    };
  });

  return { mock: true, members: members.length, rows };
}

export function buildCredentials(members: MemberRef[]): CredentialsResponse {
  // Mock a handful of issued credentials across the first members, mirroring
  // the §5.2 flow (merit / Level → verifiable credential).
  const types = ["Level 3 — Ascendant", "Level 5 — Founding Circle", "Chess Master Merit", "Coursera Certificate Earned"];
  const statuses: CredentialRow["status"][] = ["issued", "issued", "pending", "revoked"];
  const sample = members.slice(0, 8);
  const credentials: CredentialRow[] = sample.map((m, i) => {
    const seed = hash("cred", m.id, i);
    const type = types[seed % types.length];
    const status = statuses[(seed >> 3) % statuses.length];
    const credId = `zk-${(seed % 1_000_000).toString(36)}`;
    const issuedDaysAgo = seed % 120;
    const issuedAt = new Date(Date.now() - issuedDaysAgo * 86_400_000).toISOString();
    return {
      id: `mock-${m.id}-${i}`,
      memberId: m.id,
      memberName: m.name,
      credentialType: type,
      credentialUrl: status === "issued" ? `https://verify.zackerz.com/c/${credId}` : null,
      credentialId: status === "issued" ? credId : null,
      status,
      issuedAt,
    };
  });
  return { mock: true, credentials };
}

// ---------- Admin mutation stubs (V2 wiring TODO) ----------

// TODO(V2): upsert perk_usage.limit for the member/perk/period (or store the
// per-Level quota config in a settings table). No real write in V1.
export async function setQuota(
  _perkKey: string,
  _level: MemberLevel,
  _limit: number,
): Promise<never> {
  throw new PerkNotImplementedError("quota-config");
}

// TODO(V2): upsert member_perk_access.status + timestamps, then call the
// vendor's provisioning/offboarding API. No real write in V1.
export async function setProvisioningStatus(
  _memberId: number,
  perkKey: string,
  _status: "active" | "revoked" | "pending",
): Promise<never> {
  throw new PerkNotImplementedError(perkKey);
}

export const PERK_COUNT = PERKS.length;
