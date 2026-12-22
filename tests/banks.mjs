import test from "node:test";
import assert from "node:assert/strict";
import { banks, findBank, searchBanks } from "../src/app/profile/banks.ts";

test("Pencarian nama dan kode bank", () => {
  assert.deepEqual(searchBanks("  bCa ").map(([name]) => name), ["BCA", "blu by BCA Digital", "BCA Syariah"]);
  assert.equal(findBank("BTN Syariah")[1], "405");
  assert.equal(findBank("Jenius")[1], "213");
  assert.equal(findBank("Bank Rakyat Indonesia")[1], "002");
  assert.equal(searchBanks("022").length, 2);
  assert.equal(searchBanks("").length, 127);
  assert.deepEqual(searchBanks("014"), [["BCA", "014"]]);
  assert.deepEqual(searchBanks("lainnya"), []);
  assert.equal(findBank("Bank BCA")[0], "BCA");
  for (const [name, code] of Object.entries(banks)) {
    assert.equal(findBank(name)[1], code);
    assert.match(code, /^\d{3}$/);
    assert.ok(searchBanks(code).some(([candidate]) => candidate === name));
  }
});
