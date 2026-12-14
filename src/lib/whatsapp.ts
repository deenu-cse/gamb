import { ApiError } from "@/lib/api/client";

/** wa.me link that opens a chat with `number`, optionally with `text` typed in. */
export function waLink(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Display form: "+919876543210" → "+91 98765 43210", "+14155238886" → "+1 415 523 8886". */
export function formatPhone(e164: string): string {
  if (/^\+91\d{10}$/.test(e164)) return `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;
  if (/^\+1\d{10}$/.test(e164)) return `+1 ${e164.slice(2, 5)} ${e164.slice(5, 8)} ${e164.slice(8)}`;
  return e164;
}

/** A quick check before asking the server, which has the final say: 10 digits, or a country code and up to 15. */
export function looksLikePhone(input: string): boolean {
  return /^(\+|00)?\d{10,15}$/.test(input.trim().replace(/[\s().-]/g, ""));
}

export type WhatsAppProblem =
  | { reason: "not_joined"; number: string | null; joinCode: string | null }
  | { reason: "not_on_whatsapp" }
  | { reason: "window_closed"; number: string | null };

/** Why a code couldn't reach the number, from a WHATSAPP_NOT_REACHABLE answer. */
export function whatsappProblem(err: unknown): WhatsAppProblem | null {
  if (!(err instanceof ApiError) || err.code !== "WHATSAPP_NOT_REACHABLE") return null;
  const d = (err.details ?? {}) as { reason?: string; number?: string | null; joinCode?: string | null };
  if (d.reason === "not_joined") return { reason: "not_joined", number: d.number ?? null, joinCode: d.joinCode ?? null };
  if (d.reason === "not_on_whatsapp") return { reason: "not_on_whatsapp" };
  if (d.reason === "window_closed") return { reason: "window_closed", number: d.number ?? null };
  return null;
}

/** Seconds to wait, from a RATE_LIMITED answer that says. */
export function retryAfterSec(err: unknown): number | null {
  if (!(err instanceof ApiError) || err.code !== "RATE_LIMITED") return null;
  const s = (err.details as { retryAfterSec?: unknown } | undefined)?.retryAfterSec;
  return typeof s === "number" && s > 0 ? s : null;
}
