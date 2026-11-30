/** Read-only provider budget check before creating any paid video session.
 * This example requires positive prepaid capacity; adapt for your own billing plan. */
export async function liveAvatarReadiness(apiKey: string, fetcher: typeof fetch = fetch): Promise<'ready' | 'credits' | 'unavailable'> {
  try {
    const response = await fetcher('https://api.liveavatar.com/v1/users/credits', {
      headers: { 'X-API-KEY': apiKey }, signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return 'unavailable';
    const body = await response.json() as { data?: { credits_left?: unknown } };
    const raw = body.data?.credits_left;
    if ((typeof raw !== 'string' && typeof raw !== 'number') || String(raw).trim() === '') return 'unavailable';
    const credits = Number(raw);
    if (!Number.isFinite(credits)) return 'unavailable';
    // LITE requires enough credits for at least one minute. This is not a reservation.
    return credits >= 1 ? 'ready' : 'credits';
  } catch { return 'unavailable'; }
}
