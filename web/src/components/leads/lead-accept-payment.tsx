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
import { TRADESMAN_LEAD_PRICE_GBP } from "@/lib/pricing";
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
  variant: "free_first" | "unlimited_tier",
  tradeId: string,
  accessToken?: string,
): string {
  const qp = new URLSearchParams(
    variant === "free_first" ? { free: "true" } : { unlimited: "true" },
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

  const acceptWithoutPayment = async (reason: "free_first" | "unlimited_tier") => {
    const name = tradesmanName.trim();
    const email = tradesmanEmail.trim();
    const tid = tradeIdForFreeRef.current.trim();
    if (!name || !email || !tid) {
      if (reason === "free_first") setFreeDialogOpen(false);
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
            reason,
            accessToken: accessToken?.trim() || undefined,
            sessionToken: readTradeSession().sessionToken || undefined,
          }),
        },
      );
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) {
        setBusy(false);
        if (reason === "free_first") setFreeDialogOpen(false);
        window.alert(
          j.error ??
            "Could not accept this lead without checkout. Try again or use Stripe.",
        );
        return;
      }
      if (reason === "free_first" && typeof window !== "undefined") {
        window.localStorage.setItem(FREE_LEAD_KEY, "1");
      }
      persistIdentity(name, email, tid);
      onPaymentSucceeded();
      const tradeForLink = tid || urlTrade?.trim() || "";
      window.location.assign(
        buildAcceptSuccessUrl(
          leadId,
          reason === "free_first" ? "free_first" : "unlimited_tier",
          tradeForLink,
          accessToken,
        ),
      );
    } catch (e) {
      console.error(e);
      setBusy(false);
      if (reason === "free_first") setFreeDialogOpen(false);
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

      if (activeUnlimitedNow && tradeTrim) {
        tradeIdForFreeRef.current = tradeTrim;
        await acceptWithoutPayment("unlimited_tier");
        setBusy(false);
        return;
      }

      if (tradeIdForCheck) {
        const cr = await fetch(
          `/api/leads/${encodeURIComponent(leadId)}/check-free-lead?tradeId=${encodeURIComponent(tradeIdForCheck)}`,
          { cache: "no-store", headers: tradeAuthHeaders({ accessToken }) },
        );
        const cj = (await cr.json()) as { canUseFree?: boolean };
        if (cr.ok && cj.canUseFree === true) {
          tradeIdForFreeRef.current = tradeIdForCheck;
          setFreeDialogOpen(true);
          setBusy(false);
          return;
        }
      }

      await runStripeCheckout();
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
      : unlimitedActive
        ? "Accept Lead (Included In Your Plan)"
        : canUseFree === true
          ? "Accept Free Lead (First Lead On Us)"
          : subscription.loading || canUseFree === null
            ? "Checking plan…"
            : `Accept Lead — £${TRADESMAN_LEAD_PRICE_GBP}`;

  return (
    <>
      <Dialog open={freeDialogOpen} onOpenChange={setFreeDialogOpen}>
        <DialogContent showCloseButton className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Your first lead is FREE</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Accept now and we&apos;ll unlock this lead with{" "}
            <strong>no Stripe payment</strong>. Your next accepted leads are £
            {TRADESMAN_LEAD_PRICE_GBP} each.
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
          {unlimitedActive ? (
            <>
              Unlimited plan —{" "}
              <span className="text-emerald-600 dark:text-emerald-400">
                this acceptance is included
              </span>
            </>
          ) : (
            <>
              Accept this lead (£{TRADESMAN_LEAD_PRICE_GBP} flat fee after your first free
              one)
            </>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {unlimitedActive ? (
            <>
              Stripe checkout won&apos;t run — unlimited subscribers unlock matched leads within
              their monthly plan limits.
            </>
          ) : (
            <>
              You&apos;ll complete payment on Stripe&apos;s secure checkout — unless this is
              your <strong>first lead</strong>, which is free.
              {subscription.loading ? null : (
                <>
                  {" "}
                  On{" "}
                  <a
                    href="/subscription"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    Unlimited
                  </a>
                  , checkouts bypass when your subscription is active.
                </>
              )}
            </>
          )}
        </p>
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
        {stripeCheckoutUnavailable ? (
          <p className="text-sm text-destructive" role="alert">
            Card checkout is not configured on this site. Please email{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="underline underline-offset-2"
            >
              {SUPPORT_EMAIL}
            </a>{" "}
            to accept this lead.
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
            subscription.loading ||
            stripeCheckoutUnavailable
          }
          onClick={() => void handleAcceptLead()}
        >
          {primaryButtonLabel}
        </Button>
      </div>
    </>
  );
}
