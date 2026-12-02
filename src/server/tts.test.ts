import { describe, expect, it } from 'vitest';
import { characterTts, type TtsSecrets } from './tts';
const configured = { ELEVENLABS_API_KEY: 'test-only-key', SANTA_VOICE_ID: 'example-santa', ELSA_VOICE_ID: 'example-elsa', MRS_VOICE_ID: 'example-mrs', COMET_VOICE_ID: 'example-comet' };
describe('operator-owned voice selection', () => {
  it.each([['santa', 'example-santa'], ['elsa', 'example-elsa'], ['mrs-claus', 'example-mrs'], ['comet', 'example-comet']] as const)('uses configured %s voice', (character, id) => {
    expect(characterTts(configured, character).toConfig()).toMatchObject({ vendor: 'elevenlabs', params: { voice_id: id, sample_rate: 24000 } });
  });
  it('rejects missing credentials and blank voice selection', () => {
    expect(() => characterTts({}, 'santa')).toThrow('not configured');
    expect(() => characterTts({ ...configured, SANTA_VOICE_ID: ' ' }, 'santa')).toThrow('not configured');
    expect(() => characterTts({ ...configured, ELSA_VOICE_ID: undefined }, 'elsa')).toThrow('not configured');
    expect(() => characterTts({ ...configured, MRS_VOICE_ID: undefined }, 'mrs-claus')).toThrow('not configured');
  });
  it('supports explicitly configured managed MiniMax voices', () => {
    expect(characterTts({ TTS_PROVIDER: 'minimax', SANTA_VOICE_ID: 'example-voice' }, 'santa').toConfig()).toMatchObject({ vendor: 'minimax', params: { voice_setting: { voice_id: 'example-voice' } } });
  });
  it('does not silently accept an unsupported provider or model', () => {
    expect(() => characterTts({ TTS_PROVIDER: 'unknown' } as unknown as TtsSecrets, 'santa')).toThrow('Unsupported TTS');
    expect(() => characterTts({ TTS_PROVIDER: 'minimax', TTS_MODEL: 'unknown', SANTA_VOICE_ID: 'example' }, 'santa')).toThrow('Unsupported managed model');
  });
});
