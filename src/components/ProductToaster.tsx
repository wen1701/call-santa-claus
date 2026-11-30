import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Toaster, toast } from 'sonner';
import { useTranslation } from 'react-i18next';

/** Keep a single toaster inside the active native dialog's top layer. */
export function ProductToaster() {
  const { t } = useTranslation();
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [inDialog, setInDialog] = useState(false);
  useEffect(() => {
    const host = document.createElement('div');
    host.dataset.productToasts = '';
    const place = () => {
      const dialog = document.querySelector<HTMLDialogElement>('dialog[open]');
      const parent = dialog ?? document.body;
      if (host.parentElement !== parent) parent.appendChild(host);
      setInDialog(!!dialog);
    };
    place(); setContainer(host);
    const observer = new MutationObserver(place);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    let offline = !navigator.onLine;
    const disconnected = () => { offline = true; toast.warning(t('feedback.offlineTitle'), { id: 'network', description: t('feedback.offlineBody'), duration: Infinity }); };
    const connected = () => { if (offline) toast.success(t('feedback.onlineTitle'), { id: 'network', description: t('feedback.onlineBody') }); offline = false; };
    if (offline) disconnected();
    window.addEventListener('offline', disconnected); window.addEventListener('online', connected);
    return () => { observer.disconnect(); host.remove(); window.removeEventListener('offline', disconnected); window.removeEventListener('online', connected); toast.dismiss('network'); };
  }, [t]);
  if (!container) return null;
  return createPortal(<Toaster theme="light" position={inDialog ? 'top-center' : 'bottom-right'} closeButton visibleToasts={2} duration={4500}
    offset={{ bottom: 24, top: 16 }} mobileOffset={{ bottom: 'calc(88px + env(safe-area-inset-bottom))', top: 'calc(16px + env(safe-area-inset-top))', left: 16, right: 16 }}
    containerAriaLabel={t('feedback.notifications')} toastOptions={{ closeButtonAriaLabel: t('feedback.dismiss'), className: 'product-toast' }} />, container);
}
