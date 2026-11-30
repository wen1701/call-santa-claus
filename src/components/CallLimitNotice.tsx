import { Clock3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CallLimit } from '../lib/call-quota';
export function resetTime(value: string | undefined, language: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  return new Intl.DateTimeFormat(language, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(value));
}
export function CallLimitNotice({ limit }: { limit: CallLimit }) {
  const { t, i18n } = useTranslation();
  if (limit.remaining > 0) return <p className="call-allowance"><Clock3 size={15} aria-hidden="true" />{t(limit.kind === 'network' ? 'feedback.networkRemaining' : 'feedback.callsRemaining', { count: limit.remaining })}</p>;
  return <section className="call-problem" role="status">
    <strong>{t('feedback.dailyLimitTitle')}</strong>
    <p>{t(limit.kind === 'network' ? 'errors.networkCallLimit' : 'errors.todaysCallLimitHasBeenReachedPlease')}</p>
    <p>{t('feedback.resetsAt', { time: resetTime(limit.resetsAt, i18n.language) })}</p>
  </section>;
}
