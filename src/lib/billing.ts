/** Never charge disconnected time beyond the heartbeat grace, nor beyond the agreed call cap. */
export function billedSeconds(
  connected: number | undefined,
  lastSeen: number,
  ended: number,
  maxSeconds: number,
) {
  if (connected === undefined) return 0;
  return Math.max(
    0,
    Math.min(
      maxSeconds,
      Math.ceil((Math.min(ended, lastSeen + 8000) - connected) / 1000),
    ),
  );
}
