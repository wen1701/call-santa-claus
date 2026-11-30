// Trusted production configuration; never derived from a request Host.
import configuration from "./site.json";
export const site = configuration;

export function pageUpdated(path: string): string {
  return (site.pageUpdated as Record<string, string>)[path] ?? site.contentUpdated;
}
