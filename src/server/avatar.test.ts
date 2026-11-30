import { describe, expect, it } from "vitest";
import { Agent, AgoraClient, Area, ElevenLabsTTS } from "agora-agents";
import { AGENT_UID, AVATAR_UID, callerUid, santaAvatar, santaVideoAvailable } from "./avatar";

const configured = { SANTA_VIDEO_ENABLED: "true", LIVEAVATAR_API_KEY: "test-avatar-key", SANTA_AVATAR_ID: "test-santa-id", SANTA_VOICE_ID: "test-voice-id", ELEVENLABS_API_KEY: "test-voice-key" };
describe("Santa video configuration", () => {
  it("requires explicit enablement and both providers before advertising video", () => {
    expect(santaVideoAvailable(configured)).toBe(true);
    for (const key of Object.keys(configured)) expect(santaVideoAvailable({ ...configured, [key]: "" })).toBe(false);
    expect(santaVideoAvailable({ ...configured, TTS_PROVIDER: "minimax" })).toBe(false);
    expect(() => santaAvatar({})).toThrow();
  });
  it("never assigns the caller a reserved media or control identity", () => {
    for (const n of [0, 123456, 123457, 999999, 2 ** 32 - 1]) {
      expect([AGENT_UID, AVATAR_UID]).not.toContain(callerUid(n));
      expect(Number(callerUid(n))).toBeGreaterThanOrEqual(1_000_000);
    }
  });
  it("serializes the installed SDK avatar API with 24 kHz TTS and separate media UID", () => {
    const agent = new Agent({ client: new AgoraClient({ area: Area.US, appId: "test", appCertificate: "test" }) })
      .withTts(new ElevenLabsTTS({ key: "test", modelId: "eleven_flash_v2_5", voiceId: "test", baseUrl: "wss://api.elevenlabs.io/v1", sampleRate: 24000 }))
      .withAvatar(santaAvatar(configured));
    const properties = agent.toProperties({ channel: "test", agentUid: AGENT_UID, remoteUids: ["2000000"], token: "test", allowMissingVendorCategories: new Set(["asr", "llm"]) });
    expect(properties.avatar).toMatchObject({ vendor: "liveavatar", params: { avatar_id: "test-santa-id", agora_uid: AVATAR_UID, quality: "high" } });
    expect(JSON.stringify(properties)).toContain('24000');
  });
});
