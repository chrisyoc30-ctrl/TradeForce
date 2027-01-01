"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPublicApiBaseUrl } from "@/lib/public-api-base";
import { SUCCESS_FEE_TERMS_VERSION } from "@/lib/pricing";
import {
  persistTradespersonIdFromUrl,
  TRADESPERSON_ID_STORAGE_KEY,
} from "@/lib/tradesperson-storage";
import { readTradeSession, tradeAuthHeaders } from "@/lib/trade-session";
import { trpc } from "@/trpc/react";

const NAME_KEY = "tradescore-tradesman-name";
const EMAIL_KEY = "tradescore-tradesman-email";
const TS_ID_KEY = TRADESPERSON_ID_STORAGE_KEY;
const FREE_LEAD_KEY = "tradescore_free_lead_used";
const SUPPORT_EMAIL = "support@tradescore.uk";

/** Set on TradeForce at build time — no test URL fallback in production. */
function stripePaymentLink(): string | undefined {
  const url = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK?.trim();
  return url || undefined;
}

type Props = {
  leadId: string;
  onPaymentSucceeded: () => void;
  /** When reserved, Flask exclusive accept runs before opening checkout. */
  exclusiveMatchStatus?: string | null;
  matchedTradespersonId?: string | null;
  /** From match email / accept URL — used for success-page deep link. */
  urlTrade?: string;
  accessToken?: string;
};

type SubscriptionSnapshot =
  | { loading: true }
  | { loading: false; tier: string; status: string };

function buildAcceptSuccessUrl(
  leadId: string,
  variant: "free_first" | "unlimited_tier" | "success_fee",
  tradeId: string,
  accessToken?: string,
): string {
  const qp = new URLSearchParams(
    variant === "success_fee"
      ? { success_fee: "true" }
      : variant === "free_first"
        ? { free: "true" }
        : { unlimited: "true" },
  );
  qp.set("leadId", leadId);
  const tid = tradeId.trim();
  if (tid) {
    qp.set("trade", tid);
  }
  const tok = accessToken?.trim();
  if (tok) {
    qp.set("token", tok);
  }
  return `/leads/accept-success?${qp.toString()}`;
}

export function LeadAcceptPayment({
  leadId,
  onPaymentSucceeded,
  exclusiveMatchStatus,
  matchedTradespersonId,
  urlTrade,
  accessToken,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [tradesmanName, setTradesmanName] = useState("");
  const [tradesmanEmail, setTradesmanEmail] = useState("");
  const [freeDialogOpen, setFreeDialogOpen] = useState(false);
  const tradeIdForFreeRef = useRef<string>("");
  const [subscription, setSubscription] = useState<SubscriptionSnapshot>({
    loading: true,
  });
  const [canUseFree, setCanUseFree] = useState<boolean | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setTradesmanName(
      (window.localStorage.getItem(NAME_KEY) ?? "").trim() || "",
    );
    setTradesmanEmail(
      (window.localStorage.getItem(EMAIL_KEY) ?? "").trim() || "",
    );
  }, []);

  const fetchSubscriptionSnapshot = useCallback(async (tradeIdForCheck: string) => {
    const tid = tradeIdForCheck.trim();
    const base = getPublicApiBaseUrl();
    if (!tid || !base) {
      setSubscription({
        loading: false,
        tier: "pay_per_lead",
        status: "active",
      });
      return;
    }
    try {
      const cr = await fetch(
        `${base}/api/tradesperson/${encodeURIComponent(tid)}/subscription?lead_id=${encodeURIComponent(leadId)}`,
        { cache: "no-store", headers: tradeAuthHeaders({ accessToken }) },
      );
      const cj = (await cr.json().catch(() => ({}))) as {
        tier?: string;
        status?: string;
        error?: string;
      };
      if (!cr.ok) {
        setSubscription({
          loading: false,
          tier: "pay_per_lead",
          status: "active",
        });
        return;
      }
      setSubscription({
        loading: false,
        tier: String(cj.tier ?? "pay_per_lead"),
        status: String(cj.status ?? "active"),
      });
    } catch {
      setSubscription({
        loading: false,
        tier: "pay_per_lead",
        status: "active",
      });
    }
  }, [accessToken, leadId]);

  const refreshFreeLeadEligibility = useCallback(async (tradeIdForCheck: string) => {
    const tid = tradeIdForCheck.trim();
    if (!tid) {
      setCanUseFree(false);
      return;
    }
    try {
      const cr = await fetch(
        `/api/leads/${encodeURIComponent(leadId)}/check-free-lead?tradeId=${encodeURIComponent(tid)}`,
        { cache: "no-store", headers: tradeAuthHeaders({ accessToken }) },
      );
      const cj = (await cr.json()) as { canUseFree?: boolean };
      setCanUseFree(cr.ok && cj.canUseFree === true);
    } catch {
      setCanUseFree(false);
    }
  }, [accessToken, leadId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const expectId =
      typeof matchedTradespersonId === "string"
        ? matchedTradespersonId.trim()
        : "";
    const tsId =
      (window.localStorage.getItem(TS_ID_KEY) ?? "").trim();
    const tradeIdForCheck = tsId || expectId;
    void fetchSubscriptionSnapshot(tradeIdForCheck);
    void refreshFreeLeadEligibility(tradeIdForCheck);
  }, [fetchSubscriptionSnapshot, matchedTradespersonId, refreshFreeLeadEligibility]);

  function persistIdentity(
    name: string,
    email: string,
    tradespersonId?: string,
  ) {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(NAME_KEY, name);
    window.localStorage.setItem(EMAIL_KEY, email);
    const tid = tradespersonId?.trim();
    if (tid) {
      persistTradespersonIdFromUrl(tid);
    }
  }

  const confirmExclusive = trpc.leads.confirmExclusiveAccept.useMutation();

  const unlimitedActive =
    !subscription.loading &&
    subscription.tier === "unlimited" &&
    subscription.status.toLowerCase() === "active";

  const runStripeCheckout = async () => {
    setCheckoutError(null);
    const paymentLink = stripePaymentLink();
    if (!paymentLink) {
      console.error(
        "[CRITICAL] NEXT_PUBLIC_STRIPE_PAYMENT_LINK is not configured",
      );
      setCheckoutError(
        `Online payment is temporarily unavailable. Please contact ${SUPPORT_EMAIL} and we will help you complete this acceptance.`,
      );
      return;
    }

    const tidForPersist =
      (typeof window !== "undefined"
        ? (window.localStorage.getItem(TS_ID_KEY) ?? "").trim()
        : "") ||
      (typeof matchedTradespersonId === "string"
        ? matchedTradespersonId.trim()
        : "");
    persistIdentity(
      tradesmanName.trim(),
      tradesmanEmail.trim(),
      tidForPersist || undefined,
    );
    try {
      await fetch(`/api/leads/${encodeURIComponent(leadId)}/mark-pending`, {
        method: "POST",
      });
    } catch {
      /* best-effort */
    }
    const url = new URL(paymentLink);
    url.searchParams.set("client_reference_id", leadId);
    window.location.assign(url.toString());
    onPaymentSucceeded();
  };

  const [termsAccepted, setTermsAccepted] = useState(false);

  const acceptWithoutPayment = async (_reason?: "free_first" | "unlimited_tier" | "success_fee") => {
    const name = tradesmanName.trim();
    const email = tradesmanEmail.trim();
    const tid = tradeIdForFreeRef.current.trim();
    if (!name || !email || !tid) {
      setFreeDialogOpen(false);
      return;
    }

    setBusy(true);
    try {
      const r = await fetch(
        `/api/leads/${encodeURIComponent(leadId)}/accept-free`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tradespersonId: tid,
            fullName: name,
            email,
            reason: "success_fee",
            termsAccepted: true,
            termsVersion: SUCCESS_FEE_TERMS_VERSION,
            accessToken: accessToken?.trim() || undefined,
            sessionToken: readTradeSession().sessionToken || undefined,
          }),
        },
      );
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) {
        setBusy(false);
        setFreeDialogOpen(false);
        window.alert(
          j.error ??
            "Could not accept this lead. Try again or contact support.",
        );
        return;
      }
      persistIdentity(name, email, tid);
      onPaymentSucceeded();
      const tradeForLink = tid || urlTrade?.trim() || "";
      window.location.assign(
        buildAcceptSuccessUrl(
          leadId,
          "success_fee",
          tradeForLink,
          accessToken,
        ),
      );
    } catch (e) {
      console.error(e);
      setBusy(false);
      setFreeDialogOpen(false);
      window.alert("Something went wrong. Please try again.");
    }
  };

  const handleAcceptLead = async () => {
    const name = tradesmanName.trim();
    const email = tradesmanEmail.trim();
    if (!name || !email) return;

    const reserve =
      (exclusiveMatchStatus ?? "").trim().toLowerCase() === "reserved";
    const expectId =
      typeof matchedTradespersonId === "string"
        ? matchedTradespersonId.trim()
        : "";
    const tsId =
      typeof window !== "undefined"
        ? (window.localStorage.getItem(TS_ID_KEY) ?? "").trim()
        : "";
    if (reserve && expectId && (!tsId || tsId !== expectId)) {
      window.alert(
        "This lead was assigned exclusively using a tradesperson ID. Open this link on the device where you saved your TradeScore ID, or paste your ID under Available Jobs first.",
      );
      return;
    }

    setBusy(true);
    try {
      if (reserve && expectId && tsId) {
        await confirmExclusive.mutateAsync({
          leadId,
          tradespersonId: tsId,
          accessToken: accessToken?.trim() || undefined,
          sessionToken: readTradeSession().sessionToken || undefined,
        });
      }

      const tradeIdForCheck =
        tsId ||
        expectId ||
        (typeof matchedTradespersonId === "string"
          ? matchedTradespersonId.trim()
          : "");

      let activeUnlimitedNow = false;
      const tradeTrim = tradeIdForCheck.trim();
      if (tradeTrim) {
        const base = getPublicApiBaseUrl();
        if (base) {
          const cr = await fetch(
            `${base}/api/tradesperson/${encodeURIComponent(tradeTrim)}/subscription?lead_id=${encodeURIComponent(leadId)}`,
            { cache: "no-store", headers: tradeAuthHeaders({ accessToken }) },
          );
          const cj = (await cr.json().catch(() => ({}))) as {
            tier?: string;
            status?: string;
          };
          if (cr.ok) {
            activeUnlimitedNow =
              String(cj.tier ?? "") === "unlimited" &&
              String(cj.status ?? "").toLowerCase() === "active";
            setSubscription({
              loading: false,
              tier: String(cj.tier ?? "pay_per_lead"),
              status: String(cj.status ?? "active"),
            });
          }
        }
      }

      if (!termsAccepted) {
        window.alert("Please agree the success-fee terms before accepting.");
        setBusy(false);
        return;
      }
      tradeIdForFreeRef.current = tradeIdForCheck || tsId;
      await acceptWithoutPayment("success_fee");
      setBusy(false);
    } catch (err) {
      console.error("Accept lead failed:", err);
      setBusy(false);
    }
  };

  const confirmFreeAccept = async () => {
    tradeIdForFreeRef.current =
      tradeIdForFreeRef.current.trim() ||
      (typeof window !== "undefined"
        ? (window.localStorage.getItem(TS_ID_KEY) ?? "").trim()
        : "");
    await acceptWithoutPayment("free_first");
  };

  const canContinue =
    tradesmanName.trim().length > 0 && tradesmanEmail.trim().length > 0;

  const paymentLinkReady = Boolean(stripePaymentLink());
  const needsPaidStripeCheckout =
    !unlimitedActive && canUseFree === false && !subscription.loading;
  const stripeCheckoutUnavailable =
    needsPaidStripeCheckout && !paymentLinkReady;

  const primaryButtonLabel =
    busy || confirmExclusive.isPending
      ? "Preparing…"
      : "Accept lead — free";

  return (
    <>
      <Dialog open={freeDialogOpen} onOpenChange={setFreeDialogOpen}>
        <DialogContent showCloseButton className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Accept this lead for free</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Accepting is free. If the customer pays you for work from this lead,
            the fee is 5% of money received, excluding your VAT. No job, no fee.
          </p>
          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setFreeDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              disabled={busy}
              onClick={() => void confirmFreeAccept()}
            >
              {busy ? "Confirming…" : "Accept free lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="space-y-2 rounded-lg border border-border/80 bg-muted/15 p-3">
        <p className="text-sm font-medium text-foreground">
          Accept this lead for free. No job, no fee.
        </p>
        <p className="text-xs text-muted-foreground">
          No card payment is taken when you accept. 5% applies only if the customer pays you.
        </p>
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            className="mt-1"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
          />
          <span>
            I agree the{" "}
            <a href="/terms" className="underline underline-offset-2">
              success-fee terms
            </a>
            . Accepting is free. I will report customer payments within 7 days.
          </span>
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2 sm:max-w-sm">
            <Label htmlFor="tm-pay-name">Your name (shown to homeowner)</Label>
            <Input
              id="tm-pay-name"
              value={tradesmanName}
              onChange={(e) => setTradesmanName(e.target.value)}
              autoComplete="name"
              placeholder="e.g. Jamie McAllister"
            />
          </div>
          <div className="grid gap-2 sm:col-span-2 sm:max-w-sm">
            <Label htmlFor="tm-pay-email">Email (for your receipt)</Label>
            <Input
              id="tm-pay-email"
              type="email"
              inputMode="email"
              value={tradesmanEmail}
              onChange={(e) => setTradesmanEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
            />
          </div>
        </div>
        {confirmExclusive.error ? (
          <p className="text-sm text-destructive">
            {confirmExclusive.error.message}
          </p>
        ) : null}
        {checkoutError ? (
          <p className="text-sm text-destructive" role="alert">
            {checkoutError}
          </p>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          className={`w-full ${
            unlimitedActive
              ? "bg-emerald-600 text-white hover:bg-emerald-700"
              : ""
          }`}
          disabled={
            busy ||
            confirmExclusive.isPending ||
            !canContinue ||
            !termsAccepted
          }
          onClick={() => void handleAcceptLead()}
        >
          {primaryButtonLabel}
        </Button>
      </div>
    </>
  );
}
