import { useWorkspace, useSave } from '../workspace.js';
import { fields, metadata, numeric, required } from './metadata.js';
import { Button, Label, Modal, Notice, Footer, Text } from '../components/ui.jsx';
import { t } from '../../../app/i18n.js';
import { units } from '../../../app/decimal.js';

function Field({ name, row, error, disabled }) {
  const {
    store: { data },
  } = useWorkspace();
  const options = name === 'categoryId' ? data.categories : name === 'supplierId' ? data.suppliers : null;
  const props = {
    name,
    id: 'field-' + name,
    disabled,
    required: required(name),
    'aria-describedby': 'form-errors',
    'aria-invalid': error?.field === name || undefined,
    inputMode: numeric(name) ? 'decimal' : undefined,
    dir: numeric(name) || ['phone', 'email', 'serial', 'purchaseDate'].includes(name) ? 'ltr' : 'auto',
    defaultValue: row?.[name] ?? (name === 'categoryId' ? data.categories[0]?.id : '') ?? '',
  };
  return (
    <div className={'field ' + (['name', 'description', 'address'].includes(name) ? 'full' : '')}>
      <label htmlFor={props.id}>
        {t(name)}
        {required(name) && <span aria-hidden="true"> *</span>}
      </label>
      {options ? (
        <select {...props}>
          <option value="">{t(name === 'categoryId' ? 'choose' : 'unspecified')}</option>
          {options.map((item) => (
            <option value={item.id} key={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      ) : name === 'description' ? (
        <textarea rows="3" {...props} />
      ) : (
        <input {...props} type={{ purchaseDate: 'date', email: 'email', phone: 'tel' }[name] || 'text'} />
      )}
    </div>
  );
}

export function RecordForm({ collection, row }) {
  const { store, edit, close, setHistory } = useWorkspace();
  const { error, setError, busy, save } = useSave();
  const title =
    (row ? 'edit' : 'add') +
    { materials: 'Material', categories: 'Category', suppliers: 'Supplier' }[collection];
  function submit(e) {
    e.preventDefault();
    if (busy || store.blocked) return;
    const result = metadata(collection, new FormData(e.currentTarget), row);
    if (result.field) {
      setError(result);
      e.currentTarget.elements.namedItem(result.field).focus();
      return;
    }
    if (row && !Object.keys(result.body).length) return close();
    save(
      () => (row ? store.update(collection, row, result.body) : store.create(collection, result.body)),
      !row && collection === 'materials' ? 'materialCreated' : 'saved',
    );
  }
  async function reload() {
    if (await store.refresh()) {
      const latest = store.data[collection].find((x) => x.id === row.id);
      if (latest) edit(collection, latest);
      else setError({ code: 'recordMissing' });
    }
  }
  return (
    <Modal title={title} close={close} busy={busy} focus="#field-name">
      <form noValidate onSubmit={submit} aria-busy={busy}>
        {!row && collection === 'materials' && <Label as="p" id="zeroStockHint" className="muted" />}
        {row && collection === 'materials' && (
          <Button label="movementHistory" disabled={busy} onClick={() => setHistory({ id: row.id })} />
        )}
        <Notice id="form-errors" error={error || (store.status !== 'ready' ? { code: 'offlineForm' } : null)}>
          {error?.code === 'recordConflict' && <Button label="reloadRecord" onClick={reload} />}
        </Notice>
        <div className="form-grid">
          {fields[collection].map((name) => (
            <Field key={name} name={name} row={row} disabled={busy} error={error} />
          ))}
        </div>
        <Footer label="save" close={close} busy={busy} disabled={!!store.blocked} />
      </form>
    </Modal>
  );
}

export function Lifecycle({ kind, row, collection }) {
  const { store, close, setModal, viewCategory } = useWorkspace();
  const { error, busy, save } = useSave();
  const archive = kind === 'archive';
  const linked = collection === 'categories' && store.data.materials.some((m) => m.categoryId === row.id);
  const positive = (collection === 'materials' || archive) && units(row.quantity) > 0n;
  const historical = collection === 'materials' && row.hasHistory;
  const action = archive ? (row.archived ? 'restoreMaterial' : 'archiveMaterial') : 'delete';
  const reason = positive
    ? archive
      ? 'archiveStockBlocked'
      : 'stockDeleteBlocked'
    : linked
      ? 'categoryDeleteBlocked'
      : historical
        ? 'historyDeleteBlocked'
        : null;
  function confirm() {
    if (reason) return;
    if (archive) save(() => store.archive(row));
    else save(() => store.remove(collection, row), 'deleted');
  }
  return (
    <Modal
      title={archive ? action : 'confirmDelete'}
      kind="confirm"
      close={close}
      busy={busy}
      focus=".dialog-footer button"
    >
      <p className="record-name">
        <Text value={row.name} />
      </p>
      <Label
        as="p"
        id={
          reason ||
          (archive ? 'archiveHint' : collection === 'suppliers' ? 'supplierDeleteHint' : 'deleteHint')
        }
      />
      {linked && <Button label="viewMaterials" onClick={() => viewCategory(row.id)} />}
      {positive && <Button label="adjustStock" onClick={() => setModal({ kind: 'adjust', row })} />}
      {!positive &&
        historical &&
        !row.archived &&
        (row.archiveSupported ? (
          <Button label="archiveMaterial" onClick={() => setModal({ kind: 'archive', row })} />
        ) : (
          <Label as="p" id="archiveUnavailable" />
        ))}
      <Notice error={error} />
      <Footer
        label={action}
        close={close}
        onConfirm={confirm}
        busy={busy}
        disabled={!!reason || !!store.blocked}
      />
    </Modal>
  );
}
