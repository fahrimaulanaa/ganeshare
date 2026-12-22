import sharp from "sharp";

export async function normalizeAvatar(file: File) {
  if (!file.size || file.size > 2 * 1024 * 1024) throw new Error("Ukuran foto tidak valid");
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 20_000_000, failOn: "warning" });
  const meta = await image.metadata();
  if (!["jpeg", "png", "webp"].includes(meta.format) || (meta.pages ?? 1) !== 1) throw new Error("Format foto tidak valid");
  const bytes = await image.rotate().resize(192, 192, { fit: "cover" }).flatten({ background: "#ffffff" })
    .jpeg({ quality: 84 }).toBuffer();
  return bytes.toString("base64");
}
