import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, RotateCcw, Settings, Upload } from 'lucide-react';
import { parseOrbitStorage } from '../domain';
import type { OrbitState, Workspace, WorkspaceSettings } from '../types';

export function SettingsPage({
  state,
  workspace,
  onUpdateSettings,
  onUpdateWorkspace,
  onImportState,
  onRequestReset,
  onWarn,
}: {
  state: OrbitState;
  workspace: Workspace;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void;
  onUpdateWorkspace: (patch: Partial<Pick<Workspace, 'name' | 'slug' | 'description'>>) => void;
  onImportState: (next: OrbitState) => void;
  onRequestReset: () => void;
  onWarn: (msg: string) => void;
}) {
  const [wsName, setWsName] = useState(workspace.name);
  const [wsSlug, setWsSlug] = useState(workspace.slug);
  const [wsDesc, setWsDesc] = useState(workspace.description);
  const [profileName, setProfileName] = useState(state.settings.profileName);
  const [profileRole, setProfileRole] = useState(state.settings.profileRole);
  const [savedNote, setSavedNote] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!wsName.trim() || !profileName.trim()) {
      onWarn('Workspace name and profile name cannot be empty.');
      return;
    }
    onUpdateWorkspace({
      name: wsName.trim(),
      slug: wsSlug.trim().toUpperCase().slice(0, 6) || workspace.slug,
      description: wsDesc.trim(),
    });
    onUpdateSettings({
      profileName: profileName.trim(),
      profileRole: profileRole.trim(),
    });
    setSavedNote('Preferences and workspace configuration saved locally.');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orbit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseOrbitStorage(text);
    if (!parsed.ok) {
      onWarn(parsed.error);
      return;
    }
    onImportState(parsed.state);
    setSavedNote('Backup JSON restored cleanly.');
  };

  return (
    <>
      <div className="orb-toolbar">
        <Settings size={18} />
        <strong>Settings & Workspace Configuration</strong>
      </div>

      {savedNote && (
        <div role="status" className="orb-card" style={{ borderColor: 'var(--ok)', padding: 10, fontSize: '0.86rem' }}>
          {savedNote}
        </div>
      )}

      <form onSubmit={handleSave} className="orb-grid-2">
        <section className="orb-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0 }}>Operator Profile & Appearance</h3>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Operator Name
            <input className="orb-input" aria-label="Operator Name" value={profileName} onChange={(e) => setProfileName(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Operator Role
            <input className="orb-input" aria-label="Operator Role" value={profileRole} onChange={(e) => setProfileRole(e.target.value)} />
          </label>
          <div className="orb-grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Theme
              <select
                className="orb-select"
                aria-label="Theme selection"
                value={state.settings.theme}
                onChange={(e) => onUpdateSettings({ theme: e.target.value as WorkspaceSettings['theme'] })}
              >
                <option value="light">Light Cockpit</option>
                <option value="dark">Dark Obsidian</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Layout Density
              <select
                className="orb-select"
                aria-label="Layout density"
                value={state.settings.density}
                onChange={(e) => onUpdateSettings({ density: e.target.value as WorkspaceSettings['density'] })}
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </label>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
            <input
              type="checkbox"
              checked={state.settings.notificationsEnabled}
              onChange={(e) => onUpdateSettings({ notificationsEnabled: e.target.checked })}
            />
            Enable real-time operational notifications
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
            <input
              type="checkbox"
              checked={state.settings.emailDigest}
              onChange={(e) => onUpdateSettings({ emailDigest: e.target.checked })}
            />
            Daily digest summary preference
          </label>
        </section>

        <section className="orb-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0 }}>Active Workspace ({workspace.slug})</h3>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Workspace Name
            <input className="orb-input" aria-label="Config Workspace Name" value={wsName} onChange={(e) => setWsName(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Key Prefix
            <input className="orb-input mono" aria-label="Config Workspace Prefix" value={wsSlug} onChange={(e) => setWsSlug(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Description
            <textarea className="orb-textarea" rows={2} aria-label="Config Workspace Description" value={wsDesc} onChange={(e) => setWsDesc(e.target.value)} />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 'auto' }}>
            <button type="submit" className="btn btn-primary">Save Settings</button>
          </div>
        </section>
      </form>

      <section className="orb-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <strong>Data Portability & Recovery</strong>
          <div style={{ fontSize: '0.83rem', color: 'var(--text-soft)' }}>
            Export a full multi-workspace JSON snapshot or restore sample defaults safely.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={14} /> Export JSON
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => importRef.current?.click()}>
            <Upload size={14} /> Import JSON
          </button>
          <input ref={importRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleImport} />
          <button type="button" className="btn btn-danger" onClick={onRequestReset}>
            <RotateCcw size={14} /> Reset Sample Data
          </button>
        </div>
      </section>
    </>
  );
}
