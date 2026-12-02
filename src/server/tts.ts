import { modelChoice } from "./agent-settings";
import { ElevenLabsTTS, MiniMaxTTS } from "agora-agents";
import type { CharacterId } from "../lib/model";

export interface TtsSecrets {
  ELEVENLABS_API_KEY?: string;
  TTS_PROVIDER?: "elevenlabs" | "minimax";
  // Select a voice available to your account for the configured provider.
  TTS_MODEL?: string;
  SANTA_VOICE_ID?: string;
  ELSA_VOICE_ID?: string;
  MRS_VOICE_ID?: string;
  COMET_VOICE_ID?: string;
}

function voiceId(env: TtsSecrets, character: CharacterId) {
  const voices: Record<CharacterId, string | undefined> = {
    santa: env.SANTA_VOICE_ID,
    elsa: env.ELSA_VOICE_ID,
    "mrs-claus": env.MRS_VOICE_ID,
    comet: env.COMET_VOICE_ID,
  };
  const id = voices[character]?.trim();
  if (!id) throw new Error("Character voice is not configured");
  return id;
}

export function characterTts(env: TtsSecrets, character: CharacterId) {
  const provider = env.TTS_PROVIDER ?? "elevenlabs";
  if (provider === "minimax") {
    return new MiniMaxTTS({
      model: modelChoice(env.TTS_MODEL, ["speech_2_6_turbo", "speech_2_8_turbo"] as const, "speech_2_6_turbo"),
      voiceId: voiceId(env, character),
    });
  }
  if (provider !== "elevenlabs") throw new Error("Unsupported TTS provider");
  return elevenLabsTts(env, character);
}
export function elevenLabsTts(env: TtsSecrets, character: CharacterId) {
  if (!env.ELEVENLABS_API_KEY?.trim()) throw new Error("ElevenLabs calling is not configured");
  return new ElevenLabsTTS({
    key: env.ELEVENLABS_API_KEY,
    modelId: env.TTS_MODEL?.trim() || "eleven_flash_v2_5",
    voiceId: voiceId(env, character),
    baseUrl: "wss://api.elevenlabs.io/v1",
    sampleRate: 24000,
  });
}
