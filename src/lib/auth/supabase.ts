import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { sessionCookieOptions, supabaseConfig } from "./config";

const recoveryCookie = "tsu-password-recovery";
const recoveryPath = "/auth";

export function standaloneAuth() {
  const config = supabaseConfig();
  return config && createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function sessionClient({ writable = false, recovery = false } = {}) {
  const config = supabaseConfig();
  if (!config) return null;

  const store = await cookies();
  const recoveryOptions = recovery ? { name: recoveryCookie, path: recoveryPath } : {};
  return createServerClient(config.url, config.key, {
    cookieOptions: { ...sessionCookieOptions(), ...recoveryOptions },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (changes) => {
        if (!writable) return; // Proxy refreshes the regular session before Server Components render.
        for (const { name, value, options } of changes) {
          const maxAge = recovery && options.maxAge ? 10 * 60 : options.maxAge;
          store.set(name, value, { ...options, maxAge });
        }
      },
    },
  });
}

export async function clearRecoverySession() {
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (name === recoveryCookie || name.startsWith(`${recoveryCookie}.`)) {
      store.set(name, "", { ...sessionCookieOptions(), path: recoveryPath, maxAge: 0 });
    }
  }
}
