"use client";

import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";

import { trpc } from "@/trpc/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GradeBadge, type LeadGrade } from "@/components/leads/grade-badge";
import { LeadAcceptPayment } from "@/components/leads/lead-accept-payment";
import { AI_FLAG_LABELS } from "@/components/leads/ai-score-card";
import {
  budgetLabel,
  isTradeLeadContactUnlocked,
  projectTypeLabel,
  timelineLabel,
  tradesLeadLocationPreview,
} from "@/components/leads/lead-helpers";
import { cn } from "@/lib/utils";
import {
  persistTradespersonIdFromUrl,
  TRADESPERSON_ID_STORAGE_KEY,
} from "@/lib/tradesperson-storage";
import {
  persistLeadAccessToken,
  persistTradeSession,
  readLeadAccessToken,
  readTradeSession,
} from "@/lib/trade-session";

const TS_STORAGE = TRADESPERSON_ID_STORAGE_KEY;

function toLeadGrade(grade: string | undefined): LeadGrade {
  const g = (grade ?? "C").toUpperCase();
  if (g === "A" || g === "B" || g === "C") {
    return g;
  }
  return "C";
}

function paymentClearedStatuses(lead: { paymentStatus?: string | null }): boolean {
  const ps = (lead.paymentStatus ?? "").toLowerCase();
  return ["succeeded", "paid", "free_first", "unlimited_tier"].includes(ps);
}

export default function AcceptLeadPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const leadId = typeof params.leadId === "string" ? params.leadId : "";
  const urlTrade = (searchParams.get("trade") ?? "").trim();
  const urlToken = (searchParams.get("token") ?? "").trim();
  const utils = trpc.useUtils();
  const [viewerTradespersonId, setViewerTradespersonId] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [storedAccessToken, setStoredAccessToken] = useState("");
  const hasUrlToken = urlTrade.length > 0 && urlToken.length > 0;

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (urlTrade) {
      persistTradespersonIdFromUrl(urlTrade);
      setViewerTradespersonId(
        (window.localStorage.getItem(TS_STORAGE) ?? urlTrade).trim(),
      );
    } else {
      setViewerTradespersonId(
        (window.localStorage.getItem(TS_STORAGE) ?? "").trim(),
      );
    }
    setSessionToken(readTradeSession().sessionToken);
    setStoredAccessToken(readLeadAccessToken(leadId));
    if (urlToken) {
      persistLeadAccessToken(leadId, urlToken);
      setStoredAccessToken(urlToken);
    }
  }, [leadId, urlToken, urlTrade]);

  const tokenValidation = trpc.leads.validateAccessToken.useQuery(
    {
      leadId,
      tradeId: urlTrade,
      token: urlToken,
      source: "link",
      page: "accept",
    },
    { enabled: Boolean(leadId) && hasUrlToken, retry: false },
  );

  useEffect(() => {
    if (!tokenValidation.data?.valid) {
      return;
    }
    const tid = (tokenValidation.data.tradespersonId ?? urlTrade).trim();
    const minted = (tokenValidation.data.sessionToken ?? "").trim();
    if (tid && minted) {
      persistTradeSession(tid, minted);
      setSessionToken(minted);
    }
    if (urlToken) {
      persistLeadAccessToken(leadId, urlToken);
      setStoredAccessToken(urlToken);
    }
  }, [leadId, tokenValidation.data, urlToken, urlTrade]);

  const accessTokenForApi = (urlToken || storedAccessToken).trim();
  const getByIdInput = {
    id: leadId,
    viewerTradespersonId: viewerTradespersonId.trim() || undefined,
    sessionToken: sessionToken || undefined,
    accessToken: accessTokenForApi || undefined,
  };

  const { data: lead, isLoading, isError, error, refetch } =
    trpc.leads.getById.useQuery(getByIdInput, { enabled: Boolean(leadId) });

  if (!leadId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-muted-foreground">
        Invalid lead link.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading lead…
      </div>
    );
  }

  if (isError || !lead) {
    return (
      <div className="mx-auto max-w-lg space-y-4 px-4 py-16 text-center text-sm text-muted-foreground">
        <p role="alert">{error?.message ?? "Lead not found."}</p>
        <Button type="button" variant="secondary" onClick={() => void refetch()}>
          Try again
        </Button>
        <Link
          href="/lead-scoring"
          className={cn(buttonVariants({ variant: "link" }), "block")}
        >
          Back to available leads
        </Link>
      </div>
    );
  }

  const grade = toLeadGrade(lead.aiGrade);
  const score = Math.round(lead.aiScore ?? 0);
  const summary = lead.aiSummary?.trim() || "—";
  const reason = lead.aiReason?.trim() || "";
  const est = lead.aiEstimatedValue?.trim() || "Unable to estimate";
  const flags = lead.aiFlags ?? [];
  const scoredBy = lead.aiScoredByAI !== false;

  return (
    <div className="min-h-dvh bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-lg space-y-6">
        <div>
          <Link
            href="/lead-scoring"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to lead board
          </Link>
        </div>

        <Card>
          <CardHeader className="space-y-2">
            <CardTitle className="text-lg">
              {projectTypeLabel(lead)}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {tradesLeadLocationPreview(lead)}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <GradeBadge grade={grade} size="md" />
              <span className="text-sm tabular-nums text-muted-foreground">
                {score} / 100
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="whitespace-pre-wrap text-foreground/90">{summary}</p>
            {reason ? (
              <p className="text-xs italic text-muted-foreground">{reason}</p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              <span className="text-foreground/80">Budget: </span>
              {budgetLabel(lead)}
              {" · "}
              <span className="text-foreground/80">Timeline: </span>
              {timelineLabel(lead)}
            </p>
            <p className="rounded-md border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-foreground/90">
              Est. job value: {est}
            </p>
            {flags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {flags.map((f) => (
                  <span
                    key={f}
                    className="inline-flex rounded-md border border-amber-500/50 bg-amber-500/15 px-2 py-0.5 text-xs text-amber-950 dark:text-amber-100"
                  >
                    {AI_FLAG_LABELS[f] ?? f}
                  </span>
                ))}
              </div>
            ) : null}
            {!scoredBy ? (
              <p className="text-xs text-muted-foreground">
                This lead is listed; automated AI scoring was unavailable when
                it was created.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Homeowner contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {isTradeLeadContactUnlocked(lead) ? (
              <div className="space-y-1.5 text-foreground/90">
                {(lead.name ?? "").trim() ? (
                  <p>
                    <span className="text-muted-foreground">Name:</span>{" "}
                    {lead.name!.trim()}
                  </p>
                ) : (
                  <p className="text-muted-foreground">Name not recorded.</p>
                )}
                {(lead.phone ?? "").trim() ? (
                  <p>
                    <span className="text-muted-foreground">Phone:</span>{" "}
                    <a
                      href={`tel:${lead.phone!.replace(/\s/g, "")}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {lead.phone}
                    </a>
                  </p>
                ) : null}
                {(lead.email ?? "").trim() ? (
                  <p className="break-all">
                    <span className="text-muted-foreground">Email:</span>{" "}
                    <a
                      href={`mailto:${encodeURIComponent(lead.email!.trim())}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {lead.email}
                    </a>
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="rounded-md border border-amber-500/35 bg-muted/35 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                Contact details unlock after this lead is{" "}
                <strong className="text-foreground">accepted and paid</strong> (Stripe £25),
                or your{" "}
                <strong className="text-foreground">first qualifying free acceptance</strong>.
                You&apos;re currently seeing postcode area only:{" "}
                <strong className="text-foreground">{tradesLeadLocationPreview(lead)}</strong>
                .
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <h2 className="text-lg font-semibold">Accept this lead</h2>
          <p className="text-sm text-muted-foreground">
            Pay the flat lead fee to proceed. You&apos;ll be redirected to
            Stripe&apos;s secure checkout.
          </p>
          {paymentClearedStatuses(lead) ? (
            <p className="text-sm text-emerald-600">
              This lead is already paid for and secured.
            </p>
          ) : (
            <LeadAcceptPayment
              leadId={leadId}
              exclusiveMatchStatus={lead.matchStatus}
              matchedTradespersonId={lead.matchedTradespersonId}
              urlTrade={urlTrade || undefined}
              accessToken={accessTokenForApi || undefined}
              onPaymentSucceeded={() => {
                void utils.leads.getById.invalidate();
              }}
            />
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={`/leads/${encodeURIComponent(leadId)}`}
            className={cn(buttonVariants({ variant: "secondary" }), "w-full sm:w-auto")}
          >
            Full project page (bids & matches)
          </Link>
        </div>
      </div>
    </div>
  );
}
