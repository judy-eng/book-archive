import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIp, createRateLimiter, limitResponse } from "../src/lib/rateLimit";

test("요청 제한: 1분에 10번까지 허용하고 11번째는 막는다", () => {
  const check = createRateLimiter();
  for (let i = 0; i < 10; i++) assert.equal(check("a", 1000 + i), 0);
  assert.equal(check("a", 2000), 59);
});

test("요청 제한: 1분이 지나면 다시 되고, 막힌 요청은 횟수에 넣지 않는다", () => {
  const check = createRateLimiter();
  for (let i = 0; i < 10; i++) check("a", 0);
  for (let i = 0; i < 50; i++) assert.ok(check("a", 30_000) > 0);
  assert.equal(check("a", 60_000), 0);
});

test("요청 제한: IP마다 따로 센다", () => {
  const check = createRateLimiter();
  for (let i = 0; i < 10; i++) check("a", 0);
  assert.equal(check("b", 0), 0);
});

test("요청 제한: IP는 x-forwarded-for의 첫 값, 막을 때는 429와 Retry-After", async () => {
  assert.equal(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" })), "1.2.3.4");
  assert.equal(clientIp(new Headers()), "unknown");
  const check = createRateLimiter(1);
  const req = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4" } });
  assert.equal(limitResponse(check, req), null);
  const res = limitResponse(check, req)!;
  assert.equal(res.status, 429);
  assert.ok(Number(res.headers.get("Retry-After")) > 0);
  assert.match((await res.json()).error, /요청이 너무 많아요/);
});
