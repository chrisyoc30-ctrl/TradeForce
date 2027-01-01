import Link from "next/link";

import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { pricingCopy, SUCCESS_FEE_PERCENT, SUCCESS_FEE_WINDOW_DAYS } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Pricing | TradeScore",
  description:
    "Free to join, free to accept, 5% only when you get paid. No job, no fee. Homeowners stay free.",
};

export default function PricingPage() {
  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-950 via-slate-900 to-background text-foreground">
      <div className="mx-auto max-w-5xl px-5 py-14 sm:py-18">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-amber-400/85">
            Tradespeople
          </p>
          <h1 className="mt-3 text-balance font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            No job, no fee
          </h1>
          <p className="mt-3 text-pretty text-sm text-muted-foreground sm:text-base">
            Free to join, free to accept, {SUCCESS_FEE_PERCENT}% only when you get paid.
            Each lead still goes to one tradesperson.
          </p>
        </header>

        <div className="mx-auto mt-10 max-w-xl">
          <Card className="border-amber-500/55 bg-card/95 shadow-xl shadow-amber-950/20">
            <CardHeader className="border-b border-amber-500/15 pb-4">
              <CardTitle className="text-lg">{pricingCopy.trades.title}</CardTitle>
              <CardDescription className="text-base font-semibold text-foreground/95">
                {pricingCopy.trades.priceLabel}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 pb-6">
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {pricingCopy.trades.points.map((t) => (
                  <li key={t} className="flex gap-2 leading-relaxed">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500/90" aria-hidden />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Link
                href="/tradesman-signup"
                className={cn(
                  buttonVariants({ size: "default" }),
                  "w-full justify-center bg-amber-500 font-semibold text-slate-950 hover:bg-amber-400",
                )}
              >
                Join free →
              </Link>
            </CardFooter>
          </Card>
        </div>

        <p className="mx-auto mt-10 max-w-2xl rounded-xl border border-slate-700/45 bg-muted/25 px-4 py-3 text-center text-sm text-muted-foreground">
          <strong className="font-medium text-foreground">Homeowners:</strong> always free to
          post work. TradeScore is paid by the trade only if the customer pays the trade.
        </p>

        <section className="mx-auto mt-16 max-w-2xl space-y-3">
          <h2 className="text-center font-heading text-lg font-semibold tracking-tight">
            Frequently asked questions
          </h2>
          <Accordion className="border-border/70 bg-muted/10">
            <AccordionItem id="faq-when" question="When do I pay?">
              <div className="px-5 pb-4 text-sm text-muted-foreground">
                Only after a customer pays you for work from a TradeScore lead. Joining,
                receiving a match, and accepting a lead are free. No card is required.
              </div>
            </AccordionItem>
            <AccordionItem id="faq-vat" question="Is the 5% charged on VAT?">
              <div className="px-5 pb-4 text-sm text-muted-foreground">
                No. The fee is {SUCCESS_FEE_PERCENT}% of money you actually receive, excluding
                your VAT. Deposits and stage payments each attract the fee when you receive them.
              </div>
            </AccordionItem>
            <AccordionItem id="faq-window" question="How long does the fee apply?">
              <div className="px-5 pb-4 text-sm text-muted-foreground">
                For {SUCCESS_FEE_WINDOW_DAYS} days from the moment contact details are first
                released to you. A payment received inside that window is chargeable, including
                extra work for the same customer. Later payments are not.
              </div>
            </AccordionItem>
          </Accordion>
        </section>

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Link href="/lead-capture" className={cn(buttonVariants({ variant: "outline" }))}>
            Post a job (free)
          </Link>
          <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
