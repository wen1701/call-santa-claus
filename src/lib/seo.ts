import en from "../locales/en.json";
import { defaultT as t } from "../i18n";
import { site } from "./site";
export type PageKey = keyof typeof en.seo;
export function pageHead(key: PageKey) {
  const page = en.seo[key];
  const title = t(`seo.${key}.title`), description = t(`seo.${key}.description`);
  const url = new URL(page.path, site.origin).href;
  return {
    meta: [
      { title }, { name: "description", content: description },
      { name: "robots", content: page.index ? "index, follow" : "noindex, follow" },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { property: "og:url", content: url },
      { property: "og:site_name", content: t("common.callSantaClaus") },
      { property: "og:locale", content: "en_US" },
      { property: "og:image", content: `${site.origin}/brand/og-image.jpg` },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: t("meta.shareAlt") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title }, { name: "twitter:description", content: description },
      { name: "twitter:image", content: `${site.origin}/brand/twitter-image.jpg` },
      { name: "twitter:image:alt", content: t("meta.shareAlt") },
    ],
    links: [ { rel: "canonical", href: url }, ...(key === "how" ? [{rel:"alternate",type:"text/markdown",href:`${site.origin}/docs/product.md`}] : []) ],
    scripts: key === "home" ? [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@graph": [
        {"@type":"WebSite", "@id":`${site.origin}/#website`, url:site.origin, name:t("common.callSantaClaus"), inLanguage:"en"},
        {"@type":"WebApplication", "@id":`${site.origin}/#app`, url:site.origin, name:t("common.callSantaClaus"), description, applicationCategory:"EntertainmentApplication", operatingSystem:t("meta.operatingSystem"), browserRequirements:t("meta.browserRequirements"), image:`${site.origin}/brand/og-image.jpg`, inLanguage:"en"},
      ],
    }).replace(/</g, "\\u003c") }] : [],
  };
}
