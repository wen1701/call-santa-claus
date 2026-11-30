import type { CallInput, Child } from "./model";
import en from "../locales/en.json";

export type Preferences = Pick<CallInput, "children" | "language">;
export const defaultPreferences: Preferences = { children: [], language: "en" };

// Storage is user-controlled and may contain old or partially written data.
// Keep this lightweight so restoring preferences does not load form validation.
export function restorePreferences(raw: string | null): Preferences {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object" || Array.isArray(value)) return defaultPreferences;
    const children: Child[] = [];
    for (const child of Array.isArray(value.children) ? value.children : []) {
      if (!child || typeof child !== "object" ||
          typeof child.id !== "string" || child.id.length > 64 ||
          typeof child.name !== "string" || !child.name.trim() || child.name.trim().length > 30 ||
          (child.age !== undefined && (!Number.isInteger(child.age) || child.age < 3 || child.age > 17)) ||
          typeof child.wish !== "string" || child.wish.length > 250 ||
          typeof child.deed !== "string" || child.deed.length > 250 ||
          children.some(existing => existing.id === child.id)) continue;
      children.push({ id: child.id, name: child.name.trim(), age: child.age, wish: child.wish, deed: child.deed });
      if (children.length === 4) break;
    }
    return {
      children,
      language: typeof value.language === "string" && Object.hasOwn(en.languages, value.language) ? value.language : "en",
    };
  } catch {
    return defaultPreferences;
  }
}
