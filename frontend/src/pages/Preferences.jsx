import { KEY, RECOVERY_KEY, LEGACY_KEYS } from '../../../app/data.js';
import { logout } from '../../../app/auth.js';
import { useWorkspace } from '../workspace.js';
import { Button, Label, Panel } from '../components/ui.jsx';

function archive() {
  const records = Object.fromEntries(
    [KEY, RECOVERY_KEY, ...LEGACY_KEYS].map((key) => [key, localStorage.getItem(key)]),
  );
  return { format: 'university-it-raw-archive', version: 1, records };
}

export function Exports() {
  const { store, notify, run } = useWorkspace();
  let legacy = false;
  try {
    legacy = Object.values(archive().records).some((v) => v !== null);
  } catch {
    /* handle errors on demand */
  }
  function download(payload, filename) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('downloaded');
  }
  async function exportData() {
    if (!(await store.refresh()) || store.blocked) throw { code: 'mutationBlocked' };
    download(
      {
        format: 'kdru-central-inventory-read-only',
        version: 1,
        exportedAt: new Date().toISOString(),
        notice:
          'Read-only inventory export. Not a transaction snapshot or restorable database backup. Movement history and sessions are not included.',
        data: store.data,
      },
      'kdru-central-inventory-export.json',
    );
  }
  function legacyBackup() {
    const raw = localStorage.getItem(KEY);
    if (!raw) throw { code: 'noLegacy' };
    download(
      { app: 'University IT Material Management', version: 2, data: JSON.parse(raw) },
      'kdru-legacy-browser-backup.json',
    );
  }
  return (
    <div className="backup-grid">
      <Panel title="exportContents">
        <div className="card-body stack">
          <Label as="p" id="centralExportHint" />
          <Button
            className="primary"
            disabled={!!store.blocked}
            label="centralExport"
            onClick={() => run(exportData)}
          />
        </div>
      </Panel>
      <Panel title="centralRestore">
        <div className="card-body stack">
          <Label as="p" id="centralRestoreHint" />
          <Button label="restore" disabled />
        </div>
      </Panel>
      <Panel title="browserRecords">
        <div className="card-body stack">
          <Label as="p" id={legacy ? 'legacySeparate' : 'noLegacy'} />
          <Button
            label="legacyExport"
            onClick={() => run(() => download(archive(), 'kdru-legacy-browser-archive.json'))}
          />
          <Button label="legacyBackup" disabled={!legacy} onClick={() => run(legacyBackup)} />
        </div>
      </Panel>
    </div>
  );
}
function Setting({ title, children }) {
  return (
    <div className="setting-row">
      <div>
        <Label as="h2" id={title} />
      </div>
      {children}
    </div>
  );
}
export function Settings() {
  const { prefs, changePrefs, store, notify } = useWorkspace();
  async function signOut() {
    try {
      await logout(() => store.clear());
    } catch {
      notify('signOutFailed');
    }
  }
  return (
    <section className="card settings">
      <Setting title="language">
        <div className="segmented">
          {['en', 'ps'].map((lang) => (
            <Button
              key={lang}
              className="language-button"
              data-language={lang}
              lang={lang}
              aria-pressed={lang === prefs.lang}
              onClick={() => changePrefs({ ...prefs, lang })}
            >
              {lang === 'en' ? 'English' : 'پښتو'}
            </Button>
          ))}
        </div>
      </Setting>
      <Setting title="theme">
        <div className="segmented">
          {['light', 'dark'].map((theme) => (
            <Button
              key={theme}
              className="theme-button"
              label={theme}
              icon={theme === 'light' ? 'sun' : 'moon'}
              data-theme-choice={theme}
              aria-pressed={prefs.dark === (theme === 'dark')}
              onClick={() => changePrefs({ ...prefs, dark: theme === 'dark' })}
            />
          ))}
        </div>
      </Setting>
      <Setting title="currency">
        <bdi dir="ltr">AFN</bdi>
      </Setting>
      <Setting title="session">
        <Button
          label="signOut"
          icon="logout"
          className="danger-text"
          disabled={store.busy}
          onClick={signOut}
        />
      </Setting>
    </section>
  );
}
