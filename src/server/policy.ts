// Default waiver / refund policy served to unmapped (Day-0) experiences
// and used as the fallback terms in every evidence packet.
//
// The policy is versioned + hashed: a waiver records the exact version and
// hash the member accepted, so the packet can prove what was signed.
// Hash = SHA-256 hex of `${version}\n${text}` (computed once, cached).

export const POLICY_VERSION = "1.0.0";

export const POLICY_TITLE = "ChargeShield Member Terms & Refund Policy";

export const POLICY_TEXT = `CHARGESHIELD MEMBER TERMS & REFUND POLICY (v${POLICY_VERSION})

1. ACCESS. By signing, you confirm you are joining this community to access its digital content, courses, channels, and materials. Access begins immediately on payment and is logged as proof of use.

2. DIGITAL GOODS. Content is delivered digitally and is consumable on first access. Because access cannot be returned once used, refunds are not automatic.

3. REFUND POLICY. Refund requests must be made within 7 days of purchase and are reviewed case by case. A refund is granted when the content was not delivered, was materially not as described, or access never worked despite support being contacted. A refund is not granted solely because you changed your mind after accessing the content, or because you did not use the content you paid for.

4. CANCELLATION POLICY. Subscriptions can be cancelled at any time from your Whop account settings. Cancellation stops future charges; it does not refund the current paid period. Access continues until the end of the paid period.

5. CHARGEBACKS. If you believe a payment was wrong, contact the seller first — most issues are resolved within 24 hours. Filing a chargeback while still using the content may result in loss of access.

6. ACCEPTANCE. Your signature below, with the timestamp and policy version recorded, is your acknowledgment that you read and accept these terms.`;

export const REFUND_POLICY_DISCLOSURE =
  "Refunds within 7 days of purchase, reviewed case by case; granted when content was not delivered, was materially not as described, or access never worked despite support being contacted. No refund solely for changing your mind after accessing content.";

export const CANCELLATION_POLICY_DISCLOSURE =
  "Cancel anytime from Whop account settings. Cancellation stops future charges and does not refund the current paid period; access continues until the end of the paid period.";

let cachedHash: string | null = null;

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export interface Policy {
  version: string;
  hash: string;
  title: string;
  text: string;
}

/** The current default policy (hash computed once per isolate). */
export async function getPolicy(): Promise<Policy> {
  if (!cachedHash) cachedHash = await sha256Hex(`${POLICY_VERSION}\n${POLICY_TEXT}`);
  return { version: POLICY_VERSION, hash: cachedHash, title: POLICY_TITLE, text: POLICY_TEXT };
}

/** Test helper: reset the cached hash (isolate reuse across tests). */
export function __resetPolicyCache(): void {
  cachedHash = null;
}
