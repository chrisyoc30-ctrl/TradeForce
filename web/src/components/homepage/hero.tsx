import Link from "next/link";
import { CheckCircle, Home, Sparkles, Users } from "lucide-react";

import {
  postJobOrangeSolidCtaClasses,
  tradesSignupHeroOutlineCtaClasses,
} from "@/lib/cta-tailwind";
import { cn } from "@/lib/utils";

export function HomeHero() {
  return (
    <section
      className="relative overflow-hidden px-4 pb-20 pt-12 sm:pb-28 sm:pt-16 lg:pb-32 lg:pt-20"
      aria-labelledby="hero-heading"
    >
      {/* Background gradient + pattern */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-zinc-950 via-zinc-900/95 to-zinc-950"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-[#FF6B35]/15 blur-[100px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-[#FF6B35]/10 blur-[90px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:48px_48px]"
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#FF6B35]/25 bg-[#FF6B35]/10 px-3 py-1 text-xs font-medium text-[#FF6B35] sm:text-sm">
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Glasgow&apos;s intelligent lead platform
        </p>

        <h1
          id="hero-heading"
          className="max-w-4xl text-balance text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
        >
          Stop Competing With 10 Other Glasgow Trades
        </h1>

        <p className="mt-6 max-w-2xl text-pretty text-lg text-slate-200 sm:text-xl">
          AI-Powered Lead Matching. Quality Projects. Instant Payments.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-300/90">
          <div className="flex items-center gap-2">
            <CheckCircle className="size-5 shrink-0 text-emerald-400" aria-hidden />
            <span>Companies House checks</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="size-5 shrink-0 text-emerald-400" aria-hidden />
            <span>ID verification (reviewed)</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="size-5 shrink-0 text-emerald-400" aria-hidden />
            <span>Insurance verification (reviewed)</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="size-5 shrink-0 text-emerald-400" aria-hidden />
            <span>Glasgow-focused</span>
          </div>
        </div>

        <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-start">
          <Link
            href="/lead-capture"
            className={cn(postJobOrangeSolidCtaClasses, "gap-2")}
            aria-label="Post a job — free for homeowners"
          >
            <Home className="size-5 shrink-0" aria-hidden />
            Post a job — it&apos;s free
          </Link>
          <Link
            href="/tradesman-signup"
            className={cn(tradesSignupHeroOutlineCtaClasses, "gap-2")}
            aria-label="Register as a tradesperson"
          >
            <Users className="size-5 shrink-0" aria-hidden />
            Register as a tradesperson
          </Link>
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          Homeowners post for <span className="font-medium text-foreground">free</span>
          . Trades join free, accept free, and pay{" "}
          <span className="font-medium text-foreground">5% only when they get paid</span>.
          No job, no fee.
        </p>
      </div>
    </section>
  );
}
