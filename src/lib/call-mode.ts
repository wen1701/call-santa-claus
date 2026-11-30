import type { CharacterId } from './model';
export type CallMode = 'voice' | 'video';
/** Resolve availability without overwriting an explicit choice after an account refresh. */
export function resolveCallMode(character: CharacterId | null, videoAvailable: boolean, choice: CallMode | null): CallMode {
  if (character !== 'santa' || !videoAvailable) return 'voice';
  return choice ?? 'video';
}
