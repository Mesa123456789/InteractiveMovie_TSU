export function supabaseConfig() {
  const url = httpUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)?.origin;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export function sessionCookieOptions() {
  return { httpOnly: true, secure: process.env.APP_ORIGIN?.startsWith("https:") ?? process.env.NODE_ENV === "production" };
}

export function emailFlowUrl() {
  const origin = httpUrl(process.env.APP_ORIGIN);
  return origin ? new URL("/auth/confirm", origin).href : null;
}

export function privacyUrl() {
  return httpUrl(process.env.PLAYER_PRIVACY_URL)?.href ?? null;
}

function httpUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}
