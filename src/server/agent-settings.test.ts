import { describe, expect, it } from 'vitest';
import { Agent, AgoraClient, Area } from 'agora-agents';
import { agentSettings } from './agent-settings';
describe('optional operator tuning', () => {
  it('leaves timing and generation tuning to SDK/provider defaults when unset', () => {
    expect(agentSettings({})).toEqual({ turns: {}, history: {}, llmParams: {} });
  });
  it.each([{ VAD_END_SILENCE_MS: 'NaN' }, { VAD_INTERRUPT_MS: '-1' }, { LLM_TEMPERATURE: '5' }, { LLM_MAX_TOKENS: '1.5' }])('rejects invalid settings without disclosing their values', env => {
    expect(() => agentSettings(env)).toThrow(/Invalid .* configuration/);
  });
  it('serializes explicit operator VAD settings through the installed SDK', () => {
    const s = agentSettings({ VAD_END_SILENCE_MS: '900', VAD_INTERRUPT_MS: '400' });
    const agent = new Agent({ client: new AgoraClient({ area: Area.US, appId: 'example', appCertificate: 'example' }), ...s.turns });
    const p = agent.toProperties({ channel: 'example', agentUid: '1', remoteUids: ['2'], token: 'example', allowMissingVendorCategories: new Set(['asr', 'llm', 'tts']) });
    expect(p).toHaveProperty('turn_detection.config.end_of_speech.vad_config.silence_duration_ms', 900);
    expect(p).toHaveProperty('turn_detection.config.start_of_speech.vad_config.interrupt_duration_ms', 400);
  });
});
