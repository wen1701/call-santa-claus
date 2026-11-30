/** A time-limit goodbye must never cut into a child's turn or extend billing. */
export class CallFarewell {
  private requested = false;
  private cancelled = false;
  private baseline = 0;
  private heardTurn = -1;
  private lastBusy = 0;
  private input = '';
  userTurn(key: string) {
    if (key === this.input) return;
    this.input = key;
    if (this.requested) this.cancelled = true;
  }
  sample(now: number, agentAudible: boolean, childAudible: boolean, turn: number) {
    if (agentAudible || childAudible) this.lastBusy = now;
    if (childAudible && this.requested) this.cancelled = true;
    if (agentAudible && this.requested && turn > this.baseline) this.heardTurn = turn;
  }
  tick(s: { now: number; remaining: number; duration: number; phase: string; turn: number; final: boolean; heardGreeting: boolean; blocked: boolean; awaitingReply: boolean }): 'say-goodbye' | 'finish' | null {
    if (s.blocked || !['listening', 'silent'].includes(s.phase) || s.now - this.lastBusy < 1500) return null;
    if (!this.requested && !s.awaitingReply && s.heardGreeting && s.duration >= 45 && s.remaining <= 25 && s.remaining >= 8) {
      this.requested = true; this.baseline = s.turn;
      return 'say-goodbye';
    }
    if (this.requested && !this.cancelled && s.final && s.turn === this.heardTurn && s.turn > this.baseline) return 'finish';
    return null;
  }
  cancel() { if (this.requested) this.cancelled = true; }
}

// Instruction goes through the model so it uses the selected conversation language.
export const FAREWELL_INSTRUCTION = 'The call is ending. Please say goodbye in the conversation language.';
