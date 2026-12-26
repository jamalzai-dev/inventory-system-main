import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { setLanguage, t } from '../../app/i18n.js';
import { ApiError } from '../../app/api.js';
import { Workspace } from './workspace.js';
import { Button, Label, Notice } from './components/ui.jsx';
import { useInventory } from './useInventory.js';
import { pages, Sidebar, Actions, Connection } from './components/Layout.jsx';
import Search from './components/Search.jsx';
import Update from './components/Update.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { Records } from './pages/Records.jsx';
import { Exports, Settings } from './pages/Preferences.jsx';
import { History, PrintReport, Reports } from './pages/Reports.jsx';
import { Lifecycle, RecordForm } from './forms/Record.jsx';
import { Adjustment, Batch } from './forms/Stock.jsx';

const route = () => (Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard');
const readPrefs = () => ({
  lang: document.documentElement.lang,
  dark: document.documentElement.dataset.theme === 'dark',
});
const categoryMap = (data) => new Map(data.categories.map((c) => [c.id, c.name]));

export default function App({ store }) {
  useInventory(store);
  const [prefs, setPrefs] = useState(readPrefs);
  const [screen, setScreen] = useState(() => ({ page: route() }));
  const { page, highlight } = screen;
  const [filters, setFilters] = useState({});
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [historyView, setHistory] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const timer = useRef(),
    menu = useRef(),
    heading = useRef(),
    request = useRef(0);
  const active = useMemo(
    () => ({ ...store.data, materials: store.data.materials.filter((m) => !m.archived) }),
    [store.data],
  );
  const categories = useMemo(() => categoryMap(store.data), [store.data]);
  const close = () => setModal(null);
  function notify(id) {
    clearTimeout(timer.current);
    setToast(id);
    timer.current = setTimeout(() => setToast(null), 4500);
  }
  function changePrefs(next) {
    setLanguage(next.lang);
    setPrefs(next);
    try {
      localStorage.setItem('university_it_preferences', JSON.stringify(next));
    } catch {
      notify('preferenceFailed');
    }
  }
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = prefs.lang;
    html.dir = prefs.lang === 'ps' ? 'rtl' : 'ltr';
    html.dataset.theme = prefs.dark ? 'dark' : 'light';
    document.title = t('app');
  }, [prefs]);
  async function run(fn) {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e);
    }
  }
  function navigate(next, initial = {}, id, push = true) {
    if (push && location.hash !== '#' + next) history.pushState(null, '', '#' + next);
    request.current++;
    setScreen({ page: next, highlight: id });
    setFilters(initial);
    setOpen(false);
    setError(null);
    setSnapshot(null);
    if (!document.querySelector('dialog[open]')) store.refresh();
  }
  useEffect(() => {
    const media = matchMedia('(max-width:900px)');
    const resize = () => setOpen(false);
    const change = () => {
      if (location.hash !== '#main') navigate(route(), {}, null, false);
    };
    window.addEventListener('hashchange', change);
    media.addEventListener('change', resize);
    return () => {
      window.removeEventListener('hashchange', change);
      media.removeEventListener('change', resize);
      clearTimeout(timer.current);
    };
  }, []);
  useLayoutEffect(() => {
    if (!request.current) return;
    const target = document.querySelector('.record-highlight');
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    } else {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [screen]);
  function viewCategory(id) {
    const rows = store.data.materials.filter((m) => m.categoryId === id);
    close();
    navigate('materials', { category: id, archived: rows.length > 0 && rows.every((m) => m.archived) });
  }
  function edit(collection, record) {
    if (store.blocked) return;
    if (collection === 'materials' && !store.data.categories.length) {
      notify('categoryFirst');
      navigate('categories');
      return;
    }
    const seq = ++request.current;
    run(async () => {
      const row = record && collection === 'materials' ? await store.api.material(record.id) : record;
      if (seq === request.current && !store.blocked) setModal({ kind: 'edit', collection, row, seq });
    });
  }
  function print(id = null) {
    run(async () => {
      if (id === '') {
        document.getElementById('print-category').focus();
        throw new ApiError('selectPrintCategory');
      }
      if (!(await store.refresh()) || store.blocked) throw new ApiError('mutationBlocked');
      const category = store.data.categories.find((c) => c.id === id);
      if (id && !category) throw new ApiError('selectPrintCategory');
      const materials = store.data.materials.filter((m) => !m.archived && (!category || m.categoryId === id));
      flushSync(() =>
        setSnapshot({ materials, category, categories: categoryMap(store.data), generated: new Date() }),
      );
      window.print();
    });
  }
  async function retry() {
    if (!(await store.refresh())) throw new ApiError('serverUnreachable');
    await store.retry();
    notify('saved');
  }
  if (store.status === 'auth') return null;
  const context = {
    store,
    active,
    categories,
    edit,
    navigate,
    filters,
    setFilters,
    highlight,
    viewCategory,
    setModal,
    close,
    setHistory,
    notify,
    run,
    prefs,
    changePrefs,
    print,
  };
  return (
    <Workspace.Provider value={context}>
      <a className="skip-link" href="#main">
        {t('skip')}
      </a>
      <Sidebar
        page={page}
        open={open}
        hide={() => {
          setOpen(false);
          requestAnimationFrame(() => menu.current?.focus());
        }}
        navigate={navigate}
      />
      <main id="main" tabIndex="-1" inert={open}>
        <header className="topbar">
          <div className="header-context">
            <Button
              ref={menu}
              className="menu-button"
              aria-controls="navigation"
              aria-expanded={open}
              aria-label={t('menu')}
              icon="menu"
              onClick={() => setOpen(true)}
            />
            <Label id="headerDepartment" />
          </div>
          <Search data={active} ready={store.status === 'ready'} navigate={navigate} />
        </header>
        <div className="content">
          <Notice error={error} />
          <Connection store={store} retry={() => run(retry)} />
          <Update store={store} />
          <div className="page-heading">
            <div>
              <h1 tabIndex="-1" ref={heading}>
                {t(page)}
              </h1>
            </div>
            <Actions page={page} {...context} />
          </div>
          <div id="page-content">
            {page === 'settings' ? (
              <Settings />
            ) : page === 'backup' ? (
              <Exports />
            ) : !store.ready ? null : page === 'dashboard' ? (
              <Dashboard />
            ) : page === 'reports' ? (
              <Reports />
            ) : (
              <Records key={page} collection={page} />
            )}
          </div>
        </div>
      </main>
      {modal?.kind === 'edit' && <RecordForm key={modal.seq} {...modal} />}
      {modal?.kind === 'adjust' && <Adjustment {...modal} />}
      {modal?.kind === 'batch' && <Batch {...modal} />}
      {['archive', 'delete'].includes(modal?.kind) && <Lifecycle key={modal.kind} {...modal} />}
      {historyView && <History {...historyView} close={() => setHistory(null)} />}
      <div className="toast" role="status" hidden={!toast}>
        {toast && <Label id={toast} />}
      </div>
      <PrintReport snapshot={snapshot} />
    </Workspace.Provider>
  );
}
