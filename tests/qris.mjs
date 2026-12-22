import assert from "node:assert/strict";
import test from "node:test";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { dynamicQris, paymentQr } from "../src/lib/qris.ts";

const fixture = "00020101021151440014ID.CO.QRIS.WWW0215ID00000000000000303UMI5204581253033605802ID5909TEST SHOP6007BANDUNG630476FC";
const five = "00020101021251440014ID.CO.QRIS.WWW0215ID00000000000000303UMI520458125303360540155802ID5909TEST SHOP6007BANDUNG6304365B";

test("Nominal satu digit dan checksum QRIS", () => {
  assert.equal(dynamicQris(fixture, 5).payload, five);
});

test("Tolak QR rusak, QR dinamis dan nominal tidak valid", () => {
  for (const invalid of ["", fixture.replace("SHOP", "STOP"), five]) {
    assert.throws(() => dynamicQris(invalid, 52000));
  }
  for (const invalid of [0, -1, 0.5, NaN, 10000001, "52000"]) {
    assert.throws(() => dynamicQris(fixture, invalid));
  }
});

test("Baca ulang PNG dan cocokkan tag nominal dengan harga booking", async () => {
  const source = process.env.QRIS_STATIC_PAYLOAD || fixture;
  for (const [amount, tag] of [[5,"54015"], [52000,"540552000"], [10000000,"540810000000"]]) {
    const { image } = await paymentQr(source, amount);
    const png = PNG.sync.read(Buffer.from(image.split(",")[1], "base64"));
    const qr = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    assert.ok(qr && qr.data === dynamicQris(source, amount).payload);
    assert.ok(qr.data.includes("5303360" + tag + "5802ID"));
  }
});
