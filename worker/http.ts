export const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

export const clientIp = (req: Request) => req.headers.get("cf-connecting-ip") ?? "local";

/**
 * CSRF guard for state-changing requests: the browser always sends Origin on
 * cross-site POST/PUT/DELETE, so require it to match this host.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}

export async function readJson(req: Request): Promise<unknown> {
  if (!req.headers.get("content-type")?.includes("application/json")) return undefined;
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}
