import { useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { ApiError } from '../../app/api.js';

export function useInventory(store) {
  const subscribe = useMemo(() => (fn) => store.subscribe(fn), [store]);
  useSyncExternalStore(subscribe, () => store.revision);
  useLayoutEffect(() => {
    document.documentElement.dataset.inventoryStatus = store.status;
  }, [store.status]);
  useEffect(() => {
    const events = new AbortController();
    const listen = (target, event, fn) => target.addEventListener(event, fn, { signal: events.signal });
    const refresh = () => store.refresh();
    function idle() {
      if (
        !document.hidden &&
        !document.querySelector('dialog[open], #page-content :is(input,select,textarea):focus')
      )
        refresh();
    }
    listen(window, 'focus', idle);
    listen(document, 'visibilitychange', idle);
    listen(window, 'online', refresh);
    listen(window, 'offline', () => {
      if (store.status === 'auth') return;
      store.status = store.ready ? 'stale' : 'error';
      store.error = new ApiError('serverUnreachable');
      store.emit();
    });
    listen(window, 'inventory-session-expired', () => store.clear());
    listen(window, 'pagehide', () => flushSync(() => store.clear()));
    listen(window, 'pageshow', (event) => {
      if (event.persisted) location.reload();
    });
    listen(window, 'beforeunload', (event) => {
      if (store.pending || store.busy) {
        event.preventDefault();
        event.returnValue = '';
      }
    });
    const timer = setInterval(idle, 60000);
    refresh();
    return () => {
      clearInterval(timer);
      events.abort();
    };
  }, [store]);
}
