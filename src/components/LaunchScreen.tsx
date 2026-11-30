import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import images from '../lib/launch-images.json';
import '../launch.css';

const installed = '(display-mode: standalone), (display-mode: fullscreen)';

/** Reuse the native artwork so the browser handoff does not redraw the brand. */
export function LaunchScreen() {
  const { t } = useTranslation();
  const picture = useRef<HTMLImageElement>(null);
  const [phase, setPhase] = useState<'visible' | 'leaving' | 'done'>('visible');
  useEffect(() => {
    if (!window.matchMedia(installed).matches) { setPhase('done'); return; }
    let cancelled = false;
    let leaving = false;
    let leaveTimer: ReturnType<typeof setTimeout> | undefined;
    let removeTimer: ReturnType<typeof setTimeout> | undefined;
    const leave = () => {
      if (cancelled || leaving) return;
      leaving = true;
      setPhase('leaving');
      removeTimer = setTimeout(() => { if (!cancelled) setPhase('done'); }, 180);
    };
    // Bound failure independently of image decode; never wait for APIs or SDKs.
    const deadline = setTimeout(leave, 4000);
    void picture.current?.decode().catch(() => undefined).then(() => {
      if (cancelled || leaving) return;
      clearTimeout(deadline);
      // Give the requested brand screen one brief, readable appearance.
      leaveTimer = setTimeout(leave, 600);
    });
    return () => {
      cancelled = true;
      clearTimeout(deadline);
      clearTimeout(leaveTimer);
      clearTimeout(removeTimer);
    };
  }, []);
  if (phase === 'done') return null;
  return <>
    <div className="launch-screen" data-phase={phase} role="status" aria-label={`${t('common.callSantaClaus')} — ${t('launch.poweredBy')} Agora`}>
      <picture>
        {images.map(image => <source key={image.media} media={`${image.media} and (display-mode: standalone), ${image.media} and (display-mode: fullscreen)`} srcSet={image.href} />)}
        <source media={installed} srcSet="/brand/launch/launch-1179x2556-v1.png" />
        <img ref={picture} src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" width="1179" height="2556" alt="" loading="eager" decoding="sync" />
      </picture>
    </div>
    <noscript><style>{'.launch-screen { display: none !important; }'}</style></noscript>
  </>;
}
