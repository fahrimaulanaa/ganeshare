import QRCode from "qrcode";

export const QRIS_LIMIT = 10_000_000;

// CRC-16/CCITT-FALSE covers all fields through the CRC header (6304).
function checksum(value: string) {
  let crc = 0xffff;
  for (const byte of Buffer.from(value, "utf8")) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// This merchant uses printable ASCII, so character and byte lengths coincide.
export function dynamicQris(source: string, amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > QRIS_LIMIT) {
    throw new Error("Nominal QRIS tidak valid");
  }
  if (!/^[ -~]+$/.test(source) || !source.endsWith("6304" + checksum(source.slice(0, -4)))) {
    throw new Error("Checksum QRIS tidak valid");
  }
  const fields = new Map<string, string>();
  for (let i = 0; i < source.length;) {
    const header = source.slice(i, i + 4);
    const tag = header.slice(0, 2);
    const size = Number(header.slice(2));
    if (!/^\d{4}$/.test(header) || !size || fields.has(tag) || i + 4 + size > source.length) {
      throw new Error("Struktur QRIS tidak valid");
    }
    fields.set(tag, source.slice(i + 4, i + 4 + size));
    i += 4 + size;
  }
  const merchant = fields.get("59");
  if (!source.startsWith("000201010211") || fields.get("01") !== "11" ||
      fields.get("53") !== "360" || fields.get("58") !== "ID" ||
      !fields.get("51")?.startsWith("0014ID.CO.QRIS.WWW") ||
      !merchant?.trim() || !fields.get("60") || !fields.has("63") ||
      ["54", "55", "56", "57"].some(tag => fields.has(tag))) {
    throw new Error("QRIS statis tidak didukung");
  }
  fields.set("01", "12");
  let payload = "";
  const nominal = String(amount);
  for (const [tag, value] of fields) {
    if (tag === "63") continue;
    payload += tag + String(value.length).padStart(2, "0") + value;
    if (tag === "53") payload += "54" + String(nominal.length).padStart(2, "0") + nominal;
  }
  payload += "6304";
  return { merchant, payload: payload + checksum(payload) };
}

export async function paymentQr(source: string, amount: number) {
  const { merchant, payload } = dynamicQris(source, amount);
  const image = await QRCode.toDataURL(payload, {
    type: "image/png", scale: 10, margin: 4, errorCorrectionLevel: "M",
  });
  return { merchant, image };
}
