import 'server-only';

const MAX_BYTES = 48 * 1024;
const limits = new Map<string, { count: number; until: number }>();

// Short-lived, per-process throttles for the single website instance.
export function tooManyRequests(request: Request, scope: string, max: number) {
  const now = Date.now();
  const client = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local';
  const key = scope + ':' + client;
  const entry = limits.get(key);
  if (entry && entry.until > now) return ++entry.count > max;
  for (const [id, value] of limits) if (value.until <= now) limits.delete(id);
  if (limits.size >= 10000) return true;
  limits.set(key, { count: 1, until: now + 60_000 });
  return false;
}

export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.body || request.headers.get('content-type')?.split(';')[0] !== 'application/json') return null;
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return null;
  const reader = request.body.getReader();
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}
