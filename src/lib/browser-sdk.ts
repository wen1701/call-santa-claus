import { createClientOnlyFn } from "@tanstack/react-start";
export const loadVoiceSDK = createClientOnlyFn(() =>
  Promise.all([
    import("agora-rtc-sdk-ng"),
    import("agora-rtm"),
    import("agora-agent-client-toolkit"),
  ]),
);
