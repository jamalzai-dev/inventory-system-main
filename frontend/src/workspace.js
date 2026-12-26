import { createContext, useContext, useState, useRef } from 'react';
import { ApiError, createApi } from '../../app/api.js';
import { InventoryStore } from '../../app/store.js';

export const Workspace = createContext(null);
export const useWorkspace = () => useContext(Workspace);

export function createWorkspace() {
  const api = createApi({
    onUnavailable(error) {
      if (store.status === 'auth') return;
      store.status = store.ready ? 'stale' : 'error';
      store.error = error;
      store.emit();
    },
    onUnauthorized() {
      store.clear();
      location.replace('/login');
    },
  });
  const store = new InventoryStore(api, {
    getItem: (key) => sessionStorage.getItem(key),
    setItem: (key, value) => sessionStorage.setItem(key, value),
    removeItem: (key) => sessionStorage.removeItem(key),
  });
  return store;
}

// Synchronous guard covers repeated submits before React commits disabled controls.
export function useSave() {
  const { store, close, notify } = useWorkspace();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  async function save(operation, message = 'saved') {
    if (saving.current || store.blocked) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    try {
      await operation();
      notify(message);
      close();
    } catch (reason) {
      if (store.pending)
        close(); // Reveal the sole safe retry action.
      else setError(reason instanceof ApiError ? reason : new ApiError('unableSave'));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return { error, setError, busy, save };
}
