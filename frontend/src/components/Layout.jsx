import { useLayoutEffect, useRef } from 'react';
import { t } from '../../../app/i18n.js';
import { Button, Label, Icon, Notice, trapTab } from './ui.jsx';

export const pages = {
  dashboard: 'dashboard',
  materials: 'package',
  categories: 'layers',
  suppliers: 'truck',
  reports: 'chart',
  backup: 'database',
  settings: 'settings',
};

export function Connection({ store, retry }) {
  if (store.busy)
    return <Label as="div" role="status" className="notice connection-status" id="savingInventory" />;
  if (store.journalError) return <Notice error={{ code: 'recoveryUnavailable' }} />;
  if (store.pending)
    return (
      <div role="alert" className="notice connection-status">
        <Label id="outcomeUncertain" />
        <bdi dir="ltr">{store.pending.body.operationId || store.pending.headers['Idempotency-Key']}</bdi>
        <Button label="retrySafely" onClick={retry} />
      </div>
    );
  if (store.status === 'ready') return null;
  return (
    <div role="status" className="notice connection-status">
      {store.status === 'loading' ? (
        <Label id="loadingInventory" />
      ) : (
        <>
          <Label id={store.error?.code || 'serverUnreachable'} />
          <Label id={store.ready ? 'staleReadOnly' : 'inventoryUnavailable'} />
        </>
      )}
    </div>
  );
}
export function Actions({ page, store, edit, setModal, setHistory, print }) {
  const collection = page === 'dashboard' ? 'materials' : page;
  const create = { materials: 'addMaterial', categories: 'addCategory', suppliers: 'addSupplier' }[
    collection
  ];
  return (
    <div id="page-actions">
      {create && (
        <Button
          label={create}
          icon="plus"
          className="primary"
          disabled={!!store.blocked}
          onClick={() => edit(collection)}
        />
      )}
      {page === 'materials' && (
        <>
          <Button
            label="addStock"
            disabled={!!store.blocked}
            onClick={() => setModal({ kind: 'batch', type: 'add' })}
          />
          <Button
            label="removeMaterials"
            id="remove-materials"
            disabled={!!store.blocked}
            onClick={() => setModal({ kind: 'batch', type: 'remove' })}
          />
          <Button
            label="movementHistory"
            disabled={store.status !== 'ready'}
            onClick={() => setHistory({})}
          />
        </>
      )}
      {page === 'reports' && (
        <Button label="print" className="primary" disabled={!!store.blocked} onClick={() => print()} />
      )}
      {!['settings', 'backup'].includes(page) && (
        <Button label="refreshInventory" disabled={store.busy} onClick={() => store.refresh()} />
      )}
    </div>
  );
}
export function Sidebar({ page, open, hide, navigate }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (open) ref.current.querySelector('[aria-current=page]').focus();
    document.body.classList.toggle('navigation-open', open);
    return () => document.body.classList.remove('navigation-open');
  }, [open]);
  return (
    <>
      <aside
        id="navigation"
        ref={ref}
        className={open ? 'sidebar open' : 'sidebar'}
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
        aria-label={t('workspace')}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === 'Escape') hide();
          else trapTab(e);
        }}
      >
        <div className="brand">
          <span className="logo-space">
            <img src="/assets/IT_Logo.png" alt="" />
          </span>
          <div>
            <Label as="strong" id="brand" />
            <Label as="small" id="university" />
          </div>
          <Button className="sidebar-close" icon="x" aria-label={t('close')} onClick={hide} />
        </div>
        <nav aria-label={t('workspace')}>
          {Object.entries(pages).map(([key, icon]) => (
            <button
              key={key}
              type="button"
              data-page={key}
              className={page === key ? 'active' : ''}
              aria-current={page === key ? 'page' : undefined}
              onClick={() => navigate(key)}
            >
              <Icon name={icon} />
              <Label id={key} />
            </button>
          ))}
        </nav>
      </aside>
      <div className="sidebar-backdrop" hidden={!open} onClick={hide} />
    </>
  );
}
