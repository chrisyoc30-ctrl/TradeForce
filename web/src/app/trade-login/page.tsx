"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPublicApiBaseUrl } from "@/lib/public-api-base";
import { persistTradeSession } from "@/lib/trade-session";
import { persistTradespersonIdFromUrl } from "@/lib/tradesperson-storage";
import { cn } from "@/lib/utils";

function TradeLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = (searchParams.get("token") ?? "").trim();
  const urlId = (searchParams.get("id") ?? "").trim().toUpperCase();

  const [email, setEmail] = useState("");
  const [tradeId, setTradeId] = useState(urlId);
  const [submitting, setSubmitting] = useState(false);
  const [consuming, setConsuming] = useState(Boolean(urlToken));
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!urlToken) {
      return;
    }
    const base = getPublicApiBaseUrl();
    if (!base) {
      setConsuming(false);
      setError("App is not configured with NEXT_PUBLIC_API_URL.");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`${base}/api/tradesperson/login-link/consume`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: urlToken }),
        });
        const data = (await res.json()) as {
          tradespersonId?: string;
          sessionToken?: string;
          error?: string;
        };
        if (cancelled) {
          return;
        }
        if (!res.ok || !data.tradespersonId || !data.sessionToken) {
          setError(data.error ?? "This login link is invalid or has expired.");
          setConsuming(false);
          return;
        }
        persistTradespersonIdFromUrl(data.tradespersonId);
        persistTradeSession(data.tradespersonId, data.sessionToken);
        router.replace("/verify");
      } catch {
        if (!cancelled) {
          setError("Could not complete login. Try again.");
          setConsuming(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, urlToken]);

  const requestLink = async () => {
    setError(null);
    setMessage(null);
    const base = getPublicApiBaseUrl();
    if (!base) {
      setError("App is not configured with NEXT_PUBLIC_API_URL.");
      return;
    }
    if (!email.trim() && !tradeId.trim()) {
      setError("Enter the email or TradeScore ID from your signup.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${base}/api/tradesperson/login-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim() || undefined,
          tradespersonId: tradeId.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not send a login link. Try again.");
        return;
      }
      setMessage(
        data.message ??
          "If that trade account exists, we sent a login link to the email on file.",
      );
    } catch {
      setError("Could not send a login link. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (consuming) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Signing you in…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-16">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Trade login</h1>
        <p className="text-sm text-muted-foreground">
          New trades, and trades without a recent match email, can log in with a
          one-time link. We send it to the email on your TradeScore account.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="grid gap-2">
            <Label htmlFor="trade-login-email">Email</Label>
            <Input
              id="trade-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="The email you signed up with"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="trade-login-id">TradeScore ID</Label>
            <Input
              id="trade-login-id"
              value={tradeId}
              onChange={(e) => setTradeId(e.target.value.toUpperCase())}
              autoComplete="off"
              placeholder="e.g. TS-A3X9KL"
            />
          </div>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="text-sm text-foreground" role="status">
              {message}
            </p>
          ) : null}
          <Button type="button" disabled={submitting} onClick={() => void requestLink()}>
            {submitting ? "Sending…" : "Email me a login link"}
          </Button>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        After you open the link, you can{" "}
        <Link href="/verify" className="underline underline-offset-2">
          upload verification
        </Link>{" "}
        or go to{" "}
        <Link href="/available-jobs" className="underline underline-offset-2">
          available jobs
        </Link>
        .
      </p>
      <Link href="/" className={cn(buttonVariants({ variant: "secondary" }), "inline-flex")}>
        Back to home
      </Link>
    </div>
  );
}

export default function TradeLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading…
        </div>
      }
    >
      <TradeLoginContent />
    </Suspense>
  );
}
