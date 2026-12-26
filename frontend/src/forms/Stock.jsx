import { useLayoutEffect, useRef, useState } from 'react';
import { t, number } from '../../../app/i18n.js';
import { stockPreview } from '../../../app/stock-input.js';
import { useWorkspace, useSave } from '../workspace.js';
import { Button, Footer, Modal, Notice, Table, Text } from '../components/ui.jsx';

function preview(row, quantity, type) {
  if (!row || row.archived) return { code: row ? 'materialArchived' : 'recordMissing' };
  try {
    return stockPreview(row.quantity, quantity, type);
  } catch (e) {
    return { code: e.message === 'invalidDecimal' ? 'removalQuantity' : e.message };
  }
}
function Quantity({ id, label, value, change, result, disabled, direct = false }) {
  const resultId = direct ? 'adjust-result' : 'result-' + id;
  return (
    <div className="field">
      <label htmlFor={id}>{t(label)} *</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        required
        dir="ltr"
        value={value}
        aria-invalid={!!value && !!result.code}
        aria-describedby={resultId}
        disabled={disabled}
        onChange={(e) => change(e.target.value)}
      />
      <p id={resultId} role="status" className={'stock-result' + (result.code ? ' invalid' : '')}>
        {value && (result.code ? t(result.code) : t('resultingQuantity') + ' · ' + number(result.result))}
      </p>
    </div>
  );
}
function Available({ row }) {
  return (
    <p className="stock-available">
      {t('availableQuantity')} ·{' '}
      <strong>
        {number(row.quantity)} <Text value={row.unit || t('units')} />
      </strong>
    </p>
  );
}
const saved = (type) => (type === 'add' ? 'stockSaved' : 'removalSaved');

export function Adjustment({ row }) {
  const { store, close } = useWorkspace();
  const { save, error, setError, busy } = useSave();
  const [type, setType] = useState('remove');
  const [quantity, setQuantity] = useState('');
  const current = store.data.materials.find((m) => m.id === row.id);
  const result = preview(current, quantity, type);
  function submit(e) {
    e.preventDefault();
    if (result.code) return;
    const reason = e.currentTarget.elements.reason.value.trim() || null;
    save(() => store.stock(type, [{ materialId: row.id, quantity: result.quantity }], reason), saved(type));
  }
  return (
    <Modal title="adjustStock" close={close} busy={busy} focus="#adjust-quantity">
      <form id="adjust-form" noValidate onSubmit={submit} aria-busy={busy}>
        <h3>
          <Text value={row.name} />
        </h3>
        {current && <Available row={current} />}
        <div className="stock-choices" role="group" aria-label={t('adjustStock')}>
          {['add', 'remove'].map((key) => (
            <Button
              key={key}
              data-type={key}
              aria-pressed={type === key}
              disabled={busy}
              label={key === 'add' ? 'addStock' : 'removeStock'}
              onClick={() => {
                setType(key);
                setError(null);
                document.getElementById('adjust-quantity').focus();
              }}
            />
          ))}
        </div>
        <Quantity
          direct
          id="adjust-quantity"
          label="quantity"
          value={quantity}
          change={(q) => {
            setQuantity(q);
            setError(null);
          }}
          result={result}
          disabled={busy}
        />
        <div className="field">
          <label htmlFor="adjust-reason">{t('optionalReason')}</label>
          <input name="reason" id="adjust-reason" disabled={busy} maxLength={500} />
        </div>
        <Notice
          id="adjust-errors"
          error={error || (store.status !== 'ready' ? { code: 'offlineForm' } : null)}
        />
        <Footer
          label={type === 'add' ? 'confirmAddition' : 'confirmRemoval'}
          close={close}
          busy={busy}
          disabled={!!store.blocked || !!result.code}
        />
      </form>
    </Modal>
  );
}

function Picker({ select }) {
  const { active, categories } = useWorkspace();
  const [query, setQuery] = useState('');
  const [id, setId] = useState('');
  const matches = active.materials.filter((m) =>
    [m.name, m.serial, m.location, categories.get(m.categoryId)].some((v) =>
      (v || '').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
    ),
  );
  const chosen = matches.find((m) => m.id === id);
  return (
    <>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="removal-search">{t('search')}</label>
          <input
            id="removal-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setId('');
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="removal-material">{t('material')}</label>
          <select id="removal-material" value={chosen?.id || ''} onChange={(e) => setId(e.target.value)}>
            <option value="">{t('selectMaterial')}</option>
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.serial || m.location || '—'}
              </option>
            ))}
          </select>
        </div>
      </div>
      {chosen && <Available row={chosen} />}
      <Button id="add-removal" label="selectMaterial" onClick={() => select(chosen)} />
    </>
  );
}
const inputId = (id) => 'removal-quantity-' + id;
export function Batch({ type }) {
  const { store, close } = useWorkspace();
  const { busy, error, setError, save } = useSave();
  const [draft, setDraft] = useState([]);
  const [review, setReview] = useState(false);
  const [reason, setReason] = useState('');
  const nextFocus = useRef(null);
  const items = draft.map(({ row, value }) => {
    const current = store.data.materials.find((m) => m.id === row.id);
    return { row: current || row, value, result: preview(current, value, type) };
  });
  const adding = type === 'add';
  const amount = adding ? 'quantity' : 'removalAmount';
  const confirm = adding ? 'addStock' : 'confirmRemoval';
  useLayoutEffect(() => {
    if (nextFocus.current) document.getElementById(nextFocus.current)?.focus();
    nextFocus.current = null;
  }, [draft]);
  function select(row) {
    if (!row) {
      setError({ code: 'removalEmpty' });
      document.getElementById('removal-material').focus();
      return;
    }
    const field = document.getElementById(inputId(row.id));
    if (field) return field.focus();
    if (draft.length >= 25) return setError({ code: 'batchLimit' });
    nextFocus.current = inputId(row.id);
    setError(null);
    setDraft([...draft, { row, value: '' }]);
  }
  function submit(e) {
    e.preventDefault();
    if (review || busy || store.blocked) return;
    if (!draft.length) return setError({ code: 'removalEmpty' });
    for (const { row } of items) {
      const input = document.getElementById(inputId(row.id));
      const result = preview(
        store.data.materials.find((m) => m.id === row.id),
        input.value,
        type,
      );
      if (result.code) {
        setError(result);
        input.focus();
        return;
      }
    }
    if (items.some((i) => i.result.code)) return;
    setError(null);
    setReview(true);
  }
  function commit() {
    if (!review || items.some((i) => i.result.code)) return;
    const entries = items.map(({ row, result }) => ({ materialId: row.id, quantity: result.quantity }));
    save(() => store.stock(type, entries, reason.trim() || null), saved(type));
  }
  function back() {
    setReview(false);
    setError(null);
  }
  return (
    <>
      <Modal
        title={adding ? 'addStock' : 'removeMaterials'}
        open={!review}
        close={close}
        focus="#removal-search"
      >
        <form id="removal-form" noValidate onSubmit={submit}>
          <Notice
            id="removal-errors"
            error={!review && (error || (store.status !== 'ready' ? { code: 'offlineForm' } : null))}
          />
          <Picker select={select} />
          <div className="stack removal-rows">
            {items.map(({ row, result, value }, i) => (
              <section className="card card-body" key={row.id} data-removal-id={row.id}>
                <div>
                  <h3>
                    <Text value={row.name} />
                  </h3>
                  <small>
                    <Text value={row.serial || row.location} />
                  </small>
                  <Available row={row} />
                </div>
                <Quantity
                  id={inputId(row.id)}
                  label={amount}
                  value={value}
                  result={result}
                  change={(q) => {
                    setError(null);
                    setDraft(draft.map((item, j) => (i === j ? { ...item, value: q } : item)));
                  }}
                />
                <Button
                  label="excludeRemoval"
                  className="small"
                  onClick={() => {
                    nextFocus.current = 'removal-material';
                    setDraft(draft.filter((_, j) => i !== j));
                    setError(null);
                  }}
                />
              </section>
            ))}
          </div>
          <div className="field">
            <label htmlFor="stock-reason">{t('reason')}</label>
            <textarea
              id="stock-reason"
              rows={2}
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <Footer label={adding ? 'reviewStock' : 'reviewRemoval'} close={close} disabled={!!store.blocked} />
        </form>
      </Modal>
      {review && (
        <Modal title={confirm} kind="confirm" close={back} busy={busy} focus=".dialog-footer button">
          <Table
            columns={['material', 'availableQuantity', amount, 'resultingQuantity']}
            rows={items.map(({ row, result }) => ({
              id: row.id,
              cells: [
                <Text value={row.name} />,
                <span>
                  {number(row.quantity)} <Text value={row.unit || t('units')} />
                </span>,
                number(result.quantity),
                result.code ? t(result.code) : number(result.result),
              ],
            }))}
          />
          {reason && (
            <p>
              <Text value={reason} />
            </p>
          )}
          <Notice error={error || (store.status !== 'ready' ? { code: 'offlineForm' } : null)} />
          <Footer
            label={confirm}
            close={back}
            busy={busy}
            onConfirm={commit}
            disabled={!!store.blocked || items.some((i) => i.result.code)}
          />
        </Modal>
      )}
    </>
  );
}
