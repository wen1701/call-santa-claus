import { describe, expect, it } from 'vitest';
import { CallCaptionTracker, type CaptionItem } from './call-captions';
const item = (text: string, extra: Partial<CaptionItem> = {}): CaptionItem => ({ uid: '123456', turn_id: 1, stream_id: 1, text, status: 0, ...extra });
describe('call captions', () => {
  it('replaces ASR partials, keeps both speakers, and ignores late partials after final', () => {
    const tracker = new CallCaptionTracker('123456');
    const agent = item('Hello');
    tracker.update([agent, item('I wan', { uid: '7' })]);
    expect(tracker.update([agent, item('I want a story.', { uid: '7', status: 1 })]).user?.text).toBe('I want a story.');
    const result = tracker.update([agent, item('I wan', { uid: '7' })]);
    expect(result.user?.text).toBe('I want a story.');
    expect(result.agent?.text).toBe('Hello');
  });
  it('uses the WORD metadata speaker for a control reply, not the SDK placeholder uid', () => {
    const tracker = new CallCaptionTracker('123456');
    const result = tracker.update([item('Goodbye, my friend!', { uid: '0', status: 1, metadata: { uid: '123456', words: [] } })]);
    expect(result.agent).toMatchObject({ uid: '123456', text: 'Goodbye, my friend!', status: 1 });
    expect(result.user).toBeNull();
    expect(tracker.update([item('Wait!', { uid: '0', turn_id: 2, metadata: { object: 'user.transcription', final: false } })]).user?.status).toBe(0);
  });
  it('reads ASR final from metadata instead of the toolkit END status', () => {
    const tracker = new CallCaptionTracker('123456');
    expect(tracker.update([item('I wan', { uid: '7', status: 1, metadata: { final: false } })]).user?.status).toBe(0);
    expect(tracker.update([item('I want a story.', { uid: '7', status: 1, metadata: { final: true } })]).user?.status).toBe(1);
    expect(tracker.update([item('I wan', { uid: '7', status: 1, metadata: { final: false } })]).user?.text).toBe('I want a story.');
  });
  it('freezes spoken words before an interrupted SDK object mutates to the complete reply', () => {
    const tracker = new CallCaptionTracker('123456');
    const agent = item('Once upon');
    tracker.update([agent]);
    agent.text = 'Once upon a time, an entire unheard story.';
    agent.status = 2;
    expect(tracker.update([agent]).agent).toMatchObject({ text: 'Once upon', status: 2 });
    expect(tracker.update([item(agent.text, { status: 1 })]).agent?.text).toBe('Once upon');
  });
  it('blocks a turn interrupted before its first caption and accepts the next turn', () => {
    const tracker = new CallCaptionTracker('123456');
    tracker.interrupt(1);
    expect(tracker.update([item('Unheard')]).agent).toBeNull();
    tracker.update([item('Yellow.', { turn_id: 2, status: 1 })]);
    expect(tracker.update([item('Stale')]).agent?.text).toBe('Yellow.');
  });
});
