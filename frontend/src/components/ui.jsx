import { useLayoutEffect, useRef } from 'react';
import { t } from '../../../app/i18n.js';
import { paths } from '../../../app/icons.js';

export function Icon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="icon"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
export function Label({ id, as: Tag = 'span', ...props }) {
  return (
    <Tag {...props} data-i18n={id}>
      {t(id)}
    </Tag>
  );
}
export function Button({ label, icon, className = '', children, ...props }) {
  return (
    <button type="button" className={'button ' + className} {...props}>
      {icon && <Icon name={icon} />}
      {label && <Label id={label} />}
      {children}
    </button>
  );
}
export const Text = ({ value, dir = 'auto' }) => <bdi dir={dir}>{value || '—'}</bdi>;
export function Panel({ title, actions, className = '', children }) {
  return (
    <section className={'card ' + className}>
      <div className="card-heading">
        <Label as="h2" id={title} />
        {actions}
      </div>
      {children}
    </section>
  );
}
export function Table({ columns, rows, empty = 'empty', hint = 'emptyHint', highlight }) {
  return (
    <div className="table-wrap" tabIndex="0" role="region" aria-label={t('scrollTable')}>
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((key) => (
              <Label key={key} as="th" id={key} scope="col" role="columnheader" />
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(({ id, cells }) => (
            <tr
              role="row"
              key={id}
              data-record-id={id}
              tabIndex={highlight === id ? -1 : undefined}
              className={highlight === id ? 'record-highlight' : ''}
            >
              {columns.map((column, i) => (
                <td role="cell" key={column} data-column={column} data-label={t(column)}>
                  {cells[i]}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr role="row">
              <td role="cell" colSpan={columns.length}>
                <div className="empty">
                  <Label id={empty} as="h3" />
                  <Label id={hint} as="p" />
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
export function Notice({ error, children, id }) {
  return (
    <div className="notice error" role="alert" hidden={!error} id={id}>
      {error && <Label id={error.code || 'unableSave'} />}
      {error?.uncertain && <Label as="p" id={error.pending ? 'outcomeUncertain' : 'metadataUncertain'} />}
      {children}
    </div>
  );
}
export function trapTab(e) {
  if (e.key !== 'Tab') return;
  const controls = [
    ...e.currentTarget.querySelectorAll('button,input,select,textarea,[tabindex="0"]'),
  ].filter((el) => !el.matches(':disabled') && el.getClientRects().length);
  const first = controls[0],
    last = controls.at(-1);
  if (document.activeElement === (e.shiftKey ? first : last)) {
    e.preventDefault();
    (e.shiftKey ? last : first)?.focus();
  }
}
export function Modal({ title, children, kind = 'record', close, busy, focus, open = true }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!open) return;
    const node = ref.current,
      opener = document.activeElement;
    node.showModal();
    if (focus) node.querySelector(focus)?.focus();
    return () => {
      node.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else document.querySelector('.page-heading h1')?.focus({ preventScroll: true });
    };
  }, [open, focus]);
  return (
    <dialog
      ref={ref}
      className={kind + '-dialog'}
      aria-labelledby={kind + '-title'}
      onKeyDown={trapTab}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="dialog-heading">
        <h2 id={kind + '-title'}>{t(title)}</h2>
        {kind !== 'confirm' && <Button label="close" className="small" disabled={busy} onClick={close} />}
      </div>
      {children}
    </dialog>
  );
}
export function Footer({ close, label, disabled, busy, onConfirm }) {
  return (
    <div className="dialog-footer">
      <Button label="cancel" disabled={busy} onClick={close} />
      <Button
        label={label}
        className="primary"
        type={onConfirm ? 'button' : 'submit'}
        onClick={onConfirm}
        disabled={busy || disabled}
      />
    </div>
  );
}
