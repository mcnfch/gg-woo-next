import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, getSessionUserIdFromCookie } from "@/lib/session";
import { getCustomer } from "@/lib/woocommerce";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(COOKIE_NAME)?.value;
    const uid = getSessionUserIdFromCookie(token);
    if (!uid) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get WooCommerce customer data using secure Basic Auth
    const customer = await getCustomer(uid);

    return NextResponse.json(customer);
  } catch (error: unknown) {
    console.error('Auth me API error:', error);

    // If it's a WooCommerce API error, return 404 (customer not found)
    if (error instanceof Error && error.message.includes('WooCommerce API')) {
      return new NextResponse("Customer not found", { status: 404 });
    }

    const message = error instanceof Error ? error.message : "Server error";
    return new NextResponse(message, { status: 500 });
  }
}
