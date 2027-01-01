import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LandingSection } from "@/components/landing/landing-section";
import { cn } from "@/lib/utils";

const pricingPlans = [
  {
    title: "Glasgow Customers",
    price: "Free Forever",
    subText: null,
    features: [
      "Post unlimited jobs",
      "Get matched to one local trade",
      "See the trade profile before contact",
      "No hidden fees",
      "No spam",
    ],
    emphasize: false,
  },
  {
    title: "Tradespeople",
    price: "No job, no fee",
    subText: "Free to join. Free to accept.",
    features: [
      "5% only when you get paid",
      "Fee excludes your VAT",
      "No card required to accept",
      "One job per trade per match",
      "Report payments within 7 days",
    ],
    emphasize: true,
  },
] as const;

export function PricingSection() {
  return (
    <LandingSection
      id="pricing"
      title="No job, no fee"
      description="Customers always free. Trades pay 5% only when they get paid."
      variant="muted"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {pricingPlans.map(({ title, price, subText, features, emphasize }) => (
          <Card
            key={title}
            className={cn(
              "border-white/10 bg-zinc-950/60 py-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg",
              emphasize &&
                "border-[#FF6B35]/35 ring-1 ring-[#FF6B35]/20 bg-[#FF6B35]/5"
            )}
          >
            <CardHeader className="gap-2 pb-2">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {title}
              </p>
              <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
                {price}
              </CardTitle>
              {subText ? (
                <CardDescription className="text-sm font-medium text-[#FF6B35]">
                  {subText}
                </CardDescription>
              ) : null}
            </CardHeader>
            <CardContent className="pb-6">
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {features.map((feature) => (
                  <li key={feature} className="flex gap-2 leading-snug">
                    <span
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-400"
                      aria-hidden
                    />
                    {feature}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </LandingSection>
  );
}
