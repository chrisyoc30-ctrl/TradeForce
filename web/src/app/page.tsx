import type { Metadata } from "next";

import { HomeFooter } from "@/components/homepage/home-footer";
import { CustomerSegmentsSection } from "@/components/landing/customer-segments-section";
import { FinalCtaSection } from "@/components/landing/final-cta-section";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { TrustProfilesSection } from "@/components/landing/trust-profiles-section";
import { WhyTradeScoreSection } from "@/components/landing/why-tradescore-section";

const siteUrl = "https://www.tradescore.uk";

const metaDescription =
  "Post a Glasgow job free and get matched to one local tradesperson. No bidding wars. Trades join free, accept free, and pay 5% only when they get paid. No job, no fee.";

export const metadata: Metadata = {
  title: {
    absolute:
      "TradeScore — Glasgow trades | One job, one trade",
  },
  description: metaDescription,
  openGraph: {
    title: "TradeScore — Glasgow trades",
    description: metaDescription,
    url: siteUrl,
    siteName: "TradeScore",
    locale: "en_GB",
    type: "website",
    images: [
      {
        url: "/tradescore-logo.png",
        width: 440,
        height: 120,
        alt: "TradeScore — Glasgow trades",
      },
    ],
  },
  alternates: {
    canonical: siteUrl,
  },
};

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-zinc-950 text-foreground">
      <main id="main-content" className="flex flex-1 flex-col">
        <HeroSection />
        <HowItWorksSection />
        <CustomerSegmentsSection />
        <WhyTradeScoreSection />
        <PricingSection />
        <TrustProfilesSection />
        <FinalCtaSection />
      </main>
      <HomeFooter />
    </div>
  );
}
