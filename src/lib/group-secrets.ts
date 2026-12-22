import "server-only";
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

function derive(purpose: string) {
  const key = process.env.GROUP_ENCRYPTION_KEY;
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) throw new Error("Missing encryption key");
  return Buffer.from(hkdfSync(
    "sha256", Buffer.from(key, "hex"), "ganeshare-v1", purpose, 32,
  ));
}

function seal(purpose: "account" | "refund" | "qris" | "proof", context: string[], fields: Record<string, string> | Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive(purpose), iv);
  cipher.setAAD(Buffer.from(JSON.stringify(context)));
  const encrypted = Buffer.concat([
    cipher.update(Buffer.isBuffer(fields) ? fields : Buffer.from(JSON.stringify(fields))), cipher.final(),
  ]);
  return "v1:" + Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}

export function sealQris(payload: string) {
  return seal("qris", ["merchant"], { payload });
}

export function sealProof(id: string, image: Buffer) {
  return seal("proof", [id], image);
}

export function openProof(id: string, value: string) {
  return open("proof", [id], value);
}

function open(purpose: "qris" | "proof" | "refund", context: string[], value: string) {
  if (!value.startsWith("v1:")) throw new Error("Format tidak didukung");
  const bytes = Buffer.from(value.slice(3), "base64");
  const cipher = createDecipheriv("aes-256-gcm", derive(purpose), bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from(JSON.stringify(context)));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]);
}

export function openQris(value: string): string {
  const decoded = open("qris", ["merchant"], value);
  return JSON.parse(decoded.toString("utf8")).payload;
}

export function sealBank(userId: string, bookingId: string, bank: string, holder: string, number: string) {
  return seal("refund", [userId, bookingId], { bank, holder, number });
}

export function openDestination(userId: string, value: string): { bank: string; holder: string; number: string } {
  return JSON.parse(open("refund", [userId, "profile"], value).toString("utf8"));
}

export function openRefund(owner: string, booking: string, value: string) {
  const { bank, holder, number } = JSON.parse(open("refund", [owner, booking], value).toString("utf8"));
  if (typeof bank !== "string" || typeof holder !== "string" || typeof number !== "string" ||
      !bank.trim() || !holder.trim() || !/^\d{5,30}$/.test(number)) throw new Error("Rekening tidak valid");
  return { bank, holder, number };
}

export function sealAccount(id: string, provider: string, email: string, password: string) {
  return {
    sealed_account: seal("account", [id, provider], { email, password }),
    account_tag: createHmac("sha256", derive("dedup"))
      .update(JSON.stringify([provider, email.toLowerCase()])).digest("hex"),
  };
}
