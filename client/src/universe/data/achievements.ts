/**
 * Achievement Star Engine — data.
 *
 * Each locked star represents a real achievement inside ZACKERZ. The Universe
 * remembers everything: unlock state persists in localStorage and (when a
 * server-side merit ledger exists) can be promoted to an API call.
 *
 * Positions are expressed as directions on the achievement shell (unit vectors
 * that get scaled by ACHIEVEMENT_SHELL.radius at runtime). Hand-placed so the
 * constellation feels intentional, not random.
 */
import { ACHIEVEMENT_SHELL } from "../config";

export interface Achievement {
  id: string;
  title: string;
  /** What the member must accomplish to unlock this star. */
  objective: string;
  /** Reward chip shown on unlock (optional). */
  reward?: string;
  /** Direction on the achievement shell (normalized at runtime). */
  position: [number, number, number];
  /** Slight per-star size variation. */
  scale?: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "invite-3",
    title: "The Patron",
    objective: "Invite 3 members into the Order.",
    reward: "+150 XP",
    position: [-0.82, 0.34, 0.46],
    scale: 1.0,
  },
  {
    id: "complete-profile",
    title: "The Identity",
    objective: "Complete your member profile.",
    reward: "+100 XP",
    position: [0.7, 0.6, 0.38],
    scale: 0.92,
  },
  {
    id: "first-event",
    title: "The First Rite",
    objective: "Attend your first event.",
    reward: "+120 XP",
    position: [0.18, -0.78, 0.6],
    scale: 1.05,
  },
  {
    id: "become-premium",
    title: "The Inner Circle",
    objective: "Become a Premium member.",
    reward: "Premium Star",
    position: [-0.55, -0.5, 0.67],
    scale: 1.12,
  },
  {
    id: "reputation-5",
    title: "The Esteemed",
    objective: "Reach Reputation Level 5.",
    reward: "+200 XP",
    position: [0.9, -0.2, 0.39],
    scale: 0.96,
  },
  {
    id: "help-member",
    title: "The Brother",
    objective: "Help another member.",
    reward: "+90 XP",
    position: [-0.4, 0.74, 0.54],
    scale: 0.9,
  },
  {
    id: "first-recommendation",
    title: "The Endorsed",
    objective: "Receive your first recommendation.",
    reward: "+110 XP",
    position: [0.34, 0.18, -0.92],
    scale: 1.0,
  },
  {
    id: "community-quest",
    title: "The Quested",
    objective: "Complete a community quest.",
    reward: "+130 XP",
    position: [-0.66, 0.12, -0.74],
    scale: 0.98,
  },
  {
    id: "business-connection",
    title: "The Connector",
    objective: "Build your first business connection.",
    reward: "+140 XP",
    position: [0.5, -0.42, -0.75],
    scale: 1.03,
  },
];

/** Normalize all achievement directions to the shell radius. */
export function achievementWorldPosition(a: Achievement): [number, number, number] {
  const [x, y, z] = a.position;
  const len = Math.hypot(x, y, z) || 1;
  const r = ACHIEVEMENT_SHELL.radius * (a.scale ?? 1) * 0.0 + ACHIEVEMENT_SHELL.radius;
  // scale stays on the shell; per-star scale only affects sprite size
  void len;
  return [(x / len) * r, (y / len) * r, (z / len) * r];
}
