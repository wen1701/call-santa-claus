import { useTranslation } from 'react-i18next';
import type { Child } from '../lib/model';
/** Call-local details; saved profiles are copied only after explicit selection. */
export function CallPreparation({ saved, children, onChange }: {
  saved: Child[]; children: Child[]; onChange: (children: Child[]) => void;
}) {
  const { t } = useTranslation();
  return <details className="call-personalization">
    <summary>{t('preparation.personalize')}</summary>
    <p className="fine-print">{t('preparation.scope')}</p>
    {saved.length > 0 && <fieldset className="participant-picker"><legend>{t('preparation.who')}</legend>
      {saved.map(child => <label key={child.id}><input type="checkbox" checked={children.some(c => c.id === child.id)} disabled={children.length >= 4 && !children.some(c => c.id === child.id)} onChange={e => onChange(e.target.checked ? [...children, { ...child }] : children.filter(c => c.id !== child.id))} />{child.name}</label>)}
    </fieldset>}
    {children.map((child, i) => <fieldset className="call-person" key={child.id}>
      <legend>{t('parents.childNumber', { number: i + 1 })}</legend>
      <label>{t('parents.firstName')}<input maxLength={30} value={child.name} autoComplete="off" onChange={e => onChange(children.map(c => c.id === child.id ? { ...c, name: e.target.value } : c))} /></label>
      <label>{t('parents.aChristmasWish')} <span>{t('parents.optional')}</span><input maxLength={250} value={child.wish} autoComplete="off" onChange={e => onChange(children.map(c => c.id === child.id ? { ...c, wish: e.target.value } : c))} /></label>
      <button className="text-button" type="button" onClick={() => onChange(children.filter(c => c.id !== child.id))}>{t('parents.removeChild', { number: i + 1 })}</button>
    </fieldset>)}
    {children.length < 4 && <button type="button" className="button secondary" onClick={() => onChange([...children, { id: crypto.randomUUID(), name: '', wish: '', deed: '' }])}>{t('parents.addAChild')}</button>}
    {children.some(c => !c.name.trim()) && <p role="status" className="fine-print">{t('preparation.nameHint')}</p>}
  </details>;
}
