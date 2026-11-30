import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download, Smartphone, X } from "lucide-react";
import { canRefreshApp, installHelpPlatform, isKeyboardOpen, type InstallPrompt } from "../lib/pwa";

const PwaContext = createContext({ installed: false, openInstall: () => {} });
const editable = () => Boolean(document.activeElement?.matches("input, textarea, select, [contenteditable='true']"));

export function PwaProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const path = useLocation({ select: location => location.pathname });
  const [installed, setInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">("desktop");
  const [offline, setOffline] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [reloadReady, setReloadReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installFailed, setInstallFailed] = useState(false);
  const prompt = useRef<InstallPrompt | null>(null);
  const [hasPrompt, setHasPrompt] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const requestedReload = useRef(false);
  const updateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updatePort = useRef<MessagePort | null>(null);
  const safeToReload = () => canRefreshApp({ modal: Boolean(document.querySelector("dialog[open], .phone-call")), dirty: dirty.current || Boolean(document.querySelector("form")), editing: editable() });

  useEffect(() => { dirty.current = false; setUpdateMessage(""); }, [path]);
  useEffect(() => { setUpdateDismissed(false); }, [waiting, reloadReady]);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)");
    const syncInstalled = () => {
      const value = standalone.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
      setInstalled(value);
      document.documentElement.dataset.appMode = value ? "standalone" : "browser";
    };
    const captureInstall = (event: Event) => { event.preventDefault(); prompt.current = event as InstallPrompt; setHasPrompt(true); };
    const didInstall = () => { prompt.current = null; setHasPrompt(false); setInstalled(true); setHelpOpen(false); };
    const network = () => setOffline(!navigator.onLine);
    setPlatform(installHelpPlatform(navigator.userAgent, navigator.maxTouchPoints));
    syncInstalled(); network();
    standalone.addEventListener("change", syncInstalled);
    window.addEventListener("beforeinstallprompt", captureInstall);
    window.addEventListener("appinstalled", didInstall);
    window.addEventListener("online", network);
    window.addEventListener("offline", network);
    return () => {
      standalone.removeEventListener("change", syncInstalled);
      window.removeEventListener("beforeinstallprompt", captureInstall);
      window.removeEventListener("appinstalled", didInstall);
      window.removeEventListener("online", network);
      window.removeEventListener("offline", network);
      delete document.documentElement.dataset.appMode;
    };
  }, []);

  useEffect(() => {
    let baseline = window.innerHeight;
    const sync = () => {
      setBusy(!safeToReload());
      if (!editable()) baseline = window.innerHeight;
      const viewport = window.visualViewport;
      const keyboard = viewport && isKeyboardOpen(editable(), Math.max(baseline, window.innerHeight), viewport.height, viewport.scale);
      document.documentElement.dataset.keyboardOpen = keyboard ? "true" : "false";
    };
    const input = () => { dirty.current = true; sync(); };
    const rotate = () => { baseline = window.innerHeight; sync(); };
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    document.addEventListener("input", input, true);
    document.addEventListener("change", input, true);
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    window.visualViewport?.addEventListener("resize", sync);
    window.addEventListener("orientationchange", rotate);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener("input", input, true);
      document.removeEventListener("change", input, true);
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
      window.visualViewport?.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", rotate);
      delete document.documentElement.dataset.keyboardOpen;
    };
  }, [path]);

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    let disposed = false;
    let registration: ServiceWorkerRegistration | undefined;
    let lastCheck = 0;
    const watched = new Set<ServiceWorker>();
    const inspect = () => { if (!disposed && registration?.waiting && navigator.serviceWorker.controller) setWaiting(registration.waiting); };
    const watch = () => {
      inspect();
      const worker = registration?.installing;
      if (worker && !watched.has(worker)) { watched.add(worker); worker.addEventListener("statechange", inspect); }
    };
    const register = async () => {
      try {
        const result = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
        if (disposed) return;
        registration = result;
        registration.addEventListener("updatefound", watch);
        watch();
      } catch { /* Installation is optional; normal online use still works. */ }
    };
    const check = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine || Date.now() - lastCheck < 30 * 60_000) return;
      lastCheck = Date.now();
      void registration?.update().catch(() => {});
    };
    const controllerChanged = () => {
      if (!requestedReload.current) return;
      requestedReload.current = false;
      if (updateTimer.current) clearTimeout(updateTimer.current);
      updatePort.current?.close();
      setUpdating(false); setWaiting(null);
      if (safeToReload()) window.location.reload();
      else setReloadReady(true);
    };
    navigator.serviceWorker.addEventListener("controllerchange", controllerChanged);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    if (document.readyState === "complete") void register();
    else window.addEventListener("load", register, { once: true });
    return () => {
      disposed = true;
      window.removeEventListener("load", register);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
      navigator.serviceWorker.removeEventListener("controllerchange", controllerChanged);
      registration?.removeEventListener("updatefound", watch);
      watched.forEach(worker => worker.removeEventListener("statechange", inspect));
      if (updateTimer.current) clearTimeout(updateTimer.current);
      updatePort.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!helpOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    return () => { dialog.current?.close(); previous?.focus(); };
  }, [helpOpen]);

  async function install() {
    const event = prompt.current;
    if (!event) return;
    prompt.current = null; setHasPrompt(false); setInstalling(true); setInstallFailed(false);
    try {
      await event.prompt();
      await event.userChoice;
      // The browser's appinstalled event, not a dismissed/accepted prompt, confirms installation.
    } catch { setInstallFailed(true); }
    finally { setInstalling(false); }
  }

  function update() {
    if (!safeToReload()) { setBusy(true); return; }
    if (reloadReady) { window.location.reload(); return; }
    if (!waiting || updating) return;
    setUpdating(true); setUpdateMessage(""); requestedReload.current = true;
    const channel = new MessageChannel();
    updatePort.current = channel.port1;
    const stop = (key: string) => {
      requestedReload.current = false; setUpdating(false); setUpdateMessage(key);
      if (updateTimer.current) clearTimeout(updateTimer.current);
      channel.port1.close();
    };
    channel.port1.onmessage = event => { if (event.data?.type === "UPDATE_BLOCKED") stop("pwa.closeTabs"); };
    updateTimer.current = setTimeout(() => stop("pwa.updateRetry"), 12_000);
    try { waiting.postMessage({ type: "APPLY_UPDATE" }, [channel.port2]); }
    catch { stop("pwa.updateRetry"); }
  }

  return <PwaContext.Provider value={{ installed, openInstall: () => { setHelpOpen(true); } }}>
    {children}
    {offline && <div className="pwa-network" role="status">{t("pwa.offline")}</div>}
    {(waiting || reloadReady) && !helpOpen && !updateDismissed && <aside className="pwa-update" aria-label={t("pwa.updateTitle")}>
      <p role="status">{t(updateMessage || (busy ? "pwa.updateLater" : "pwa.updateTitle"))}</p>
      <button type="button" disabled={busy || updating || offline} onClick={update}>{t(updating ? "pwa.updating" : "pwa.update")}</button>
      <button className="pwa-update-later" type="button" disabled={updating} onClick={() => setUpdateDismissed(true)}>{t("pwa.later")}</button>
    </aside>}
    {helpOpen && <dialog ref={dialog} className="pwa-install-dialog" aria-labelledby="pwa-install-title" aria-describedby="pwa-install-description" onCancel={() => setHelpOpen(false)}>
      <button className="pwa-close" type="button" onClick={() => setHelpOpen(false)} aria-label={t("pwa.close")}><X size={22} /></button>
      <img src="/brand/icon-128.png" width="64" height="64" alt="" />
      <h2 id="pwa-install-title">{t("pwa.title")}</h2>
      <p id="pwa-install-description">{t("pwa.description")}</p>
      {installFailed && <p role="alert">{t("pwa.installUnavailable")}</p>}
      {hasPrompt && <button className="button primary" type="button" disabled={installing} onClick={() => void install()}><Download size={18} />{t("pwa.install")}</button>}
      {!hasPrompt && <ol>{(t(`pwa.steps.${platform}`, { returnObjects: true }) as string[]).map(step => <li key={step}>{step}</li>)}</ol>}
      <p className="pwa-note">{t("pwa.browserNote")}</p>
      <p className="pwa-note">{t("pwa.balanceNote")}</p>
      <button className="button secondary" type="button" onClick={() => setHelpOpen(false)}>{t("pwa.done")}</button>
    </dialog>}
  </PwaContext.Provider>;
}

export function PwaInstallButton() {
  const { installed, openInstall } = useContext(PwaContext);
  const { t } = useTranslation();
  if (installed) return null;
  return <button type="button" className="pwa-footer-install" onClick={openInstall}>{t("pwa.install")}</button>;
}

export function PwaInstallCard() {
  const { installed, openInstall } = useContext(PwaContext);
  const { t } = useTranslation();
  return <section className="pwa-install-card" aria-labelledby="pwa-card-title">
    <Smartphone size={28} aria-hidden="true" />
    <div><h2 id="pwa-card-title">{t(installed ? "pwa.installedTitle" : "pwa.title")}</h2><p>{t(installed ? "pwa.installedDescription" : "pwa.description")}</p></div>
    {!installed && <button className="button secondary" type="button" onClick={openInstall}><Download size={18} />{t("pwa.install")}</button>}
  </section>;
}
