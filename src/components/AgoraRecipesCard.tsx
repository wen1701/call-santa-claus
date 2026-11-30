import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "@tanstack/react-router";
import { recipesHref } from "../lib/referrals";

export function AgoraRecipesCard() {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (location) => location.pathname });
  return (
    <a className="agora-recipes-card" href={recipesHref(pathname, "footer")} target="_blank" rel="noopener noreferrer">
      <span className="agora-recipes-brand">
        <img src="/brand/agora-logo.png" fetchPriority="low" alt={t("agoraReferral.logoAlt")} width={480} height={166} loading="lazy" decoding="async" />
        <span className="agora-recipes-badge">{t("agoraReferral.badge")}</span>
      </span>
      <h2>{t("agoraReferral.title")}</h2>
      <p>{t("agoraReferral.body")}</p>
      <span className="agora-recipes-cta">
        {t("agoraReferral.cta")} <ArrowUpRight size={19} aria-hidden="true" />
      </span>
      <span className="sr-only">{t("agoraReferral.newTab")}</span>
    </a>
  );
}

export function AgoraRecipesHeaderLink() {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (location) => location.pathname });
  return (
    <a className="agora-recipes-header" href={recipesHref(pathname, "header")} target="_blank" rel="noopener noreferrer">
      <img src="/brand/agora-logo.png" fetchPriority="low" alt={t("agoraReferral.logoAlt")} width={480} height={166} decoding="async" />
      <span>{t("agoraReferral.headerLabel")}</span>
      <ArrowUpRight size={18} aria-hidden="true" />
      <span className="sr-only">{t("agoraReferral.newTab")}</span>
    </a>
  );
}
