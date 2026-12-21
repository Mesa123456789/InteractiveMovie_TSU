import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { createServer } from "node:http";

// An isolated HTTP double for browser tests. It is never loaded by the application.
const port = 54529;
const issuer = `http://127.0.0.1:${port}/auth/v1`;
const builtinEmail = "returning-player@example.test";
const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "e2e", alg: "ES256", use: "sig" };
const users = new Map();
const trips = new Map();
const profiles = new Map();
const tokens = new Map();
const messages = new Map();
const sessions = new Map();
const expired = new Map();
const failedWrites = new Set();
const movieRuns = new Map();

function addUser(email, password, confirmed) {
  const user = { id: randomUUID(), email, aud: "authenticated", role: "authenticated",
    app_metadata: { provider: "email" }, user_metadata: {}, created_at: new Date().toISOString() };
  const account = { user, password, confirmed };
  users.set(email, account);
  return account;
}

const existing = addUser(builtinEmail, "E2e-password-123", true);
profiles.set(existing.user.id, {
  id: existing.user.id, display_name: "Existing Player", gender: "undisclosed", age: 24,
  china_experience: "once", onboarding_completed: true,
});

function makeSession(account, lifetime = 3600) {
  const now = Math.floor(Date.now() / 1000);
  const sessionId = randomUUID();
  const refreshToken = randomUUID();
  const claims = { iss: issuer, sub: account.user.id, aud: "authenticated", role: "authenticated",
    iat: now, exp: now + lifetime, session_id: sessionId };
  const value = [{ alg: "ES256", kid: "e2e", typ: "JWT" }, claims]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  const signature = sign("sha256", Buffer.from(value), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url");
  const accessToken = `${value}.${signature}`;
  sessions.set(accessToken, { account, refreshToken });
  if (lifetime <= 0) expired.set(refreshToken, { account });
  return { access_token: accessToken, token_type: "bearer", refresh_token: refreshToken,
    expires_in: lifetime, expires_at: now + lifetime, user: account.user };
}

function mail(account, redirect, type) {
  const token = randomUUID();
  tokens.set(token, { account, type });
  const link = new URL(redirect);
  link.searchParams.set("type", type);
  link.searchParams.set("token_hash", token);
  messages.set(`${account.user.email}:${type}`, link.href);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, issuer);
  const method = request.method;
  const path = url.pathname;
  const send = (status, body) => {
    response.writeHead(status, { "Content-Type": "application/json", "X-Supabase-Api-Version": "2024-01-01" });
    response.end(body == null ? undefined : JSON.stringify(body));
  };
  const authError = (code, status = 400) => send(status, { code, msg: code });
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const data = raw ? JSON.parse(raw) : {};
  const active = sessions.get(request.headers.authorization?.replace(/^Bearer /, ""));

  if (path === "/health") return send(200, { ok: true });
  if (path === "/test/email") return send(200, { link: messages.get(`${url.searchParams.get("email")}:${url.searchParams.get("type")}`) });
  if (path === "/test/fail-next-write") { failedWrites.add(data.email); return send(200, {}); }
  if (path === "/test/movie-events") return send(200, [...(movieRuns.get(url.searchParams.get("id"))?.events.values() ?? [])]);
  if (path === "/auth/v1/.well-known/jwks.json") return send(200, { keys: [jwk] });
  if (path === "/auth/v1/signup") {
    const account = addUser(data.email, data.password, data.email.startsWith("auto-"));
    if (account.confirmed) return send(200, makeSession(account));
    mail(account, url.searchParams.get("redirect_to"), "email");
    return send(200, { user: account.user });
  }
  if (path === "/auth/v1/token") {
    if (url.searchParams.get("grant_type") === "refresh_token") {
      const refresh = expired.get(data.refresh_token);
      if (!refresh) return authError("refresh_token_not_found");
      refresh.replacement ??= makeSession(refresh.account);
      return send(200, refresh.replacement);
    }
    const account = users.get(data.email);
    if (!account || account.password !== data.password) return authError("invalid_credentials");
    if (!account.confirmed) return authError("email_not_confirmed");
    return send(200, makeSession(account, account.user.email.startsWith("auto-expire-") ? -1 : 3600));
  }
  if (path === "/auth/v1/recover") {
    const account = users.get(data.email);
    if (account) mail(account, url.searchParams.get("redirect_to"), "recovery");
    return send(200, {});
  }
  if (path === "/auth/v1/verify") {
    const token = tokens.get(data.token_hash);
    if (!token || data.type !== token.type) return authError("otp_expired");
    tokens.delete(data.token_hash);
    token.account.confirmed = true;
    return send(200, makeSession(token.account));
  }
  if (path === "/auth/v1/user") {
    if (!active) return authError("session_not_found", 401);
    if (method === "PUT") active.account.password = data.password;
    return send(200, active.account.user);
  }
  if (path === "/auth/v1/logout") {
    for (const [token, session] of sessions) {
      if (session === active || (url.searchParams.get("scope") === "global" && session.account === active?.account)) sessions.delete(token);
    }
    return send(204);
  }
  if (path === "/rest/v1/final_flow_progress" || path === "/rest/v1/rpc/save_final_flow") {
    if (!active) return authError("not_authenticated", 401);
    const id = active.account.user.id;
    const snapshot = trips.get(id);
    if (method === "GET") return send(200, snapshot ? [{ snapshot }] : []);
    if (snapshot && snapshot.revision >= data.p_snapshot.revision) return send(200, false);
    trips.set(id, data.p_snapshot);
    return send(200, true);
  }
  if (path === "/rest/v1/profiles") {
    if (!active) return authError("not_authenticated", 401);
    const { id, email } = active.account.user;
    if (method === "GET") return send(200, url.searchParams.get("id") === `eq.${id}` && profiles.has(id) ? [profiles.get(id)] : []);
    if (data.id !== id || failedWrites.delete(email)) return send(403, { code: "42501", message: "Write denied" });
    profiles.set(id, data);
    return send(201);
  }
  if (path === "/rest/v1/rpc/record_movie_event") {
    if (!active) return authError("not_authenticated", 401);
    const player = active.account.user.id;
    const { p_event: event } = data;
    const run = movieRuns.get(event.session.id) ?? { owner: player, events: new Map() };
    if (run.owner !== player) return send(403, { code: "42501", message: "This session belongs to another player" });
    if (!run.events.has(event.client_event_id)) run.events.set(event.client_event_id, event);
    movieRuns.set(event.session.id, run);
    return send(200, null);
  }
  return send(404, { message: "Unknown test endpoint" });
});

server.listen(port, "127.0.0.1");
