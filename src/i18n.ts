import { createInstance } from "i18next";
import en from "./locales/en.json";

export const defaultLocale = "en";
export const supportedLocales = [defaultLocale] as const;
// Bundled resources initialize synchronously. Each document gets its own instance.
export function createLocale(locale = defaultLocale) {
  const instance = createInstance();
  void instance.init({
    resources: { en: { translation: en } },
    lng: supportedLocales.includes(locale as "en") ? locale : defaultLocale,
    supportedLngs: [...supportedLocales],
    fallbackLng: defaultLocale,
    initAsync: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });
  return instance;
}
// Fixed-English metadata stays independent of the active UI language.
const documentLocale = createLocale();
export const defaultT = documentLocale.getFixedT(defaultLocale);

// Reuse the already initialized instance in this browser document. SSR requests
// still receive separate instances, so language state never crosses requests.
export function getDocumentLocale() {
  return typeof window === "undefined" ? createLocale() : documentLocale;
}
