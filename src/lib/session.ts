import crypto from "crypto";

export const COOKIE_NAME = "ggd_session";
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

type SessionPayload = {
  uid: number;
  iat: number;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.SESSION_PASSWORD;
  if (!secret) throw new Error("SESSION_PASSWORD is not set");
  return secret;
}

function sign(data: string): string {
  const h = crypto.createHmac("sha256", getSecret());
  h.update(data);
  return h.digest("base64url");
}

export function encodeSession(uid: number, ttlSeconds = DEFAULT_TTL_SECONDS): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = { uid, iat: now, exp: now + ttlSeconds };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = sign(body);
  return `${body}.${signature}`;
}

export function decodeSession(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = sign(body);
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getSessionUserIdFromCookie(cookieValue?: string): number | null {
  const payload = decodeSession(cookieValue);
  return payload?.uid ?? null;
}
