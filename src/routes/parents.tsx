import { toast } from "sonner";
import { PwaInstallCard } from "../components/PwaSupport";
import { pageHead } from "../lib/seo";
import { useTranslation } from "react-i18next";
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Plus, Trash2, Check } from "lucide-react";
import { Modal, useFamily, useRequest } from "../components/App";
import { childSchema, type Child, type CallInput } from "../lib/schema";
import "../settings.css";

export const Route = createFileRoute("/parents")({
  head: () => pageHead("settings"),
  component: SettingsPage,
});
function SettingsPage() {
  const { t } = useTranslation();
  const { ready } = useFamily();
  return <div className="settings-page">
    <header className="settings-heading"><h1>{t("parents.settingsTitle")}</h1><p>{t("parents.settingsIntro")}</p></header>
    {ready ? <Settings /> : <p role="status">{t("parents.loadingSettings")}</p>}
    <details className="panel settings-extra"><summary>{t("parents.installApp")}</summary><PwaInstallCard /></details>
  </div>;
}
function Settings() {
  const { t } = useTranslation();
  const request = useRequest();
  const { prefs, save, refresh } = useFamily();
  const [children, setChildren] = useState<Child[]>(prefs.children);
  const [language, setLanguage] = useState(prefs.language);
  const [saved, setSaved] = useState(JSON.stringify(prefs));
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const focusChild = useRef<string | null>(null);
  const dirty = JSON.stringify({ children, language }) !== saved;
  useEffect(() => {
    if (focusChild.current) {
      const input = document.getElementById(`child-name-${focusChild.current}`);
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: "center", behavior: "instant" });
      focusChild.current = null;
    }
  }, [children.length]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      // Ignore pinch zoom; follow the visible keyboard viewport on mobile Safari.
      const inset = viewport && viewport.scale === 1 ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      setKeyboardInset(inset > 120 ? inset : 0);
    };
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    return () => { viewport?.removeEventListener("resize", update); viewport?.removeEventListener("scroll", update); };
  }, []);
  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: dirty,
    withResolver: true,
  });
  function update(id: string, key: keyof Child, value: string | number | undefined) {
    setChildren(current => current.map(c => c.id === id ? { ...c, [key]: value } : c));
    setMessage("");
  }
  function submit() {
    if (!dirty || clearing) return;
    const parsed = children.map(c => childSchema.safeParse(c));
    if (parsed.some(c => !c.success)) {
      setMessage(t("parents.pleaseCheckEachNameAndAge3"));
      const index = parsed.findIndex(c => !c.success);
      const field = parsed[index].error?.issues[0]?.path[0] === "age" ? "age" : "name";
      document.getElementById(`child-${field}-${children[index].id}`)?.focus();
      return;
    }
    const next = { children: parsed.map(c => c.data!), language };
    const stored = save(next);
    if (stored) {
      setChildren(next.children);
      setSaved(JSON.stringify(next));
      setMessage("");
      (document.activeElement as HTMLElement)?.blur();
      toast.success(t("feedback.settingsSaved"), { id: "settings" });
    } else {
      setMessage(t("common.settingsNotStored"));
      toast.error(t("common.settingsNotStored"), { id: "settings" });
    }
  }
  async function clear() {
    if (clearing) return;
    setClearing(true);
    try {
      await request("/account/delete", {});
      const next = { children: [], language: "en" as const };
      const stored = save(next);
      setChildren([]); setLanguage("en");
      if (stored) setSaved(JSON.stringify(next));
      await refresh();
      setMessage(stored ? "" : t("common.settingsNotStored"));
      toast[stored ? "success" : "error"](t(stored ? "feedback.dataCleared" : "feedback.actionFailed"), { id: "settings" });
      setDeleting(false);
    } catch (e) {
      setMessage((e as Error).message);
      toast.error(t("feedback.actionFailed"), { id: "settings", description: (e as Error).message });
    } finally { setClearing(false); }
  }
  return <>
    {blocker.status === "blocked" && <Modal title={t("parents.leaveTitle")} onClose={() => blocker.reset()}>
      <p>{t("parents.leaveHint")}</p>
      <div className="settings-leave-actions">
        <button className="button primary" onClick={() => blocker.reset()}>{t("parents.keepEditing")}</button>
        <button className="button secondary" onClick={() => blocker.proceed()}>{t("parents.discardChanges")}</button>
      </div>
    </Modal>}
    <form id="call-settings" className="settings-form" onSubmit={e => { e.preventDefault(); submit(); }}
      onInvalid={() => { setMessage(t("parents.pleaseCheckEachNameAndAge3")); }}>
      <section className="panel">
        <h2>{t("parents.childrenTitle")}</h2>
        <p>{t("parents.childrenHint")}</p>
        {children.map((c, i) => <fieldset className="child-form" key={c.id}>
          <legend>{t("parents.childNumber", { number: i + 1 })}</legend>
          <button type="button" className="icon-button remove-child" aria-label={t("parents.removeChild", { number: i + 1 })}
            onClick={() => { setChildren(children.filter(x => x.id !== c.id)); setMessage(""); }}><Trash2 size={18} /></button>
          <div className="form-row">
            <label>{t("parents.firstName")}<input id={`child-name-${c.id}`} required maxLength={30} autoComplete="off" enterKeyHint="next" value={c.name} onChange={e => update(c.id, "name", e.target.value)} placeholder={t("parents.nameExample")} /></label>
            <label>{t("parents.age")}<input id={`child-age-${c.id}`} type="number" inputMode="numeric" min={3} max={17} value={c.age ?? ""} onChange={e => update(c.id, "age", e.target.value === "" ? undefined : Number(e.target.value))} aria-label={t("parents.optionalAge")} /></label>
          </div>
          <label>{t("parents.aChristmasWish")}<span>{t("parents.optional")}</span><input maxLength={250} enterKeyHint="done" value={c.wish} onChange={e => update(c.id, "wish", e.target.value)} placeholder={t("parents.wishExample")} /></label>
          <details className="child-extra"><summary>{t("parents.somethingToCelebrate")} <span>{t("parents.optional")}</span></summary>
            <label><span className="sr-only">{t("parents.somethingToCelebrate")}</span><textarea maxLength={250} rows={2} value={c.deed} onChange={e => update(c.id, "deed", e.target.value)} placeholder={t("parents.deedExample")} /></label>
          </details>
        </fieldset>)}
        {children.length < 4 && <button type="button" className="button secondary add-child" onClick={() => {
          const id = crypto.randomUUID(); focusChild.current = id;
          setChildren([...children, { id, name: "", age: 6, wish: "", deed: "" }]);
        }}><Plus size={18} />{t("parents.addAChild")}</button>}
      </section>
      <section className="panel">
        <fieldset className="language-field"><legend>{t("parents.callLanguage")}</legend>
          <div className="language-options">{Object.entries(t("languages", { returnObjects: true }) as Record<string, string>).map(([key, label]) =>
            <label className="language-option" key={key}><input type="radio" name="call-language" value={key} checked={language === key} onChange={() => setLanguage(key as CallInput["language"])} /><span>{label}<Check size={17} aria-hidden="true" /></span></label>
          )}</div>
        </fieldset>
      </section>
      <div className={`settings-save${keyboardInset ? " keyboard-open" : ""}`} style={{ "--keyboard-inset": `${keyboardInset}px` } as CSSProperties}>
        <div role="status" className={message ? "save-error" : "save-status"}>{message || t(dirty ? "parents.unsaved" : "parents.saved")}</div>
        <button className="button primary" type="submit" disabled={!dirty || clearing}><Check size={18} />{t("parents.saveSettings")}</button>
      </div>
    </form>
    <details className="panel settings-extra"><summary>{t("parents.privacyAndData")}</summary>
      <p>{t("parents.localDetails")}</p>
      <p>{t("parents.browserBalance")}</p>
      <Link className="text-button" to="/privacy">{t("footer.privacy")}</Link>
      <button type="button" className="text-button danger" onClick={() => setDeleting(true)}>{t("parents.clearFamilyData")}</button>
      {deleting && <div className="notice" role="group" aria-label={t("parents.clearFamilyData")}>
        <p>{t("parents.thisRemovesFamilyProfilesCallHistoryAnd")}</p>
        <button className="button secondary" disabled={clearing} onClick={() => setDeleting(false)}>{t("parents.keepMyData")}</button>
        <button className="text-button danger" disabled={clearing} onClick={clear}>{t("parents.yesClearIt")}</button>
      </div>}
    </details>
  </>;
}
