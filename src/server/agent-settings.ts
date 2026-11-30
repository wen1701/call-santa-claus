/** Optional operator tuning. Unset values leave the installed SDK/provider defaults. */
export interface AgentSettings {
  STT_MODEL?: string;
  LLM_MODEL?: string;
  LLM_MAX_TOKENS?: string;
  LLM_TEMPERATURE?: string;
  AGENT_MAX_HISTORY?: string;
  VAD_END_SILENCE_MS?: string;
  VAD_INTERRUPT_MS?: string;
}
export function optionalNumber(value: string | undefined, name: string, min: number, max: number, integer = false): number | undefined {
  if (!value?.trim()) return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) throw new Error(`Invalid ${name} configuration`);
  return n;
}
export function agentSettings(env: AgentSettings) {
  const maxTokens = optionalNumber(env.LLM_MAX_TOKENS, 'LLM_MAX_TOKENS', 1, 4096, true);
  const temperature = optionalNumber(env.LLM_TEMPERATURE, 'LLM_TEMPERATURE', 0, 2);
  const maxHistory = optionalNumber(env.AGENT_MAX_HISTORY, 'AGENT_MAX_HISTORY', 1, 100, true);
  const silence = optionalNumber(env.VAD_END_SILENCE_MS, 'VAD_END_SILENCE_MS', 100, 5000, true);
  const interrupt = optionalNumber(env.VAD_INTERRUPT_MS, 'VAD_INTERRUPT_MS', 100, 5000, true);
  return {
    history: maxHistory === undefined ? {} : { maxHistory },
    llmParams: { ...(maxTokens === undefined ? {} : { max_tokens: maxTokens }), ...(temperature === undefined ? {} : { temperature }) },
    turns: silence === undefined && interrupt === undefined ? {} : {
      turnDetection: { config: {
        ...(silence === undefined ? {} : { end_of_speech: { mode: 'vad' as const, vad_config: { silence_duration_ms: silence } } }),
        ...(interrupt === undefined ? {} : { start_of_speech: { mode: 'vad' as const, vad_config: { interrupt_duration_ms: interrupt } } }),
      } },
    },
  };
}

export function modelChoice<T extends string>(value: string | undefined, choices: readonly T[], fallback: T): T {
  const selected = value?.trim() || fallback;
  const found = choices.find(choice => choice === selected);
  if (!found) throw new Error('Unsupported managed model configuration');
  return found;
}
