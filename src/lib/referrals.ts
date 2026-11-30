import { site } from "./site";

export function recipesHref(pathname: string, placement: "header" | "footer"): string {
  // Use only fixed public route labels; never forward user input or queries.
  const path = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  const page = Object.hasOwn(site.referral.pages, path)
    ? site.referral.pages[path as keyof typeof site.referral.pages]
    : "other";
  const url = new URL(site.recipesUrl);
  url.searchParams.set("utm_source", site.referral.source);
  url.searchParams.set("utm_medium", site.referral.medium);
  url.searchParams.set("utm_campaign", site.referral.campaign);
  url.searchParams.set("utm_content", `${page}_${placement}`);
  return url.href;
}
