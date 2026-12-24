import "server-only";

const WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 15;

const buckets = new Map<string, number[]>();

export function checkAgentRateLimit(
  userId: string,
  now = Date.now()
): { allowed: boolean; retryAfterSec?: number } {
  const cutoff = now - WINDOW_MS;
  const timestamps = (buckets.get(userId) ?? []).filter((ts) => ts > cutoff);

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    buckets.set(userId, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  buckets.set(userId, timestamps);
  return { allowed: true };
}
