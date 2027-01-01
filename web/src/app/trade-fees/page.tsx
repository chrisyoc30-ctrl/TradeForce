"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPublicApiBaseUrl } from "@/lib/public-api-base";
import { readTradeSession, tradeAuthHeaders } from "@/lib/trade-session";
import { TRADESPERSON_ID_STORAGE_KEY } from "@/lib/tradesperson-storage";

type FeeRow = {
  id?: string;
  kind?: string;
  lead_id?: string;
  amount_received_pence?: number;
  fee_pence?: number;
  invoice_state?: string;
  received_at?: string;
};

function pounds(pence: number | undefined): string {
  return `£${((pence ?? 0) / 100).toFixed(2)}`;
}

export default function TradeFeesPage() {
  const [tradeId, setTradeId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [due, setDue] = useState<number | null>(null);
  const [fees, setFees] = useState<FeeRow[]>([]);

  const load = async () => {
    setBusy(true);
    setError(null);
    try {
      const tid =
        tradeId.trim() ||
        (typeof window !== "undefined"
          ? (window.localStorage.getItem(TRADESPERSON_ID_STORAGE_KEY) ?? "").trim()
          : "");
      if (!tid) {
        setError("Enter your tradesperson ID and sign in from your email link first.");
        return;
      }
      const base = getPublicApiBaseUrl();
      if (!base) {
        setError("API is not configured.");
        return;
      }
      const session = readTradeSession();
      const res = await fetch(
        `${base}/api/tradesperson/${encodeURIComponent(tid)}/success-fees`,
        {
          cache: "no-store",
          headers: tradeAuthHeaders({ sessionToken: session.sessionToken }),
        },
      );
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        fees_due_pence?: number;
        fees?: FeeRow[];
      };
      if (!res.ok) {
        setError(body.error || "Could not load your fees.");
        setFees([]);
        setDue(null);
        return;
      }
      setDue(body.fees_due_pence ?? 0);
      setFees(body.fees ?? []);
    } catch {
      setError("Could not load your fees.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Your success fees</h1>
        <p className="text-sm text-muted-foreground">
          Free to join. Free to accept. 5% only when you get paid. No job, no fee.
          Sign in from your email link first. You can only see fees for your own
          account.
        </p>
      </header>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          value={tradeId}
          onChange={(e) => setTradeId(e.target.value)}
          placeholder="Tradesperson ID"
          aria-label="Tradesperson ID"
        />
        <Button type="button" disabled={busy} onClick={() => void load()}>
          {busy ? "Loading…" : "Show my fees"}
        </Button>
      </div>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {due !== null ? (
        <p className="text-sm">
          Fees currently due: <strong>{pounds(due)}</strong>
        </p>
      ) : null}
      {fees.length === 0 && due !== null && !error ? (
        <p className="text-sm text-muted-foreground">No fee records yet.</p>
      ) : null}
      <ul className="space-y-3">
        {fees.map((fee) => (
          <li
            key={fee.id || `${fee.lead_id}-${fee.received_at}`}
            className="rounded-lg border border-border/70 p-4 text-sm"
          >
            <p>
              {fee.kind === "refund_credit" ? "Refund credit" : "Payment"} · lead{" "}
              {fee.lead_id}
            </p>
            <p className="text-muted-foreground">
              Received {pounds(fee.amount_received_pence)} · fee {pounds(fee.fee_pence)} ·{" "}
              {fee.invoice_state}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
