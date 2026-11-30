import { LaunchScreen } from "../components/LaunchScreen";
import launchImages from "../lib/launch-images.json";
import { iosAppMeta } from "../lib/app-chrome";
import "../app-chrome.css";
import { ProductToaster } from "../components/ProductToaster";
import { PwaProvider } from "../components/PwaSupport";
import { defaultT as t } from "../i18n";
import { I18nextProvider } from "react-i18next";
import { getDocumentLocale } from "../i18n";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { AppProvider, Shell } from "../components/App";
import "../styles.css";
import "../christmas.css";
import "../pwa.css";
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { title: t("meta.callSantaClausALittleChristmasMagic") },
      {
        name: "description",
        content: t("meta.makeALittleChristmasMagicPersonalizedConversations"),
      },
      { name: "theme-color", content: "#123d2f" },
      ...iosAppMeta,
    ],
    links: [
      ...launchImages.map(({ href, media }) => ({ rel: "apple-touch-startup-image", href, media })),
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      {
        rel: "icon",
        href: "/brand/icon-96.png",
        type: "image/png",
        sizes: "96x96",
      },
      {
        rel: "apple-touch-icon",
        href: "/brand/icon-180.png",
        sizes: "180x180",
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      ...[
        "fraunces-normal-en-v1",
        "fraunces-italic-en-v1",
        "nunito-sans-en-v1",
      ].map((font) => ({
        rel: "preload",
        href: `/fonts/${font}.woff2`,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
    ],
  }),
  shellComponent: Document,
  notFoundComponent: () => (
    <main className="empty">
      <h1>{t("meta.thisPathIsALittleSnowy")}</h1>
      <a href="/">{t("meta.backToTheNorthPole")}</a>
    </main>
  ),
});
function Document({ children }: { children: ReactNode }) {
  const [i18n] = useState(getDocumentLocale);
  return (
    <html lang={i18n.resolvedLanguage}>
      <head>
        <HeadContent />
      </head>
      <body>
        <I18nextProvider i18n={i18n}>
          <LaunchScreen />
          <PwaProvider>
            <AppProvider>
              <ProductToaster />
              <Shell>{children}</Shell>
            </AppProvider>
          </PwaProvider>
        </I18nextProvider>
        <Scripts />
      </body>
    </html>
  );
}
