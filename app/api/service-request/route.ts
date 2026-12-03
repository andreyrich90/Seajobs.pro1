import { NextResponse } from "next/server";

export const runtime = "nodejs";

// The CV-distribution request form posted here. The service was closed on
// 3 December 2026 and its page removed, so the route refuses every request
// rather than taking an order nobody will fulfil. The orders already taken stay
// in `service_requests` and on /admin/service-requests; payments for them are
// still settled by `api/billing/buymeacoffee`.

export async function POST() {
  return NextResponse.json({ error: "SERVICE_CLOSED" }, { status: 410 });
}
