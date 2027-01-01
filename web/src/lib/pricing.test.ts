import { describe, expect, it } from "vitest";

import { SUCCESS_FEE_PERCENT, pricingCopy } from "./pricing";

describe("pricing", () => {
  it("uses a 5% success fee", () => {
    expect(SUCCESS_FEE_PERCENT).toBe(5);
  });

  it("homeowners are free in copy", () => {
    expect(pricingCopy.homeowners.priceLabel).toMatch(/FREE/i);
  });

  it("trades headline leads with free join and accept", () => {
    expect(pricingCopy.trades.headline.toLowerCase()).toContain("free to join");
    expect(pricingCopy.brandLine).toBe("No job, no fee.");
  });
});
