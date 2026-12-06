import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { ApiError, api, SUPPORT_EMAIL } from "../lib/api";
import { TIERS, type Plan } from "../../shared/tiers";

/**
 * Graceful upgrade flow, never an abrupt 403. Prices come from the shared
 * TIERS single source of truth (Free $0 / Pro $39/mo or $390/yr /
 * Scale $99/mo or $990/yr) with an annual toggle.
 *
 * Checkout: POST /api/checkout returns {checkout_configuration_id, plan_id}
 * for Whop's in-app purchase. If the Whop iframe SDK is present we call
 * iframeSdk.inAppPurchase; otherwise we tell the seller to complete the
 * purchase in Whop. No payment is ever taken in this window.
 */
export default function UpgradeModal({
  open,
  onClose,
  currentPlan,
  requiredPlan,
  reason,
  companyId,
}: {
  open: boolean;
  onClose: () => void;
  currentPlan: Plan;
  requiredPlan: "pro" | "scale";
  reason: string;
  companyId?: string;
}) {
  const [annual, setAnnual] = useState(true);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Reset transient state each time the modal opens.
  useEffect(() => {
    if (open) {
      setState("idle");
      setError(null);
    }
  }, [open ]);

  if (!open) return null;

  const target = TIERS[requiredPlan];
  const current = TIERS[currentPlan];
  const price = annual ? target.priceYearly : target.price;
  const period = annual ? "/ year" : "/ month";
  const yearlySaving = target.price * 12 - target.priceYearly;

  const features: Record<"pro" | "scale", string[]> =
    requiredPlan === "pro"
      ? {
          pro: [
            "Unlimited signed waivers + access logs",
            "Unlimited evidence packets + Whop evidence uploads",
            "Instant Discord + Telegram dispute alerts",
            "Early fraud warnings before the $15 fee lands",
          ],
          scale: [],
        }
      : {
          pro: [],
          scale: [
            "Everything in Pro, plus unlimited disputes",
            "CSV export + dispute analytics",
            "Custom waiver templates per product",
            "Multi-admin audit trail",
          ],
        };

  async function startCheckout() {
    if (!companyId) {
      setError("Upgrade needs a company context. Open this from your seller dashboard.");
      setState("error");
      return;
    }
    setState("loading");
    setError(null);
    try {
      const res = await api.createCheckout(requiredPlan, companyId, annual ? "annual" : "monthly");
      setState("done");
      const sdk = (window as unknown as { iframeSdk?: { inAppPurchase?: (args: { planId: string; id: string }) => void } })
        .iframeSdk;
      if (sdk?.inAppPurchase) {
        sdk.inAppPurchase({ planId: res.plan_id, id: res.checkout_configuration_id });
      }
    } catch (e) {
      if (e instanceof ApiError) {
        setError(
          e.code === "billing_not_configured"
            ? e.message
            : `Checkout failed: ${e.message}`,
        );
      } else {
        setError(`Checkout failed. Try again or contact ${SUPPORT_EMAIL}.`);
      }
      setState("error");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      style={{ background: "var(--backdrop)" }}
      role="dialog"
      aria-modal="true"
      aria-label={`Upgrade to ${target.label}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Upgrade to {target.label}</h2>
          <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-sm text-muted transition-colors hover:text-ink" aria-label="Close">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-muted">{reason}</p>

        <div className="mt-4 flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            aria-pressed={!annual}
            className={`rounded-full border px-3 py-1 font-medium transition-colors ${
              !annual ? "border-emerald/40 bg-emerald/10 text-emerald" : "border-hairline text-muted"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            aria-pressed={annual}
            className={`rounded-full border px-3 py-1 font-medium transition-colors ${
              annual ? "border-emerald/40 bg-emerald/10 text-emerald" : "border-hairline text-muted"
            }`}
          >
            Annual
            {yearlySaving > 0 ? <span className="tnum ml-1 text-xs">save ${yearlySaving}/yr</span> : null}
          </button>
        </div>

        <div className="mt-3 rounded-lg border border-hairline bg-canvas p-4">
          <div className="flex items-baseline gap-2">
            <span className="tnum text-2xl font-semibold text-ink">${price}</span>
            <span className="text-sm text-muted">{period}</span>
            <span className="ml-auto text-xs text-muted">
              You are on {current.label} (${current.price}/mo)
            </span>
          </div>
          <ul className="mt-3 space-y-1.5">
            {features[requiredPlan].map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-muted">
                <Check size={14} className="mt-0.5 shrink-0 text-emerald" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        {state === "done" ? (
          <p className="mt-4 rounded-md border border-emerald/30 bg-emerald/10 p-3 text-sm leading-relaxed text-emerald">
            Checkout created. Complete the purchase in Whop to activate {target.label}. Your waivers,
            disputes, and settings stay exactly as they are.
          </p>
        ) : null}
        {state === "error" && error ? (
          <p className="mt-4 rounded-md border border-rose/30 bg-rose/10 p-3 text-sm leading-relaxed text-rose">{error}</p>
        ) : null}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => void startCheckout()}
            disabled={state === "loading"}
            className="flex-1 rounded-md bg-emerald px-3 py-2 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-60"
          >
            {state === "loading"
              ? "Creating checkout…"
              : `Upgrade to ${target.label}: $${price}${period}`}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-hairline px-3 py-2 text-sm text-muted hover:text-ink"
          >
            Not now
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Billed through Whop. Cancel anytime: you keep your signed waivers and dispute history. Questions:{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-ink underline underline-offset-2">
            {SUPPORT_EMAIL}
          </a>
        </p>
      </div>
    </div>
  );
}
