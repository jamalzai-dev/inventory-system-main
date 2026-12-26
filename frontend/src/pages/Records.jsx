import { useState } from 'react';
import { t, number } from '../../../app/i18n.js';
import { stockStatus } from '../../../app/decimal.js';
import { filterMaterials } from '../../../app/dashboard.js';
import { Button, Label, Panel, Table, Text } from '../components/ui.jsx';
import { useWorkspace } from '../workspace.js';

export function Condition({ value }) {
  return ['Good', 'Needs Repair', 'Damaged'].includes(value) ? (
    <Label id={value} className="condition" />
  ) : (
    <Text value={value} />
  );
}
function Actions({ collection, row }) {
  const { store, edit, setModal, viewCategory } = useWorkspace();
  const props = (key) => ({
    label: key,
    title: t(key),
    'aria-label': t(key) + ': ' + row.name,
    disabled: !!store.blocked,
  });
  return (
    <div className="row-actions">
      <Button {...props('edit')} icon="edit" className="small" onClick={() => edit(collection, row)} />
      {collection === 'materials' && (
        <>
          <Button
            {...props('adjustStock')}
            disabled={!!store.blocked || row.archived}
            className="small labeled-action"
            onClick={() => setModal({ kind: 'adjust', row })}
          />
          {row.archiveSupported && (
            <Button
              {...props(row.archived ? 'restoreMaterial' : 'archiveMaterial')}
              className="small labeled-action"
              onClick={() => setModal({ kind: 'archive', row })}
            />
          )}
        </>
      )}
      {collection === 'categories' && (
        <Button label="viewMaterials" className="small labeled-action" onClick={() => viewCategory(row.id)} />
      )}
      <Button
        {...props('delete')}
        className="small danger-text"
        icon="trash"
        onClick={() => setModal({ kind: 'delete', collection, row })}
      />
    </div>
  );
}

export function Materials({ rows, preview = false, report = false }) {
  const { categories, highlight } = useWorkspace();
  const columns = ['material', 'categoryId', 'quantity', 'location'];
  if (!preview && !report) columns.push('condition', 'responsible');
  columns.push('status');
  if (!report) columns.push('actions');
  return (
    <Table
      columns={columns}
      empty={report ? 'healthy' : 'empty'}
      hint={report ? 'healthyHint' : 'emptyHint'}
      highlight={highlight}
      rows={rows.map((row) => {
        const status = stockStatus(row);
        const cells = [
          <div className="record-name">
            <div>
              <Text value={row.name} />
              {row.serial && (
                <small className="muted">
                  <Text dir="ltr" value={row.serial} />
                </small>
              )}
            </div>
          </div>,
          <Text value={categories.get(row.categoryId)} />,
          <div>
            <bdi>{number(row.quantity)}</bdi> {row.unit && <Text value={row.unit} />}
            {row.reorderLevel != null && (
              <small className="muted">
                {t('reorderLevel')} · {number(row.reorderLevel)}
              </small>
            )}
          </div>,
          <Text value={row.location} />,
        ];
        if (!preview && !report)
          cells.push(<Condition value={row.condition} />, <Text value={row.responsible} />);
        cells.push(<Label id={status} className={'pill ' + status} />);
        if (!report) cells.push(<Actions collection="materials" row={row} />);
        return { id: row.id, cells };
      })}
    />
  );
}

function Directory({ collection, rows }) {
  const { store, highlight } = useWorkspace();
  const suppliers = collection === 'suppliers';
  const fields = suppliers ? ['contact', 'phone', 'email', 'address'] : ['description'];
  const relation = suppliers ? 'supplierId' : 'categoryId';
  const counts = new Map();
  for (const row of store.data.materials) counts.set(row[relation], (counts.get(row[relation]) || 0) + 1);
  return (
    <Table
      columns={[relation, ...fields, 'materials', 'actions']}
      highlight={highlight}
      rows={rows.map((row) => ({
        id: row.id,
        cells: [
          <Text value={row.name} />,
          ...fields.map((field) => (
            <Text value={row[field]} dir={['phone', 'email'].includes(field) ? 'ltr' : 'auto'} />
          )),
          number(counts.get(row.id) || 0),
          <Actions collection={collection} row={row} />,
        ],
      }))}
    />
  );
}

function Filters({ collection, preview, expanded }) {
  const { store, filters, setFilters } = useWorkspace();
  const bind = (key, fallback = '') => ({
    value: filters[key] ?? fallback,
    onChange: (e) => setFilters({ ...filters, [key]: e.target.value }),
  });
  return (
    <div
      className={preview ? 'filters preview-filters' : 'filters'}
      id={preview ? 'preview-filters' : undefined}
      hidden={preview && !expanded}
    >
      {!preview && (
        <input type="search" aria-label={t('search')} placeholder={t('searchHint')} {...bind('query')} />
      )}
      {collection === 'materials' && (
        <>
          <select aria-label={t('categoryId')} data-label="categoryId" {...bind('category')}>
            <option value="">{t('allCategories')}</option>
            {store.data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select aria-label={t('status')} data-label="status" {...bind('status')}>
            {['', 'good', 'low', 'out'].map((key) => (
              <option key={key} value={key}>
                {t(key || 'allStatuses')}
              </option>
            ))}
          </select>
          <select
            aria-label={t('sortBy')}
            className="material-sort"
            data-label="sortBy"
            {...bind('sort', 'recent')}
          >
            {['recent', 'name', 'category', 'quantity', 'status'].map((key) => (
              <option key={key} value={key}>
                {t('sort_' + key)}
              </option>
            ))}
          </select>
          {!preview && store.data.materials.some((m) => m.archiveSupported) && (
            <label className="archive-filter">
              <input
                type="checkbox"
                checked={!!filters.archived}
                onChange={(e) => setFilters({ ...filters, archived: e.target.checked })}
              />
              <Label id="archivedMaterials" />
            </label>
          )}
        </>
      )}
    </div>
  );
}

export function Records({ collection, preview = false }) {
  const { store, active, filters, navigate } = useWorkspace();
  const [expanded, setExpanded] = useState(false);
  const normalize = (s) => (s || '').normalize('NFKC').toLocaleLowerCase().trim();
  const needle = normalize(filters.query);
  const data = filters.archived
    ? { ...active, materials: store.data.materials.filter((m) => m.archived) }
    : active;
  const rows =
    collection === 'materials'
      ? filterMaterials(data, filters)
      : data[collection].filter((row) =>
          ['name', 'description', 'contact', 'phone', 'email', 'address'].some((k) =>
            normalize(row[k]).includes(needle),
          ),
        );
  const visible = preview ? rows.slice(0, 6) : rows;
  const results = (
    <>
      <Filters collection={collection} preview={preview} expanded={expanded} />
      {collection === 'materials' ? (
        <Materials rows={visible} preview={preview} />
      ) : (
        <Directory collection={collection} rows={rows} />
      )}
      <p className="result-count" aria-live="polite">
        {t(preview ? 'previewCount' : 'count', { count: number(visible.length), total: number(rows.length) })}
      </p>
    </>
  );
  if (!preview) return <section className="card">{results}</section>;
  return (
    <Panel
      title="materialInventory"
      className="inventory-preview"
      actions={
        <div className="card-actions">
          <Button
            label="filter"
            icon="filter"
            aria-controls="preview-filters"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          />
          <Button label="seeAll" onClick={() => navigate('materials', filters)} />
        </div>
      }
    >
      {results}
    </Panel>
  );
}
