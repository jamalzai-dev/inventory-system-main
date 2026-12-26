import { useEffect, useState } from 'react';
import { date, money, number, t } from '../../../app/i18n.js';
import { stockStatus, product, inventoryValue } from '../../../app/decimal.js';
import { summarizeInventory } from '../../../app/dashboard.js';
import { useWorkspace } from '../workspace.js';
import { Button, Label, Modal, Notice, Panel, Table, Text } from '../components/ui.jsx';
import { Materials, Condition } from './Records.jsx';

export function Reports() {
  const { active, print, store, setHistory } = useWorkspace();
  const [category, setCategory] = useState('');
  const summary = summarizeInventory(active);
  return (
    <>
      <div className="filters category-print-controls">
        <label htmlFor="print-category">{t('categoryId')}</label>
        <select id="print-category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t('choose')}</option>
          {active.categories.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </select>
        <Button label="printCategory" disabled={!!store.blocked} onClick={() => print(category)} />
        <Button label="movementHistory" disabled={store.status !== 'ready'} onClick={() => setHistory({})} />
      </div>
      <div className="report-grid">
        <Panel title="status">
          <dl className="summary-list">
            {['good', 'low', 'out'].flatMap((key) => [
              <dt key={key}>{t(key)}</dt>,
              <dd key={key + '-count'}>{number(summary[key])}</dd>,
            ])}
          </dl>
        </Panel>
        <Panel title="categories">
          <dl className="summary-list">
            {summary.categories.flatMap((c) => [
              <dt key={c.id}>
                <Text value={c.name} />
              </dt>,
              <dd key={c.id + '-count'}>{number(c.count)}</dd>,
            ])}
            {!summary.categories.length && <Label as="dt" id="empty" />}
          </dl>
        </Panel>
        <Panel title="inventoryValue">
          <div className="card-body">
            <bdi className="value">{money(inventoryValue(active.materials))}</bdi>
            <Label as="p" className="muted" id="exactValueHint" />
          </div>
        </Panel>
      </div>
      <Panel title="attention">
        <Materials report rows={active.materials.filter((m) => stockStatus(m) !== 'good')} />
      </Panel>
    </>
  );
}

export function PrintReport({ snapshot }) {
  if (!snapshot) return null;
  const { materials, category, categories, generated } = snapshot;
  return (
    <section id="print-area">
      <header>
        <img src="/assets/IT_Logo.png" alt="" width="72" height="72" />
        <div>
          <Label as="h1" id="app" />
          <Label id="university" /> · <Label id="headerDepartment" />
        </div>
      </header>
      {category && (
        <h2>
          {t('categoryId')} · <Text value={category.name} />
        </h2>
      )}
      <p>
        {t('generated')} · {date(generated)}
      </p>
      <p>
        {t('inventoryValue')} · {money(inventoryValue(materials))}
      </p>
      <Label as="p" id="exactValueHint" />
      <Table
        columns={[
          'material',
          'categoryId',
          'quantity',
          'unit',
          'price',
          'lineValue',
          'location',
          'condition',
          'responsible',
          'status',
        ]}
        rows={materials.map((m) => ({
          id: m.id,
          cells: [
            <Text value={m.name} />,
            <Text value={categories.get(m.categoryId)} />,
            number(m.quantity),
            <Text value={m.unit} />,
            money(m.price),
            m.price == null ? '—' : money(product(m.quantity, m.price)),
            <Text value={m.location} />,
            <Condition value={m.condition} />,
            <Text value={m.responsible} />,
            t(stockStatus(m)),
          ],
        }))}
        empty={category ? 'emptyCategory' : 'empty'}
        hint={category ? 'emptyCategoryHint' : 'emptyHint'}
      />
    </section>
  );
}

export function History({ id, close }) {
  const { store } = useWorkspace();
  const [records, setRecords] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(null);
  async function load(after) {
    setBusy(true);
    setError(null);
    try {
      const result = await store.api.movements(id, after);
      setRecords((previous) =>
        after
          ? [...previous, ...result.data.filter((row) => !previous.some((old) => old.id === row.id))]
          : result.data,
      );
      setCursor(result.page.nextCursor);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load(null);
  }, [id]);
  return (
    <Modal kind="history" title="movementHistory" close={close}>
      <div className="stack">
        <Button label="refreshInventory" disabled={busy} onClick={() => load(null)} />
        <Notice error={error} />
        {busy && <Label id="loadingInventory" />}
        {((!busy && !error) || !!records.length) && (
          <Table
            columns={['material', 'stockAction', 'quantity', 'movementReason', 'movementTime']}
            rows={records.map((r) => ({
              id: r.id,
              cells: [
                <Text value={r.materialName} />,
                t(r.type === 'add' ? 'addStock' : 'removeStock'),
                <bdi dir="ltr">{number(r.quantityDelta)}</bdi>,
                <Text value={r.reason} />,
                date(new Date(r.createdAt)),
              ],
            }))}
          />
        )}
        {cursor && <Button label="loadMore" disabled={busy} onClick={() => load(cursor)} />}
      </div>
    </Modal>
  );
}
