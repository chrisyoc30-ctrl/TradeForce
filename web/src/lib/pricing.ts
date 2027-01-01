/** Single source of truth for public pricing copy. */
export const SUCCESS_FEE_PERCENT = 5;
export const SUCCESS_FEE_WINDOW_DAYS = 180;
export const SUCCESS_FEE_TERMS_VERSION = "success-fee-draft-2027-01";

/** @deprecated Accept is free. Kept so old imports do not break the build. */
export const TRADESMAN_LEAD_PRICE_GBP = 0;
/** @deprecated Unlimited subscriptions are not offered under the success-fee model. */
export const TRADESMAN_UNLIMITED_MONTHLY_GBP = 0;

export const pricingCopy = {
  brandLine: "No job, no fee.",

  homeowners: {
    title: "For homeowners",
    priceLabel: "FREE",
    summary: "Always FREE to submit projects.",
    points: [
      "Post jobs and describe your project at no cost",
      "No subscription — homeowners never pay TradeScore to list work",
    ] as const,
  },

  trades: {
    title: "For tradespeople",
    priceLabel: "Free to join. Free to accept.",
    summary: "5% only when you get paid. No job, no fee.",
    headline: "Free to join, free to accept, 5% only when you get paid",
    points: [
      "Free to join — no card required",
      "Free to receive matches and free to accept a lead",
      "5% of money you actually receive, excluding your VAT",
      "No job, no fee — if the customer does not pay you, you owe nothing",
    ] as const,
  },
} as const;
