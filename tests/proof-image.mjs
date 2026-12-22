import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { normalizeProof } from "../src/lib/proof-image.ts";

for (const format of ["jpeg", "png", "webp"]) {
  test(format + " resized without metadata", async () => {
    const source = await sharp({ create: { width: 2000, height: 500, channels: 3, background: "#eef" } })
      .withMetadata().toFormat(format).toBuffer();
    const result = await sharp(await normalizeProof(source)).metadata();
    assert.equal(result.format, "webp");
    assert.equal(result.width, 1800);
    assert.equal(result.exif, undefined);
  });
}
test("rejects SVG and truncated images", async () => {
  await assert.rejects(normalizeProof(Buffer.from("<svg/>")));
  await assert.rejects(normalizeProof(Buffer.from("ffd8ff", "hex")));
});
