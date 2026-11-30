import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Video, VideoOff } from 'lucide-react';
import { LocalCamera } from '../lib/local-camera';

export function LocalCameraPreview() {
  const { t } = useTranslation();
  const owner = useRef(new LocalCamera());
  const mounted = useRef(true);
  const preview = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    mounted.current = true;
    const stop = () => { owner.current.stop(); setStream(null); };
    window.addEventListener('pagehide', stop);
    return () => { mounted.current = false; owner.current.stop(); window.removeEventListener('pagehide', stop); };
  }, []);
  useEffect(() => {
    const el = preview.current;
    if (!el || !stream) return;
    el.srcObject = stream;
    const ended = () => { owner.current.stop(); setStream(null); };
    stream.getVideoTracks().forEach(track => track.addEventListener('ended', ended));
    return () => { el.srcObject = null; stream.getVideoTracks().forEach(track => track.removeEventListener('ended', ended)); };
  }, [stream]);
  async function toggle() {
    if (stream) { owner.current.stop(); setStream(null); return; }
    setBusy(true); setError(false);
    try {
      const next = await owner.current.start(() => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 420 } } }));
      if (mounted.current && next) setStream(next);
    } catch { if (mounted.current) setError(true); }
    finally { if (mounted.current) setBusy(false); }
  }
  return <aside className="local-camera" data-active={!!stream} aria-label={t('video.localPreview')}>
    {stream && <video ref={preview} autoPlay muted playsInline aria-label={t('video.localPreview')} />}
    <button className="camera-toggle" disabled={busy} aria-pressed={!!stream} onClick={() => void toggle()} aria-label={t(stream ? 'video.cameraOff' : 'video.cameraOn')}>
      {stream ? <VideoOff size={18} /> : <Video size={18} />}<span className="call-sr-only">{t(busy ? 'video.cameraWaiting' : stream ? 'video.cameraOff' : 'video.cameraOn')}</span>
    </button>
    <small className="call-sr-only">{t('video.onlyYou')}</small>
    {error && <p role="status">{t('video.cameraError')}</p>}
  </aside>;
}
