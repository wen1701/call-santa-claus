/** Output recovery only: a quiet child must never trigger a reply timeout. */
export class CallWatchdog {
  private connectedAt: number | null = null;
  private heardAudio = false;
  private blockedAt: number | null = null;
  private pending: { turn: number; since: number } | null = null;
  private lastUserKey = '';
  private partial: { key: string; since: number } | null = null;
  private pausedAt: number | null = null;
  pause(now: number) { this.pausedAt ??= now; }
  resume(now: number) {
    if (this.pausedAt === null) return;
    const elapsed = now - this.pausedAt; this.pausedAt = null;
    if (this.connectedAt !== null) this.connectedAt += elapsed;
    if (this.pending) this.pending.since += elapsed;
    if (this.partial) this.partial.since += elapsed;
  }
  connected(now: number) { this.connectedAt ??= now; }
  playbackBlocked(now: number) { this.blockedAt ??= now; }
  playbackResumed(now: number) {
    this.blockedAt = null;
    if (!this.heardAudio && this.connectedAt !== null) this.connectedAt = now;
    if (this.pending) this.pending.since = now;
  }
  userTurn(turn: number, stream: number, final: boolean, now: number, revision = '') {
    const key = `${turn}:${stream}`;
    if (!final) {
      this.pending = null;
      const partialKey = `${key}:${revision}`;
      if (this.partial?.key !== partialKey) this.partial = { key: partialKey, since: now };
      return;
    }
    this.partial = null;
    if (key === this.lastUserKey) return;
    this.lastUserKey = key;
    this.pending = { turn, since: now };
  }
  audio(agentTurn?: number) {
    if (this.blockedAt !== null) return;
    this.heardAudio = true;
    this.partial = null;
    if (this.pending && agentTurn !== undefined && agentTurn >= this.pending.turn) this.pending = null;
  }
  interrupted(turn: number) { if (this.pending && this.pending.turn <= turn) this.pending = null; }
  check(now: number): 'playback' | 'first_audio' | 'reply' | 'slow_reply' | null {
    if (this.blockedAt !== null) return now - this.blockedAt >= 60_000 ? 'playback' : null;
    if (this.pausedAt !== null) return null;
    if (this.partial && now - this.partial.since >= 45_000) return 'reply';
    if (this.partial && now - this.partial.since >= 15_000) return 'slow_reply';
    if (this.connectedAt !== null && !this.heardAudio && now - this.connectedAt >= 25_000) return 'first_audio';
    if (this.pending && now - this.pending.since >= 45_000) return 'reply';
    if (this.pending && now - this.pending.since >= 15_000) return 'slow_reply';
    return null;
  }
}
