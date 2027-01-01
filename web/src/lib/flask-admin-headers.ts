/** Headers for server-side Next.js → Flask admin routes. Fail closed if ADMIN_SECRET is missing. */
export function flaskAdminHeaders(): Record<string, string> {
  const secret = process.env.ADMIN_SECRET ?? "";
  if (!secret.trim()) {
    throw new Error("ADMIN_SECRET is not set");
  }
  return { "X-Admin-Secret": secret };
}
