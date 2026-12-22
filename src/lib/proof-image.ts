import sharp from "sharp";

export async function normalizeProof(file: Buffer) {
  const png = file.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"));
  const jpeg = file.subarray(0,3).equals(Buffer.from("ffd8ff","hex"));
  const webp = file.toString("ascii",0,4) === "RIFF" && file.toString("ascii",8,12) === "WEBP";
  if (!png && !jpeg && !webp) throw new Error("Format gambar tidak valid");
  const image = sharp(file, { limitInputPixels: 24_000_000, failOn: "warning" });
  const meta = await image.metadata();
  if (!["jpeg","png","webp"].includes(meta.format) || (meta.pages ?? 1) > 1) {
    throw new Error("Gunakan satu gambar");
  }
  const result = await image.rotate().resize(1800,1800,{ fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#fff" }).webp({ quality: 86 }).toBuffer();
  if (result.length > 890000) throw new Error("Gambar terlalu besar");
  return result;
}
