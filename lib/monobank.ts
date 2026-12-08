// monobank acquiring ("plata by mono"): the seafarer subscription's checkout.
// Server only — it carries the merchant token (MONO_TOKEN, set in Vercel as a
// sensitive variable, never in the code or the browser).
//
//   createInvoice()  POST /api/merchant/invoice/create → { invoiceId, pageUrl }
//   invoiceStatus()  GET  /api/merchant/invoice/status — the authoritative state
//   verifyMonoSign() the webhook's X-Sign: an ECDSA (SHA-256) signature of the
//                    raw body under monobank's public key, which is fetched from
//                    /api/merchant/pubkey and cached for the life of the
//                    function instance (refetched once when a check fails, in
//                    case the bank rotated it).
//
// The webhook body is only a hint: settling always re-reads the invoice with
// invoiceStatus(), because deliveries can arrive out of order and the status
// endpoint is what the bank itself stands behind.

import { createVerify } from "crypto";

const API = "https://api.monobank.ua";

export function monoConfigured(): boolean {
  return !!process.env.MONO_TOKEN;
}

export type MonoStatus = "created" | "processing" | "hold" | "success" | "failure" | "reversed" | "expired";

export type MonoInvoice = {
  invoiceId: string;
  status: MonoStatus;
  amount: number;        // minor units
  ccy: number;           // ISO 4217 numeric
  finalAmount?: number;  // after refunds
  reference?: string;
  modifiedDate?: string;
  failureReason?: string;
  paymentInfo?: { maskedPan?: string; paymentMethod?: string; country?: string; fee?: number } | null;
};

export type MonoError = { ok: false; status: number; error: string };

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ ok: true; data: T } | MonoError> {
  const token = process.env.MONO_TOKEN;
  if (!token) return { ok: false, status: 503, error: "MONO_TOKEN is not set" };
  try {
    const res = await fetch(`${API}${path}`, {
      method: init.method ?? "GET",
      headers: { "X-Token": token, ...(init.body ? { "Content-Type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const text = await res.text();
    let data: unknown = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) {
      const d = data as { errText?: string; errCode?: string } | string | null;
      const msg = typeof d === "string" ? d : d?.errText || d?.errCode || `HTTP ${res.status}`;
      return { ok: false, status: res.status, error: String(msg).slice(0, 300) };
    }
    return { ok: true, data: data as T };
  } catch (e) {
    return { ok: false, status: 502, error: e instanceof Error ? e.message : "network error" };
  }
}

export async function createInvoice(opts: {
  amount: number;         // minor units
  ccy: number;
  reference: string;      // our seafarer_subscriptions.id
  destination: string;    // shown to the payer and on the statement
  redirectUrl: string;
  webHookUrl: string;
  validitySec?: number;
}) {
  return call<{ invoiceId: string; pageUrl: string }>("/api/merchant/invoice/create", {
    method: "POST",
    body: {
      amount: opts.amount,
      ccy: opts.ccy,
      merchantPaymInfo: { reference: opts.reference, destination: opts.destination },
      redirectUrl: opts.redirectUrl,
      webHookUrl: opts.webHookUrl,
      validity: opts.validitySec ?? 24 * 3600,
      paymentType: "debit",
    },
  });
}

export async function invoiceStatus(invoiceId: string) {
  return call<MonoInvoice>(`/api/merchant/invoice/status?invoiceId=${encodeURIComponent(invoiceId)}`);
}

let pubKeyPem: string | null = null;

async function pubKey(force = false): Promise<string | null> {
  if (pubKeyPem && !force) return pubKeyPem;
  const r = await call<{ key: string }>("/api/merchant/pubkey");
  if (!r.ok || !r.data?.key) {
    console.error("[mono] pubkey", r.ok ? "empty" : r.error);
    return null;
  }
  pubKeyPem = Buffer.from(r.data.key, "base64").toString("utf8");
  return pubKeyPem;
}

function verifyWith(pem: string, raw: string, signB64: string): boolean {
  try {
    const v = createVerify("SHA256");
    v.update(raw);
    v.end();
    return v.verify(pem, Buffer.from(signB64, "base64"));
  } catch {
    return false;
  }
}

/** True when `signB64` (the X-Sign header) signs the raw body. */
export async function verifyMonoSign(raw: string, signB64: string | null): Promise<boolean> {
  if (!signB64) return false;
  const pem = await pubKey();
  if (!pem) return false;
  if (verifyWith(pem, raw, signB64)) return true;
  const fresh = await pubKey(true);
  return !!fresh && fresh !== pem && verifyWith(fresh, raw, signB64);
}

/** Test seam: the verification itself, with a given PEM. */
export const _verifyWith = verifyWith;

export type MonoStatementItem = {
  invoiceId: string;
  status: string;              // hold | processing | success | failure
  maskedPan?: string;
  date?: string | null;        // RFC-3339
  amount: number;              // minor units
  ccy: number;
  profitAmount?: number;       // what the bank credits after its fee, minor units
  reference?: string;          // our seafarer_subscriptions.id
  destination?: string;
  cancelList?: { amount: number; ccy: number; date?: string | null }[];
};

/**
 * The acquiring statement (GET /api/merchant/statement) between two instants:
 * every payment with the amount the bank credits after its fee. It does not
 * say when the money reaches the merchant's account — the bank pays out
 * separately, usually the next working day.
 */
export async function merchantStatement(from: Date, to: Date) {
  const q = `from=${Math.floor(from.getTime() / 1000)}&to=${Math.floor(to.getTime() / 1000)}`;
  return call<{ list: MonoStatementItem[] }>(`/api/merchant/statement?${q}`);
}
