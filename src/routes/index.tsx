import { resolveCallMode, type CallMode } from "../lib/call-mode";
import { CallPreparation } from "../components/CallPreparation";
import type { Child } from "../lib/model";
import { SoundCheck } from "../components/SoundCheck";
import { CallLimitNotice } from "../components/CallLimitNotice";
import { PineGarland } from "../components/SeasonalAtmosphere";
import { AgoraRecipesCard } from "../components/AgoraRecipesCard";
import { ProductGuide } from "../components/ProductGuide";
import { pageHead } from "../lib/seo";
import "../hero.css";
import "../characters.css";
import heroMobile from "../assets/hero-mobile.avif";
import heroDesktop from "../assets/hero-desktop.avif";
import { Trans, useTranslation } from "react-i18next";
import { createFileRoute, Link } from "@tanstack/react-router";
import { memo, useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes } from "react";
import {
  Phone,
  Video,
  MessageCircle,
  ArrowUpRight,
  Sparkles,
  ArrowRight,
  Snowflake,
  ShieldCheck,
  Headphones,
} from "lucide-react";
import { getCharacters, timeLabel, type CharacterId } from "../lib/model";
import { Modal, useFamily } from "../components/App";
import { MIN_CALL_SECONDS } from "../lib/call-runtime";
import { prepareCallRingback, type CallRingback } from "../lib/call-audio";
import type { CallOutcome } from "../components/VoiceCall";
const loadCallView = () => import("../components/VoiceCall").then(module => module.VoiceCall);
export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead("home");
    return { ...head, links: [...head.links,
      { rel: "preload", as: "image", type: "image/avif", href: heroMobile, media: "(max-width: 767px)", fetchPriority: "high" },
      { rel: "preload", as: "image", type: "image/avif", href: heroDesktop, media: "(min-width: 768px)", fetchPriority: "high" },
    ] };
  },
  component: Calls,
});
function Calls() {
  const { t, i18n } = useTranslation();
  const characters = getCharacters(t);
  const { prefs, account, refresh, loading, accountError } = useFamily();
  const [selected, setSelected] = useState<CharacterId | null>(null),
    [calling, setCalling] = useState(false);
  const ringback = useRef<CallRingback | null>(null);
  useEffect(() => () => ringback.current?.stop(), []);
  const [participants, setParticipants] = useState<Child[]>([]);
  const [modeChoice, setModeChoice] = useState<CallMode | null>(null);
  const mode = calling && modeChoice ? modeChoice : resolveCallMode(selected, !!account?.santaVideo, modeChoice);
  function chooseMode(choice: CallMode) {
    setModeChoice(choice);
  }
  const [outcome, setOutcome] = useState<CallOutcome | null>(null);
  const [CallView, setCallView] = useState<Awaited<ReturnType<typeof loadCallView>> | null>(null);
  const [viewError, setViewError] = useState(false);
  useEffect(() => {
    if (!selected || CallView) return;
    let active = true;
    setViewError(false);
    void loadCallView().then(view => {
      if (active) setCallView(() => view);
    }).catch(() => { if (active) setViewError(true); });
    return () => { active = false; };
  }, [selected, CallView]);
  useEffect(() => {
    if (!selected || calling || !account?.active) return;
    const id = setInterval(() => void refresh(), 5000);
    return () => clearInterval(id);
  }, [selected, calling, account?.active]);
  const canCallAgain = !!account && !loading && !accountError && !account.active && account.seconds >= MIN_CALL_SECONDS && account.callLimit?.remaining !== 0;
  const outOfMinutes = !!account && !loading && !accountError && account.seconds < MIN_CALL_SECONDS;
  const character = characters.find((c) => c.id === selected);
  const chooseCharacter = useCallback((id: CharacterId) => {
    setParticipants([]);
    setSelected(id); setOutcome(null); setCalling(false); setModeChoice(null);
    void refresh();
  }, [refresh]);
  return (
    <>
      <HomeLanding chooseCharacter={chooseCharacter} />
      {character && (
        <Modal
          variant={calling ? "call" : !outcome ? "preflight" : undefined}
          dismissOnBackdrop={!calling}
          title={
            outcome
              ? t("calls.afterCallTitle", { name: character.short })
              : calling
              ? t("calls.callingCharacter", { name: character.short })
              : t("calls.helloCharacter", { name: character.short })
          }
          onClose={() => {
            setSelected(null);
            setCalling(false);
          }}
        >
          {outcome ? (
            <div className="call-summary">
              <img className="preflight-portrait" src={character.image} alt="" />
              <p>{t(outcome.reason === "limit" ? "calls.limitReached" : "calls.afterCallThanks")}</p>
              <div className="call-summary-stats">
                <strong>{timeLabel(outcome.seconds)}</strong>
                <span>{t(outcome.confirmed ? "calls.timeUsed" : "calls.estimatedTime")}</span>
              </div>
              {!outcome.confirmed && <p role="status">{t("calls.settlementPending")}</p>}
              <p>{t("calls.browserBalance")}</p>
              {loading && <p role="status">{t("calls.checkingMinutes")}</p>}
              {accountError && <p role="status">{accountError}</p>}
              {!loading && !accountError && account && account.seconds < MIN_CALL_SECONDS && <p>{t("calls.notEnoughMinutes")}</p>}
              {account?.callLimit && account.callLimit.remaining === 0 && <CallLimitNotice limit={account.callLimit} />}
              <div className="call-recovery">
                {canCallAgain && <button className="button primary" onClick={() => { setOutcome(null); setCalling(false); void refresh(); }}>{t("calls.callAgain")}</button>}
                <button className={canCallAgain ? "button secondary" : "button primary"} onClick={() => { setSelected(null); setCalling(false); }}>{t("voice.backToFriends")}</button>
                <Link to="/minutes">{t("calls.viewYourMinutes")}</Link>
              </div>
            </div>
          ) : calling && CallView ? (
            <CallView
              mode={mode}
              ringback={ringback.current}
              character={character.id}
              participants={participants}
              onRetry={() => { setModeChoice('voice'); setCalling(false); void refresh(); }}
              onEnd={(result) => {
                setCalling(false);
                if (result.connected && result.reason !== "failed") setOutcome(result);
                else setSelected(null);
              }}
            />
          ) : (
            <>
              <div className="preflight-scroll">
                <div className="preflight-intro preflight-summary">
                  <img className="preflight-portrait" src={character.image} alt="" />
                  <div>
                    <p>{loading || !account ? t("calls.checkingMinutes") : outOfMinutes ? t("calls.noMinutesTitle") : t("calls.callAllowance", { time: timeLabel(Math.min(account.seconds, character.limit, mode === 'video' ? account.santaVideo?.maxSeconds ?? 0 : Infinity)) })}</p>
                    <span>{t('calls.connectedTimeOnly')}</span>
                  </div>
                </div>
                {!outOfMinutes && <>
                {character.id === 'santa' && account?.santaVideo && <fieldset className="call-mode-picker">
                  <legend className="sr-only">{t('video.choose')}</legend>
                  <div className="call-mode-options">
                    <label className="call-mode-option">
                      <input type="radio" name="call-mode" value="video" aria-label={t('video.video')} checked={mode === 'video'} onChange={() => chooseMode('video')} />
                      <span className="call-mode-surface"><Video size={23} aria-hidden="true" /><span className="call-mode-label">{t('video.videoShort')}</span></span>
                    </label>
                    <label className="call-mode-option">
                      <input type="radio" name="call-mode" value="voice" aria-label={t('video.voice')} checked={mode === 'voice'} onChange={() => chooseMode('voice')} />
                      <span className="call-mode-surface"><Phone size={21} aria-hidden="true" /><span className="call-mode-label">{t('video.voiceShort')}</span></span>
                    </label>
                  </div>
                </fieldset>}
                <CallPreparation saved={prefs.children} children={participants} onChange={setParticipants} />
                <p className="fine-print preflight-disclosure">{t(mode === 'video' ? 'video.preflightDisclosure' : 'calls.preflightDisclosure')}</p>
                <details className="preflight-help"><summary>{t("preparation.tips")}</summary>
                  <div className="preflight-preparation"><SoundCheck /></div>
                  <p>{t("calls.responseHint")}</p><p>{t("calls.headphoneHint")}</p>
                  {mode === 'video' && <p>{t('video.explanation')}</p>}
                  {account?.callLimit && account.callLimit.remaining > 0 && <CallLimitNotice limit={account.callLimit} />}
                </details>
                </>}
                {account?.callLimit?.remaining === 0 && <CallLimitNotice limit={account.callLimit} />}
                {accountError && <div className="notice" role="alert"><p>{accountError}</p><button className="button secondary" disabled={loading} onClick={() => void refresh()}>{t("common.tryAgain")}</button></div>}
                {viewError && <div className="notice" role="alert"><p>{t('feedback.callDownloadFailed')}</p><button className="button secondary" onClick={() => window.location.reload()}>{t('feedback.reloadPage')}</button></div>}
                {account?.active && <p>{t("calls.aCallIsAlreadyActiveItWill")}</p>}
                {outOfMinutes && <div className="notice"><p>{t("calls.notEnoughMinutes")}</p><Link className="button secondary" to="/minutes">{t("calls.viewYourMinutes")}</Link></div>}
              </div>
              <div className="preflight-action">
                {outOfMinutes ? <button className="button primary" onClick={() => setSelected(null)}>{t("common.close")}</button> : <button aria-busy={!CallView && !viewError} disabled={!CallView || participants.some(c => !c.name.trim()) || !account || account.seconds < MIN_CALL_SECONDS || account.active || account.callLimit?.remaining === 0 || loading || !!accountError || (mode === 'video' && !account.santaVideo)} className="button primary" onClick={() => { if (!CallView) return; ringback.current?.stop(); ringback.current = prepareCallRingback(); ringback.current.start(); setModeChoice(mode); setCalling(true); }}><Phone size={18} /> {t(!CallView && !viewError ? 'feedback.preparingCall' : mode === 'video' ? 'video.start' : "calls.startOurCall")}</button>}
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}

// Balance refreshes and preparation state must not rerender the static landing page.
const HomeLanding = memo(function HomeLanding({ chooseCharacter }: {
  chooseCharacter: (id: CharacterId) => void;
}) {
  const { t } = useTranslation();
  const characters = getCharacters(t);
  return <>
      <section className="christmas-hero santa-hero" aria-labelledby="welcome-title">
        <picture className="hero-picture" aria-hidden="true">
          <source media="(max-width: 767px)" type="image/avif" srcSet={heroMobile} />
          <source media="(min-width: 768px)" type="image/avif" srcSet={heroDesktop} />
          <source media="(max-width: 767px)" srcSet="/images/north-pole-mobile-768.webp" />
          <img src="/images/north-pole-1200.webp" width="1200" height="800" alt="" fetchPriority="high" />
        </picture>
        <PineGarland />
        <div className="hero-copy">
          <p className="hero-eyebrow">
            <Sparkles size={15} /> {t("calls.aHelloFromTheNorthPole")}{" "}
          </p>
          <h1 id="welcome-title">
            {" "}
            <Trans
              i18nKey="calls.heroTitle"
              components={{ lineBreak: <br />, emphasis: <em /> }}
            />
          </h1>
          <p>{t("calls.santaAndHisFriendsAreOnlyA")}</p>
          <ReadyCallButton onClick={() => chooseCharacter('santa')} className="button hero-button">
            <Phone size={18} aria-hidden="true" /> {t("calls.heroCallSanta")} <ArrowRight size={17} aria-hidden="true" />
          </ReadyCallButton>
          <span className="hero-disclosure">{t("calls.heroDisclosure")}</span>
        </div>
        <div className="hero-santa-portrait">
          <picture>
            <source type="image/avif" srcSet="/images/santa-192-v2.avif 192w, /images/santa-384-v2.avif 384w, /images/santa-768-v2.avif 768w" sizes="(max-width: 767px) 104px, (max-width: 1200px) 240px, 320px" />
            <img src="/images/santa-384.webp" srcSet="/images/santa-384.webp 384w, /images/santa.webp 768w" sizes="(max-width: 767px) 104px, (max-width: 1200px) 240px, 320px" width="384" height="512" alt={t("characters.santa.name")} fetchPriority="auto" />
          </picture>
        </div>
      </section>
      <section className="family-steps" aria-label={t('calls.familyStepsLabel')}>
        {(t('calls.familySteps', { returnObjects: true }) as { title: string; body: string }[]).map((step, index) => <div key={step.title}><span aria-hidden="true">{index + 1}</span><p><strong>{step.title}</strong><small>{step.body}</small></p></div>)}
      </section>
      <div className="section-label" id="call-friends">
        <h2>{t("calls.meetYourChristmasFriends")}</h2>
      </div>
      <div className="character-grid">
        {characters.map((c, i) => (
          <article className={`character-card character-${c.id}`} key={c.id}>
            <button
              className="portrait-button"
              onClick={() => chooseCharacter(c.id)}
              aria-label={t("calls.portraitButton", {
                name: c.name,
                label: t(["calls.aChristmasClassic", "calls.cozyConversations", "calls.aLittleAdventure"][i]),
              })}
            >
              <picture>
              <source type="image/avif" srcSet={`/images/${c.id}-384-v2.avif 384w, /images/${c.id}-768-v2.avif 768w`} sizes={c.id === "santa" ? "(max-width: 767px) calc(100vw - 32px), 420px" : "(max-width: 767px) 140px, 300px"} />
              <img
                src={c.image}
                srcSet={`/images/${c.id}-384.webp 384w, ${c.image} 768w`}
                sizes={c.id === "santa" ? "(max-width: 767px) calc(100vw - 32px), 420px" : "(max-width: 767px) 140px, 300px"}
                width={768}
                height={1024}
                alt={c.name}
                fetchPriority="low"
                loading="lazy"
                decoding="async"
              />
              </picture>
              <span className="character-ornament" aria-hidden="true"><Snowflake size={18} /></span>
              <span className="portrait-tag">
                {i === 0
                  ? t("calls.aChristmasClassic")
                  : i === 1
                    ? t("calls.cozyConversations")
                    : t("calls.aLittleAdventure")}
              </span>
              <span className="portrait-arrow">
                <ArrowUpRight size={22} />
              </span>
            </button>
            <div className="character-info">
              <span className="character-kicker">{c.tag}</span>
              <h2>{c.name}</h2>
              <p>{c.description}</p>
              {c.id === 'santa' && <p className="santa-feature-note"><MessageCircle size={18} aria-hidden="true" />{t('calls.santaFeature')}</p>}
              <ReadyCallButton
                className="button primary"
                onClick={() => chooseCharacter(c.id)}
              >
                <Phone size={16} />{" "}
                <span className="character-call-label">{t("calls.callCharacter", { name: c.short })}</span>
                <ArrowUpRight size={16} className="call-arrow" />
              </ReadyCallButton>
            </div>
          </article>
        ))}
      </div>
      <div className="home-recipes">
        <AgoraRecipesCard />
      </div>
      <div className="assurance">
        <div>
          <ShieldCheck />
          <span>
            <strong>{t("calls.youreInOnTheMagic")}</strong>
            <small>{t("calls.yourFavoriteCharactersReadyToChat")}</small>
          </span>
        </div>
        <div>
          <Headphones />
          <span>
            <strong>{t("calls.realConversationLittleWonders")}</strong>
            <small>{t("calls.aiVoiceCharactersWhoListenAndRespond")}</small>
          </span>
        </div>
        <Link to="/parents">
          {" "}
          {t("calls.personalizeYourCalls")} <ArrowUpRight size={16} />
        </Link>
      </div>
      <ProductGuide compact />
  </>;
});

// Preferences becoming ready only enable these controls; the SSR landing stays stable.
function ReadyCallButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { ready } = useFamily();
  return <button {...props} disabled={!ready || props.disabled} />;
}
