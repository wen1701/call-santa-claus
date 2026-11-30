import { useEffect, useState, type CSSProperties } from 'react';

const flakes = Array.from({ length: 22 }, (_, index) => ({
  '--snow-x': `${(index * 47 + 3) % 100}%`,
  '--snow-size': `${3 + index % 4}px`,
  '--snow-duration': `${13 + index % 9}s`,
  '--snow-delay': `${-(index * 7 % 23)}s`,
  '--snow-drift': `${(index % 2 ? 1 : -1) * (18 + index % 5 * 8)}px`,
}) as CSSProperties);

export function SeasonalAtmosphere() {
  const [enabled, setEnabled] = useState(true);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReducedMotion(preference.matches);
    const visibility = () => setHidden(document.hidden);
    try { setEnabled(localStorage.getItem('santa-snow') !== 'off'); } catch { /* Snow remains optional when storage is unavailable. */ }
    motion(); visibility(); setReady(true);
    preference.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      preference.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  const snowOn = ready && enabled && !reducedMotion;
  return <>
    <div className="festive-snow" aria-hidden="true" data-active={snowOn} data-paused={hidden}>
      {flakes.map((style, index) => <i key={index} style={style} />)}
    </div>
  </>;
}

export function PineGarland() {
  return <div className="pine-garland" aria-hidden="true" />;
}
