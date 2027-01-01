import { describe, expect, it } from "vitest";

import { tradeAuthHeaders } from "@/lib/trade-session";

describe("tradeAuthHeaders", () => {
  it("sends session and email-link tokens when present", () => {
    expect(
      tradeAuthHeaders({
        sessionToken: "session-token",
        accessToken: "lead-token",
      }),
    ).toEqual({
      "X-Trade-Session": "session-token",
      "X-Lead-Access-Token": "lead-token",
    });
  });

  it("omits empty credentials", () => {
    expect(tradeAuthHeaders({ sessionToken: "  ", accessToken: "" })).toEqual({});
  });
});
