import type { Metadata } from "next";

import { RenderMarkdown } from "@/components/legal/render-markdown";
import { HomeFooter } from "@/components/homepage/home-footer";
import { readPublicMarkdown } from "@/lib/read-public-markdown";

const siteUrl = "https://tradescore.uk";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "DRAFT TradeScore success-fee terms for solicitor review. Not yet in force.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "DRAFT Terms of Service | TradeScore",
    description:
      "DRAFT TradeScore success-fee terms for solicitor review. Not yet in force.",
    url: `${siteUrl}/terms`,
    siteName: "TradeScore",
    type: "article",
  },
  alternates: {
    canonical: `${siteUrl}/terms`,
  },
};

export default async function TermsPage() {
  const content = await readPublicMarkdown("terms-of-service-draft.md");

  return (
    <div className="min-h-dvh bg-zinc-950 text-foreground">
      <main id="main-content" className="pb-16">
        <div className="border-b border-white/5 bg-gradient-to-b from-zinc-900/80 to-zinc-950 px-4 py-10 sm:px-6 sm:py-12">
          <div className="mx-auto max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF6B35]">
              Legal
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              DRAFT Terms of Service
            </h1>
            <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
              DRAFT for solicitor review. These success-fee terms are not in force.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Version <strong className="text-foreground">success-fee-draft-2027-01</strong> · Last
              updated{" "}
              <time dateTime="2027-01-01">1 January 2027</time>
              . Related:{" "}
              <a
                href="/privacy"
                className="font-medium text-[#FF6B35] underline underline-offset-2 hover:text-[#e85f2d]"
              >
                Privacy Policy
              </a>
              .
            </p>
          </div>
        </div>

        <article
          className="mx-auto max-w-3xl px-4 pb-12 pt-8 sm:px-6 sm:pt-10"
          aria-labelledby="terms-title"
        >
          <h2 id="terms-title" className="sr-only">
            Full terms of service
          </h2>
          <RenderMarkdown content={content} />
        </article>

        <aside className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-5 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Questions?</p>
            <p className="mt-2">
              Email{" "}
              <a
                href="mailto:support@tradescore.uk"
                className="font-medium text-[#FF6B35] underline underline-offset-2"
              >
                support@tradescore.uk
              </a>{" "}
              for clarifications.
            </p>
          </div>
        </aside>
      </main>
      <HomeFooter />
    </div>
  );
}
