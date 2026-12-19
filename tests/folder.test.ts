import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeFolder, trimSticker } from "../src/lib/folder";

test("폴더 꾸미기: 값이 없거나 이상하면 기본 파란 폴더", () => {
  const plain = { color: "blue", face: "none", accessory: "none", sticker: "" };
  assert.deepEqual(normalizeFolder(undefined), plain);
  assert.deepEqual(normalizeFolder("x"), plain);
  assert.deepEqual(normalizeFolder({ color: "toString", face: 3, accessory: "hat", sticker: 7 }), plain);
});

test("폴더 꾸미기: 올바른 값은 유지하고 스티커는 2글자까지, 이모지는 통째로", () => {
  assert.deepEqual(normalizeFolder({ color: "pink", face: "wink", accessory: "bow", sticker: " ✨ " }), { color: "pink", face: "wink", accessory: "bow", sticker: "✨" });
  assert.equal(trimSticker("👨‍👩‍👧📚🌷"), "👨‍👩‍👧📚");
  assert.equal(trimSticker("가나다"), "가나");
});

test("폴더 사진: 앱에서 만든 data URL만 받고, 바깥 주소나 너무 큰 값은 버린다", () => {
  const ok = "data:image/jpeg;base64,AAAA";
  assert.equal(normalizeFolder({ photo: ok }).photo, ok);
  for (const bad of ["https://example.com/a.jpg", "javascript:alert(1)", "data:text/html;base64,AAAA", "data:image/jpeg;base64," + "A".repeat(200_001), 5]) {
    assert.equal(normalizeFolder({ photo: bad }).photo, undefined);
  }
});
