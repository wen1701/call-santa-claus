import { describe, expect, it, vi } from "vitest";
import { createLocale, getDocumentLocale, defaultT } from "./i18n";
import { site } from "./lib/site";

describe("English-first localization", () => {
  it("falls back to English for unsupported browser languages", () => {
    const i18n = createLocale("fr");
    expect(i18n.resolvedLanguage).toBe("en");
    expect(i18n.t("common.navCalls")).toBe("Calls");
  });
  it("formats complete sentences with plural and dynamic values", () => {
    const { t } = createLocale();
    expect(t("feedback.callsRemaining", { count: 0 })).toBe("Daily allowance: 0 calls left. Available minutes are also required.");
    expect(t("feedback.callsRemaining", { count: 1 })).toBe("Daily allowance: 1 call left. Available minutes are also required.");
    expect(t("feedback.callsRemaining", { count: 2 })).toBe("Daily allowance: 2 calls left. Available minutes are also required.");
    expect(t("calls.callCharacter", { name: "Comet" })).toBe("Call Comet");
  });
  it("isolates per-render language state and translation resources", async () => {
    const first = createLocale();
    const second = createLocale();
    await first.changeLanguage("cimode");
    expect(first.t("common.navCalls")).toBe("common.navCalls");
    expect(second.t("common.navCalls")).toBe("Calls");
  });
  it("uses this site's domain for its contact address", () => {
    expect(site.contactEmail).toBe(`contact@${new URL(site.origin).hostname}`);
  });
});

 it("keeps SSR documents isolated while reusing the browser locale", async () => {
   expect(getDocumentLocale()).not.toBe(getDocumentLocale());
   vi.stubGlobal("window", {});
   try {
     const document = getDocumentLocale();
     expect(getDocumentLocale()).toBe(document);
     await document.changeLanguage("cimode");
     expect(defaultT("common.navCalls")).toBe("Calls");
     await document.changeLanguage("en");
   } finally { vi.unstubAllGlobals(); }
 });
