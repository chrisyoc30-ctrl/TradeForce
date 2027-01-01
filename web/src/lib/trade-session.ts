/** Browser persistence for verified trade sessions minted from email links. */

export const TRADE_SESSION_STORAGE_KEY = "tradescore-trade-session";
export const TRADE_SESSION_TRADE_KEY = "tradescore-trade-session-id";
export const LEAD_ACCESS_TOKEN_STORAGE_KEY = "tradescore-lead-access-token";
export const LEAD_ACCESS_LEAD_STORAGE_KEY = "tradescore-lead-access-lead";

export function persistTradeSession(tradeId: string, sessionToken: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const tid = tradeId.trim();
  const token = sessionToken.trim();
  if (!tid || !token) {
    return;
  }
  window.localStorage.setItem(TRADE_SESSION_TRADE_KEY, tid);
  window.localStorage.setItem(TRADE_SESSION_STORAGE_KEY, token);
}

export function persistLeadAccessToken(leadId: string, token: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const lid = leadId.trim();
  const tok = token.trim();
  if (!lid || !tok) {
    return;
  }
  window.localStorage.setItem(LEAD_ACCESS_LEAD_STORAGE_KEY, lid);
  window.localStorage.setItem(LEAD_ACCESS_TOKEN_STORAGE_KEY, tok);
}

export function readTradeSession(): { tradeId: string; sessionToken: string } {
  if (typeof window === "undefined") {
    return { tradeId: "", sessionToken: "" };
  }
  return {
    tradeId: (window.localStorage.getItem(TRADE_SESSION_TRADE_KEY) ?? "").trim(),
    sessionToken: (window.localStorage.getItem(TRADE_SESSION_STORAGE_KEY) ?? "").trim(),
  };
}

export function readLeadAccessToken(leadId?: string): string {
  if (typeof window === "undefined") {
    return "";
  }
  const storedLead = (window.localStorage.getItem(LEAD_ACCESS_LEAD_STORAGE_KEY) ?? "").trim();
  const token = (window.localStorage.getItem(LEAD_ACCESS_TOKEN_STORAGE_KEY) ?? "").trim();
  if (leadId && storedLead && storedLead !== leadId.trim()) {
    return "";
  }
  return token;
}

export function clearTradeSession(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(TRADE_SESSION_STORAGE_KEY);
  window.localStorage.removeItem(TRADE_SESSION_TRADE_KEY);
  window.localStorage.removeItem(LEAD_ACCESS_TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(LEAD_ACCESS_LEAD_STORAGE_KEY);
}

export function tradeAuthHeaders(opts?: {
  sessionToken?: string;
  accessToken?: string;
}): Record<string, string> {
  const session =
    (opts?.sessionToken ?? "").trim() ||
    (typeof window !== "undefined" ? readTradeSession().sessionToken : "");
  const access =
    (opts?.accessToken ?? "").trim() ||
    (typeof window !== "undefined" ? readLeadAccessToken() : "");
  const headers: Record<string, string> = {};
  if (session) {
    headers["X-Trade-Session"] = session;
  }
  if (access) {
    headers["X-Lead-Access-Token"] = access;
  }
  return headers;
}
