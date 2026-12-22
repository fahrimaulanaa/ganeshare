import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { normalizeAvatar } from "../src/lib/avatar.ts";
import { isStudentEmail, validUsername, validatePassword } from "../src/lib/auth.ts";

test("Username, email ITB, dan konfirmasi password", () => {
  assert.ok(validUsername("ganesha_24"));
  for (const value of ["a", "a b", "x".repeat(25), "@name", null]) assert.ok(!validUsername(value));
  assert.ok(isStudentEmail("nama@mahasiswa.itb.ac.id"));
  assert.ok(!isStudentEmail("nama@mahasiswa.itb.ac.id.example.org"));
  const form = new FormData();
  form.set("password", "123456789012");
  assert.ok(validatePassword(form).error);
  form.set("confirmPassword", "123456789012");
  assert.ok(validatePassword(form).password);
  form.set("password", "short");
  form.set("confirmPassword", "short");
  assert.ok(validatePassword(form).error);
});

test("Foto dipotong menjadi JPEG tanpa metadata dan menolak berkas tidak valid", async () => {
  for (const format of ["png", "jpeg", "webp"]) {
    const bytes = await sharp({ create: { width: 400, height: 240, channels: 3, background: "blue" } })
      .withMetadata().toFormat(format).toBuffer();
    const avatar = await normalizeAvatar(new File([bytes], "photo"));
    const meta = await sharp(Buffer.from(avatar, "base64")).metadata();
    assert.deepEqual([meta.width, meta.height, meta.format, meta.exif], [192, 192, "jpeg", undefined]);
  }
  await assert.rejects(normalizeAvatar(new File(["invalid"], "photo.jpg")));
  await assert.rejects(normalizeAvatar(new File([Buffer.alloc(2097153)], "large.jpg")));
});
