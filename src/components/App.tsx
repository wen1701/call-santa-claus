import { PwaInstallButton } from "./PwaSupport";
import { toast } from "sonner";
import { SeasonalAtmosphere, PineGarland } from "./SeasonalAtmosphere";
import { AgoraRecipesCard, AgoraRecipesHeaderLink } from "./AgoraRecipesCard";
import { site } from "../lib/site";
import { useTranslation } from "react-i18next";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Phone,
  Clock3,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import type { Account } from "../lib/model";
import { restorePreferences, defaultPreferences, type Preferences } from "../lib/preferences";
import { timeLabel } from "../lib/model";
import { request } from "../lib/api-client";
export { request } from "../lib/api-client";
export function useRequest() {
  const { t } = useTranslation();
  return useCallback(
    <T,>(path: string, body?: unknown) => request<T>(path, body, t),
    [t],
  );
}
const defaults = defaultPreferences;
const Context = createContext<{
  prefs: Preferences;
  save: (p: Preferences) => boolean;
  account: Account | null;
  refresh: () => Promise<void>;
  error: string;
  ready: boolean;
  loading: boolean;
  accountError: string;
}>({
  prefs: defaults,
  save: () => false,
  account: null,
  refresh: async () => {},
  error: "",
  ready: false,
  loading: true,
  accountError: "",
});
export const useFamily = () => useContext(Context);
export function AppProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useState(defaults),
    [account, setAccount] = useState<Account | null>(null),
    [error, setError] = useState(""),
    [storageError, setStorageError] = useState(""),
    [ready, setReady] = useState(false),
    [loading, setLoading] = useState(true);
  const lastAccountError = useRef("");
  const accountRequest = useRef(0);
  const refresh = useCallback(async function refresh() {
    const version = ++accountRequest.current;
    setLoading(true);
    try {
      const next = await request<Account>("/account", undefined, t);
      if (version !== accountRequest.current) return;
      setAccount(next);
      setError("");
      if (lastAccountError.current) toast.dismiss("account");
      lastAccountError.current = "";
    } catch (e) {
      if (version !== accountRequest.current) return;
      const message = (e as Error).message;
      setError(message);
      if (lastAccountError.current !== message && navigator.onLine) toast.error(t("feedback.accountFailed"), { id: "account", description: message, action: { label: t("common.tryAgain"), onClick: () => void refresh() } });
      lastAccountError.current = message;
    } finally { if (version === accountRequest.current) setLoading(false); }
  }, [t]);
  useEffect(() => {
    try {
      setPrefs(restorePreferences(localStorage.getItem("santa-preferences")));
    } catch {}
    setReady(true);
    void refresh();
    const recover = () => void refresh();
    window.addEventListener("online", recover);
    window.addEventListener("focus", recover);
    return () => {
      ++accountRequest.current;
      window.removeEventListener("online", recover);
      window.removeEventListener("focus", recover);
    };
  }, []);
  function save(p: Preferences) {
    setPrefs(p);
    try {
      localStorage.setItem("santa-preferences", JSON.stringify(p));
      setStorageError("");
      return true;
    } catch {
      setStorageError(t("common.settingsNotStored"));
      return false;
    }
  }
  return (
    <Context.Provider value={{ prefs, save, account, refresh, error: error || storageError, accountError: error, ready, loading }}>
      {children}
    </Context.Provider>
  );
}
const links = [
  { to: "/", label: "common.navCalls", icon: Phone },
  { to: "/minutes", label: "common.navMinutes", icon: Clock3 },
  { to: "/parents", label: "common.navSettings", icon: Settings2 },
] as const;
export function Shell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const isHome = useLocation({ select: location => location.pathname === "/" });
  const { account, error, accountError, refresh, loading } = useFamily();
  return (
    <div className="app">
      <a className="skip-link" href="#main-content">{t("common.skipToContent")}</a>
      <aside className="sidebar">
        <Link to="/" className="brand">
          <img
            className="brand-icon"
            src="/brand/logo-128-v2.webp" fetchPriority="low"
            width={52}
            height={52}
            alt=""
          />
          <span>
            {" "}
            {t("common.callSantaClaus")}
          </span>
        </Link>
        <nav aria-label={t("common.mainNavigation")}>
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true, includeSearch: false }}
              activeProps={{ className: "nav-item active" }}
              className="nav-item"
            >
              <Icon size={21} />
              <span>{t(label)}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="main-wrap">
        <header className="topbar">
          <Link to="/" className="mobile-brand">
            <img src="/brand/logo-128-v2.webp" fetchPriority="low" width={32} height={32} alt="" />{" "}
            {t("common.callSantaClaus")}{" "}
          </Link>
          <AgoraRecipesHeaderLink />
          <Link to="/minutes" className="balance">
            <Clock3 size={16} />
            {account ? timeLabel(account.seconds) : "—"}{" "}
            <span>{t("common.available")}</span>
          </Link>
        </header>
        <main id="main-content" tabIndex={-1}>
          <SeasonalAtmosphere />
          {error && (
            <div className="notice" role="status">
              <span>{error}</span>
              {accountError && <button className="button secondary" disabled={loading} onClick={() => void refresh()}>{t("common.tryAgain")}</button>}
            </div>
          )}
          {children}
        </main>
        <footer className="site-footer">
          {!isHome && <AgoraRecipesCard />}
          <div className="footer-legal">
            <p>{t("footer.independent")}</p>
            <nav aria-label={t("footer.navigation")}>
              <Link to="/how-it-works">{t("footer.how")}</Link>
              <Link to="/privacy">{t("footer.privacy")}</Link>
              <Link to="/terms">{t("footer.terms")}</Link>
              <a href={`mailto:${site.contactEmail}`}>{t("footer.contact")}</a>
              <PwaInstallButton />
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
export function Heading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="page-heading">
      <PineGarland />
      <p className="eyebrow">
        <Sparkles size={14} /> {eyebrow}
      </p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
export function Modal({
  title,
  onClose,
  children,
  dismissOnBackdrop = true,
  variant,
}: {
  title: string;
  dismissOnBackdrop?: boolean;
  variant?: "call" | "preflight";
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (variant !== 'call') return;
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const previous = theme?.content;
    if (theme) theme.content = '#0d2925';
    return () => { if (theme && previous !== undefined) theme.content = previous; };
  }, [variant]);
  useEffect(() => {
    const before = document.activeElement as HTMLElement;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      before?.focus();
    };
  }, []);
  return (
    <dialog
      className={variant === "call" ? "call-dialog phone-dialog" : variant ? `${variant}-dialog` : undefined}
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(e) => {
        if (dismissOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-inner">
        <button
          className="icon-button modal-close"
          aria-label={t("common.closeDialog")}
          onClick={onClose}
        >
          <X />
        </button>
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
