import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, getSessionUserIdFromCookie } from "@/lib/session";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const uid = getSessionUserIdFromCookie(token);
  return NextResponse.json({ loggedIn: !!uid, uid: uid ?? null });
}

