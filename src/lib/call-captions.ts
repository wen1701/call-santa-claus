/** The toolkit emits its full history, including partial revisions and old turns. */
export type CaptionItem = {
  uid: string; turn_id: number; stream_id: number; text: string; status: number; metadata?: unknown;
};
export type CallCaptions = { agent: CaptionItem | null; user: CaptionItem | null };
export class CallCaptionTracker {
  private blocked = new Set<number>();
  private current: CallCaptions = { agent: null, user: null };
  constructor(private agentUid: string) {}
  isInterrupted(turn: number) { return this.blocked.has(turn); }
  interrupt(turn: number): CallCaptions {
    this.blocked.add(turn);
    if (this.current.agent?.turn_id === turn) {
      this.current = { ...this.current, agent: { ...this.current.agent, status: 2 } };
    }
    return this.current;
  }
  update(items: readonly CaptionItem[]): CallCaptions {
    // Copy primitives: the SDK mutates history objects in place between callbacks.
    for (const item of items) {
      const metadata = item.metadata && typeof item.metadata === 'object' ? item.metadata as Record<string, unknown> : undefined;
      // WORD-mode control replies can have outer uid=0 while metadata retains the speaker.
      const side = metadata?.object === 'user.transcription' ? 'user'
        : metadata?.object === 'assistant.transcription' || String(metadata?.uid) === this.agentUid || String(item.uid) === this.agentUid ? 'agent' : 'user';
      const previous = this.current[side];
      // Toolkit TEXT items use END even for ASR partials; final lives in metadata.
      const final = item.metadata && typeof item.metadata === 'object' && 'final' in item.metadata ? item.metadata.final : undefined;
      const status = side === 'user' && typeof final === 'boolean' ? (final ? 1 : 0) : item.status;
      if (previous && (item.turn_id < previous.turn_id ||
        (item.turn_id === previous.turn_id && item.stream_id < previous.stream_id))) continue;
      if (side === 'agent' && (item.status === 2 || this.blocked.has(item.turn_id))) {
        this.interrupt(item.turn_id);
        continue; // Never reveal an unspoken tail from an interrupted final update.
      }
      if (!item.text.trim()) continue;
      // A late partial must not replace an already final user transcript.
      if (side === 'user' && previous?.turn_id === item.turn_id &&
        previous.stream_id === item.stream_id && previous.status === 1 && status === 0) continue;
      this.current = { ...this.current, [side]: {
        uid: side === 'agent' ? this.agentUid : String(item.uid), turn_id: item.turn_id, stream_id: item.stream_id,
        text: item.text, status,
      } };
    }
    return this.current;
  }
}
