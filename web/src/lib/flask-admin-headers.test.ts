import { afterEach, describe, expect, it } from "vitest";

import { flaskAdminHeaders } from "./flask-admin-headers";

const original = process.env.ADMIN_SECRET;

afterEach(() => {
  if (original === undefined) {
    delete process.env.ADMIN_SECRET;
  } else {
    process.env.ADMIN_SECRET = original;
  }
});

describe("flaskAdminHeaders", () => {
  it("fails closed when ADMIN_SECRET is missing", () => {
    delete process.env.ADMIN_SECRET;
    expect(() => flaskAdminHeaders()).toThrow("ADMIN_SECRET is not set");
  });

  it("sends the configured secret", () => {
    process.env.ADMIN_SECRET = "test-admin-secret";
    expect(flaskAdminHeaders()).toEqual({ "X-Admin-Secret": "test-admin-secret" });
  });
});
