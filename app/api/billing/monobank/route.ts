import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyMonoSign } from "@/lib/monobank";
import { settleMonoInvoice } from "@/lib/monoSettle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// monobank's webhook for subscription invoices (the `webHookUrl` the site sets
// on every invoice it opens, lib/monobank.ts).
//
// The X-Sign header must be an ECDSA signature of the raw body under the bank's
// public key — that check is the whole security boundary, since the URL is not
// a secret. A signed body is then only a hint: settleMonoInvoice re-reads the
// invoice from the bank and acts on that (lib/monoSettle.ts).
//
// Answers 200 to anything signed that it has handled or has nothing to do
// with, so the bank stops retrying; 5xx only when settling failed and a retry
// can help.

export async function POST(req: Request) {
  const raw = await req.text();
  const sign = req.headers.get("x-sign");
  if (!(await verifyMonoSign(raw, sign))) {
    console.warn("[mono] webhook with a bad or missing signature");
    return NextResponse.json({ ok: false, error: "bad signature" }, { status: 401 });
  }

  let invoiceId: string | null = null;
  try {
    const body = JSON.parse(raw) as { invoiceId?: unknown };
    invoiceId = typeof body.invoiceId === "string" ? body.invoiceId : null;
  } catch { /* falls through */ }
  if (!invoiceId) return NextResponse.json({ ok: true, ignored: "no invoiceId" });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, error: "Server not configured" }, { status: 503 });
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const r = await settleMonoInvoice(db, invoiceId);
  if (!r.ok) {
    console.error("[mono] settle", invoiceId, r.error);
    return NextResponse.json({ ok: false, error: r.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status: r.status, action: r.action });
}
