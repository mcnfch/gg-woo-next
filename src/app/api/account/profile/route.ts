import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, getSessionUserIdFromCookie } from "@/lib/session";
import { updateCustomer } from "@/lib/woocommerce";

const ALLOWED_FIELDS = [
  "email",
  "first_name",
  "last_name",
  "billing",
  "shipping",
  "meta_data",
] as const;

type AllowedField = typeof ALLOWED_FIELDS[number];

type UpdatePayload = Partial<Record<AllowedField, unknown>> & Record<string, unknown>;

export async function PUT(req: NextRequest) {
  try {
    const token = req.cookies.get(COOKIE_NAME)?.value;
    const uid = getSessionUserIdFromCookie(token);
    if (!uid) return new NextResponse("Unauthorized", { status: 401 });

    const payload = (await req.json()) as UpdatePayload;
    const body: Partial<Record<AllowedField, unknown>> = {};

    for (const key of ALLOWED_FIELDS) {
      if (payload[key] !== undefined) {
        body[key] = payload[key];
      }
    }

    // Update WooCommerce customer data using secure Basic Auth
    const updated = await updateCustomer(uid, body);

    // TODO: Update WordPress user email_marketing_optin if provided
    // This would require a separate WordPress API client
    if (payload.email_marketing_optin !== undefined) {
      console.warn("WordPress email_marketing_optin update not yet implemented in secure client");
    }
    return NextResponse.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Server error";
    return new NextResponse(message, { status: 500 });
  }
}
