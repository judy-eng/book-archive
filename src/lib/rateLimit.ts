// IP당 분당 요청 수 제한. 서버 메모리에 두는 간단한 방식이라 서버 인스턴스마다 따로 세고, 재시작하면 초기화된다.
export function createRateLimiter(limit = 10, windowMs = 60_000) {
  const hits = new Map<string, number[]>();

  /** 허용하면 0, 막으면 다시 시도할 수 있을 때까지 남은 초를 돌려준다 */
  return function check(key: string, now = Date.now()): number {
    if (hits.size > 5000) {
      for (const [k, times] of hits) if (times[times.length - 1] <= now - windowMs) hits.delete(k);
    }
    const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return Math.ceil((recent[0] + windowMs - now) / 1000);
    }
    recent.push(now);
    hits.set(key, recent);
    return 0;
  };
}

export function clientIp(headers: Headers): string {
  // Vercel은 x-forwarded-for를 실제 접속 IP로 덮어써서 넘겨준다
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || headers.get("x-real-ip") || "unknown";
}

/** 한도를 넘었으면 429 응답, 아니면 null */
export function limitResponse(check: ReturnType<typeof createRateLimiter>, req: Request): Response | null {
  const wait = check(clientIp(req.headers));
  if (wait === 0) return null;
  return Response.json(
    { error: `요청이 너무 많아요. ${wait}초 뒤에 다시 시도해주세요.` },
    { status: 429, headers: { "Retry-After": String(wait) } },
  );
}
