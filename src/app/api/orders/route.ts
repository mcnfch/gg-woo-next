import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, getSessionUserIdFromCookie } from "@/lib/session";
import { getCustomerOrders } from "@/lib/woocommerce";
import { WooOrder, WooLineItem } from "@/lib/woocommerce/types";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(COOKIE_NAME)?.value;
    const uid = getSessionUserIdFromCookie(token);
    if (!uid) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get orders for the specific user from WooCommerce using secure Basic Auth
    const orders = await getCustomerOrders(uid, {
      per_page: 20,
      orderby: 'date',
      order: 'desc'
    });

    // Transform orders to include line items and formatted data
    const enrichedOrders = orders.map((order: WooOrder) => ({
      id: order.id,
      status: order.status,
      total: order.total,
      currency: order.currency,
      date_created: order.date_created,
      billing: order.billing,
      shipping: order.shipping,
      line_items: order.line_items?.map((item: WooLineItem) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        total: item.total
      })) || []
    }));

    return NextResponse.json(enrichedOrders);
  } catch (error: unknown) {
    console.error('Orders API error:', error);

    // If it's a WooCommerce API error, return empty array to prevent UI breaking
    if (error instanceof Error && error.message.includes('WooCommerce API')) {
      console.warn('WooCommerce API failed, returning empty orders array');
      return NextResponse.json([]);
    }

    const message = error instanceof Error ? error.message : "Server error";
    return new NextResponse(message, { status: 500 });
  }
}
