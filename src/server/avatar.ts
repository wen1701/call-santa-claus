import policy from "../lib/demo-policy.json";
import { LiveAvatarAvatar } from "agora-agents";

export const AGENT_UID = "123456";
export const AVATAR_UID = "123457";
export interface AvatarSecrets {
  LIVEAVATAR_API_KEY?: string;
  SANTA_AVATAR_ID?: string;
  SANTA_VIDEO_ENABLED?: string;
  TTS_PROVIDER?: string;
  ELEVENLABS_API_KEY?: string;
  SANTA_VOICE_ID?: string;
}
// Public example budget; adjust the shared policy for your own deployment.
export const VIDEO_MAX_SECONDS = policy.videoMaxSeconds;
export function santaVideoAvailable(env: AvatarSecrets) {
  return env.SANTA_VIDEO_ENABLED === "true" && !!env.LIVEAVATAR_API_KEY?.trim()
    && !!env.SANTA_AVATAR_ID?.trim() && !!env.ELEVENLABS_API_KEY?.trim() && !!env.SANTA_VOICE_ID?.trim()
    && (!env.TTS_PROVIDER || env.TTS_PROVIDER === "elevenlabs");
}
export function santaAvatar(env: AvatarSecrets) {
  if (!santaVideoAvailable(env)) throw new Error("Santa video is unavailable");
  return new LiveAvatarAvatar({
    apiKey: env.LIVEAVATAR_API_KEY!, avatarId: env.SANTA_AVATAR_ID!,
    agoraUid: AVATAR_UID, quality: "high", activityIdleTimeout: VIDEO_MAX_SECONDS,
    // The SDK mints the avatar's separate RTC token using the server certificate.
  });
}
export function callerUid(random: number) {
  // Reserve low UIDs for the agent and avatar, avoiding rare identity collisions.
  return String(1_000_000 + ((random >>> 0) % 8_000_000));
}
