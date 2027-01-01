import { Section, Text } from "@react-email/components";

import {
  EmailCta,
  EmailDivider,
  EmailHeading,
  EmailLead,
  EmailMuted,
  TradeScoreLayout,
} from "../components/trade-score-layout";
import { EMAIL_BRAND } from "../constants";
import type { OnboardingBaseProps } from "./types";

export type OnboardingPaymentsEmailProps = OnboardingBaseProps & {
  updatePaymentMethodUrl: string;
};

/**
 * Clarifies: lead acceptance fee on TradeScore vs. invoicing the homeowner for work.
 * Subject line matches stakeholder brief; body stays accurate to the product.
 */
export function OnboardingPaymentsEmail({
  firstName,
  tradeType,
  updatePaymentMethodUrl,
  marketingPreferencesUrl,
  marketingUnsubscribeUrl,
}: OnboardingPaymentsEmailProps) {
  const name = firstName.trim() || "there";
  const trade = tradeType.trim() || "your trade";

  return (
    <TradeScoreLayout
      preview={`${name}, here’s how payments work — lead fees, Stripe, and getting paid for jobs.`}
      marketingPreferencesUrl={marketingPreferencesUrl}
      marketingUnsubscribeUrl={marketingUnsubscribeUrl}
    >
      <EmailHeading>Payments &amp; getting paid</EmailHeading>
      <EmailLead>
        Hi {name}, let’s make money simple. On {EMAIL_BRAND.name} there are{" "}
        <strong>two different payments</strong> to keep straight: the{" "}
        <strong>success fee</strong> (to us only if the homeowner pays you) and the{" "}
        <strong>money you earn from the homeowner</strong> for the actual{" "}
        {trade} work — quotes, deposits, and invoices you agree with them
        directly.
      </EmailLead>
      <EmailMuted>
        <strong>No job, no fee.</strong> Joining and accepting a lead are free.
        If the customer pays you for work from that lead, TradeScore invoices{" "}
        <strong>5%</strong> of money you receive, excluding your VAT.
      </EmailMuted>
      <EmailMuted>
        <strong>Timeline.</strong> Report payments within 7 days. We invoice
        manually, with 7-day terms. There is no card charge when you accept.
      </EmailMuted>
      <EmailMuted>
        <strong>Your earnings on the job.</strong> Once you’re in touch with the
        homeowner, you quote and get paid on your normal terms — TradeScore
        doesn’t sit in the middle of your invoice. That’s how you{" "}
        <strong>get paid for the work</strong> after the introduction.
      </EmailMuted>
      <Section>
        <Text
          style={{
            margin: 0,
            fontSize: "15px",
            lineHeight: "24px",
            color: EMAIL_BRAND.text,
          }}
        >
          Keep your card current so you never miss a lead you want. Update
          details anytime — it only takes a minute.
        </Text>
      </Section>
      <EmailCta href={updatePaymentMethodUrl}>Update payment method</EmailCta>
      <EmailDivider />
      <EmailMuted>
        Billing questions? {EMAIL_BRAND.supportEmail} — include your account
        email and any lead reference.
      </EmailMuted>
    </TradeScoreLayout>
  );
}
