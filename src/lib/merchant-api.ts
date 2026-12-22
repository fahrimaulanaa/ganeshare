import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const failure = (status: number) => Response.json({ success: false, status: "rejected" },
  { status, headers: { "Cache-Control": "no-store" } });

async function body(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "", length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 4096) { await reader.cancel(); return null; }
    text += decoder.decode(value, { stream: true });
  }
  const data = JSON.parse(text + decoder.decode());
  return data && typeof data === "object" && !Array.isArray(data) ? data : null;
}

export async function merchant(request: Request, op: "pair" | "check" | "revoke" | "event") {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return failure(503);
  const bearer = request.headers.get("authorization")?.match(/^Bearer ([\w-]{43})$/)?.[1];
  if (op !== "pair" && !bearer) return failure(401);
  const token = op === "pair" ? randomBytes(32).toString("base64url") : bearer!;
  let payload = {};
  if (op === "event" || op === "pair") {
    const input = await body(request).catch(() => null);
    if (!input) return failure(400);
    if (op === "pair") {
      if (typeof input.code !== "string" || !/^[a-f0-9]{32}$/i.test(input.code) ||
          typeof input.name !== "string" || !input.name.trim() || input.name.length > 100) return failure(400);
      payload = { digest: digest(input.code.toLowerCase()), name: input.name.trim() };
    } else {
      const sent = request.headers.get("x-sent-at") ?? "";
      const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/;
      if (!iso.test(sent) || !(Math.abs(Date.parse(sent) - Date.now()) <= 300000)) return failure(422);
      if (Object.keys(input).some(k => !["event_id","device_id","amount","notification_at","provider","currency","reference_id"].includes(k)) ||
          typeof input.device_id !== "string" || !uuid.test(input.device_id) ||
          typeof input.event_id !== "string" || !uuid.test(input.event_id) ||
          request.headers.get("idempotency-key") !== input.event_id ||
          input.currency !== "IDR" || input.provider !== "gopay_merchant" || input.reference_id !== null ||
          !Number.isSafeInteger(input.amount) || input.amount < 1 ||
          typeof input.notification_at !== "string" || !iso.test(input.notification_at) ||
          !Number.isFinite(Date.parse(input.notification_at))) return failure(422);
      payload = input;
    }
  }
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.rpc("merchant_device", { op, secret: digest(token), payload });
    if (error || !data) return failure(503);
    if (data.error) return failure(data.error);
    if (op === "check" || op === "revoke") return new Response(null, { status: 204 });
    return Response.json(op === "pair" ? { device_id: data.device_id, token } :
      { success: true, status: data.status, message: "Sinyal pembayaran dicatat" },
      { headers: { "Cache-Control": "no-store" } });
  } catch { return failure(503); }
}
