import { useEffect, useState } from 'react';
import { Button, Label } from './ui.jsx';

export default function Update({ store }) {
  const [message, setMessage] = useState(null);
  const [registration, setRegistration] = useState(null);
  const safe = () =>
    !store.pending &&
    !store.busy &&
    !store.journalError &&
    !document.querySelector('dialog[open], #page-content :is(input,select,textarea):focus');
  useEffect(() => {
    if (!isSecureContext || !('serviceWorker' in navigator)) return;
    const abort = new AbortController();
    const options = { signal: abort.signal };
    let requested = false;
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        if (!requested) return;
        requested = false;
        if (safe()) location.reload();
        else setMessage('finishBeforeUpdate');
      },
      options,
    );
    navigator.serviceWorker
      .register('/service-worker.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        if (abort.signal.aborted) return;
        const show = () => {
          if (reg.waiting) setMessage('updateAvailable');
        };
        setRegistration({
          activate() {
            if (!reg.waiting) return location.reload();
            requested = true;
            reg.waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
          },
        });
        function watch() {
          const worker = reg.installing;
          worker?.addEventListener(
            'statechange',
            () => {
              if (worker.state === 'installed' && navigator.serviceWorker.controller) show();
            },
            options,
          );
        }
        show();
        watch();
        reg.addEventListener('updatefound', watch, options);
        let checked = Date.now();
        window.addEventListener(
          'focus',
          () => {
            if (Date.now() - checked > 3600000) {
              checked = Date.now();
              void reg.update().catch(() => {});
            }
          },
          options,
        );
      })
      .catch(() => {
        /* Online access still works if installation is disabled. */
      });
    return () => abort.abort();
  }, [store]);
  return (
    message && (
      <div role="status" className="notice connection-status">
        <Label id={message} />
        <Button
          label="updateApp"
          onClick={() => (safe() ? registration.activate() : setMessage('finishBeforeUpdate'))}
        />
      </div>
    )
  );
}
