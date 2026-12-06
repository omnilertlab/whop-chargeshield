// Server-side tier enforcement. Re-exports the shared tier defs
// (src/shared/tiers.ts is the single source of truth — prices live there:
// Free $0, Pro $39/mo ($390/yr), Scale $99/mo ($990/yr)) plus DB-count
// helpers that enforce them.

import {
  TIERS,
  alertsAllowed,
  canGeneratePacket,
  canTrackMember,
  canUploadEvidence,
  csvAllowed,
  type Plan,
} from "../shared/tiers";
import { countSignedWaiverMembers, getCompanyPlan, getPacketUsage } from "./db";

export { TIERS, alertsAllowed, canGeneratePacket, canTrackMember, canUploadEvidence, csvAllowed, type Plan };

export interface TierLimits {
  plan: Plan;
  members: number;
  packetPreviews: number;
  packets: number;
  alerts: boolean;
  csv: boolean;
  customTemplates: boolean;
  auditTrail: boolean;
  analytics: boolean;
}

export function limitsFor(plan: Plan): TierLimits {
  const t = TIERS[plan];
  return {
    plan,
    members: t.members,
    packetPreviews: t.packetPreviews,
    packets: t.packets,
    alerts: t.alerts,
    csv: t.csv,
    customTemplates: t.customTemplates,
    auditTrail: t.auditTrail,
    analytics: t.analytics,
  };
}

/** Current plan + live counts for a company (single place for gate checks). */
export async function getTierUsage(
  db: D1Database,
  companyId: string,
): Promise<{ plan: Plan; memberCount: number; packetsUsed: number }> {
  const [plan, memberCount, packetsUsed] = await Promise.all([
    getCompanyPlan(db, companyId),
    countSignedWaiverMembers(db, companyId),
    getPacketUsage(db, companyId),
  ]);
  return { plan, memberCount, packetsUsed };
}

/** Free: 50 active members on the waiver gate; Pro/Scale unlimited. */
export async function canTrackNewMember(db: D1Database, companyId: string): Promise<boolean> {
  const { plan, memberCount } = await getTierUsage(db, companyId);
  return canTrackMember(plan, memberCount);
}

/** Free: 1 sample packet preview; Pro/Scale unlimited packets. */
export async function canPreviewPacket(db: D1Database, companyId: string): Promise<boolean> {
  const { plan, packetsUsed } = await getTierUsage(db, companyId);
  return canGeneratePacket(plan, packetsUsed);
}
