import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, encodeSession } from "@/lib/session";

interface LoginRequestBody {
  username?: string;
  password?: string;
}

interface TokenPayload {
  token?: string;
}

interface LoginResponseBody extends TokenPayload {
  user_id?: number | string;
  data?: TokenPayload;
}

interface UserResponse {
  id?: number | string;
}

function extractCredentials(body: LoginRequestBody): { username: string; password: string } | null {
  if (typeof body.username !== "string" || typeof body.password !== "string") {
    return null;
  }

  return {
    username: body.username,
    password: body.password,
  };
}

function extractToken(body: LoginResponseBody): string | undefined {
  if (typeof body.token === "string") return body.token;
  if (typeof body.data?.token === "string") return body.data.token;
  return undefined;
}

function getUserId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = (await req.json()) as LoginRequestBody;
    const credentials = extractCredentials(rawBody);

    if (!credentials) {
      return new NextResponse("Missing credentials", { status: 400 });
    }

    const base = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || process.env.PUBLIC_HTTP_ENDPOINT || "";
    if (!base) {
      return new NextResponse("WP base URL not configured", { status: 500 });
    }

    const res = await fetch(`${base}/wp-json/jwt-auth/v1/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();

      // Try to parse the error response to provide user-friendly messages
      try {
        const errorData = JSON.parse(text);
        const errorCode = errorData.code;

        // Map WordPress JWT auth error codes to user-friendly messages
        let friendlyMessage = "Login failed. Please check your credentials and try again.";

        if (errorCode === "[jwt_auth] invalid_email") {
          friendlyMessage = "We couldn't find an account with that email address. Please check your email or create a new account.";
        } else if (errorCode === "[jwt_auth] invalid_username") {
          friendlyMessage = "We couldn't find an account with that username. Please check your username or create a new account.";
        } else if (errorCode === "[jwt_auth] incorrect_password") {
          friendlyMessage = "The password you entered is incorrect. Please try again or reset your password.";
        } else if (errorCode === "[jwt_auth] empty_username") {
          friendlyMessage = "Please enter your email address or username.";
        } else if (errorCode === "[jwt_auth] empty_password") {
          friendlyMessage = "Please enter your password.";
        } else if (errorData.message && typeof errorData.message === "string") {
          // For any other specific error messages from WordPress
          friendlyMessage = errorData.message;
        }

        return new NextResponse(friendlyMessage, { status: 401 });

      } catch {
        // If we can't parse the error, fall back to the original text or generic message
        return new NextResponse(text || "Invalid credentials", { status: 401 });
      }
    }

    const data = (await res.json()) as LoginResponseBody;
    let uid = getUserId(data.user_id);

    const token = extractToken(data);
    if (!uid && token) {
      try {
        const meRes = await fetch(`${base}/wp-json/wp/v2/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        if (meRes.ok) {
          const me = (await meRes.json()) as UserResponse;
          uid = getUserId(me.id);
        }
      } catch {
        // ignore and fall through
      }
    }

    if (!uid) {
      return new NextResponse("Login response missing user_id", { status: 502 });
    }

    const sessionToken = encodeSession(uid);
    const resOut = new NextResponse(null, { status: 204 });
    resOut.cookies.set(COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
    return resOut;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Login failed";
    return new NextResponse(message, { status: 500 });
  }
}
