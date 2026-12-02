import React, { useEffect, useState } from 'react';
import {
  Database,
  Download,
  Palette,
  Plus,
  RotateCcw,
  Settings2,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import { AccentTone, LabelDef, Workspace } from '../types/orbit';
import { Avatar, Button, ConfirmDialog, LabelPill } from '../components/ui/Primitives';

type SettingsTab = 'workspace' | 'labels' | 'team' | 'appearance' | 'data';

const LABEL_COLORS: LabelDef['color'][] = ['indigo', 'cyan', 'emerald', 'amber', 'rose', 'violet', 'slate'];

export const SettingsPage: React.FC = () => {
  const {
    state,
    activeWorkspace,
    workspaceLabels,
    workspaceMembers,
    updateWorkspace,
    addLabel,
    deleteLabel,
    updateMember,
    updateSettings,
    resetAllData,
    importState,
    pushToast,
  } = useOrbit();

  const [tab, setTab] = useState<SettingsTab>('workspace');

  // Workspace form
  const [wsName, setWsName] = useState(activeWorkspace.name);
  const [wsDesc, setWsDesc] = useState(activeWorkspace.description);
  const [wsSprint, setWsSprint] = useState(activeWorkspace.sprintLengthDays);
  const [wsWip, setWsWip] = useState(activeWorkspace.wipLimit);
  const [wsAccent, setWsAccent] = useState<Workspace['accent']>(activeWorkspace.accent);

  useEffect(() => {
    setWsName(activeWorkspace.name);
    setWsDesc(activeWorkspace.description);
    setWsSprint(activeWorkspace.sprintLengthDays);
    setWsWip(activeWorkspace.wipLimit);
    setWsAccent(activeWorkspace.accent);
  }, [activeWorkspace]);

  // New label
  const [lblName, setLblName] = useState('');
  const [lblColor, setLblColor] = useState<AccentTone>('indigo');

  // Reset confirmation & import
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState('');

  const saveWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (wsName.trim().length < 2) {
      pushToast({ title: 'Workspace name is too short', tone: 'error' });
      return;
    }
    updateWorkspace(activeWorkspace.id, {
      name: wsName.trim(),
      description: wsDesc.trim(),
      sprintLengthDays: wsSprint,
      wipLimit: wsWip,
      accent: wsAccent,
    });
  };

  const handleExportAll = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orbit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Full ORBIT workspace backup exported', tone: 'success' });
  };

  const handleImport = () => {
    if (!importState(importText)) {
      pushToast({ title: 'Invalid ORBIT JSON snapshot', tone: 'error' });
      return;
    }
    setImportText('');
  };

  const TABS: Array<{ id: SettingsTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'workspace', label: 'Workspace', icon: Settings2 },
    { id: 'labels', label: 'Labels', icon: Tag },
    { id: 'team', label: 'Team & Operator', icon: Users },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'data', label: 'Data & Backup', icon: Database },
  ];

  return (
    <div className="space-y-5 max-w-5xl">
      <div>
        <h2 className="text-lg font-bold orbit-text-primary">Workspace &amp; Platform Settings</h2>
        <p className="text-xs orbit-text-secondary">
          Configure {activeWorkspace.name} ({activeWorkspace.key}), labels, theme, and local persistence.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 orbit-surface rounded-2xl p-1.5 w-fit">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                active ? 'bg-indigo-600 text-white' : 'orbit-text-secondary hover:orbit-text-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'workspace' && (
        <form onSubmit={saveWorkspace} className="orbit-surface rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium orbit-text-secondary mb-1">Workspace Name</label>
              <input
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm orbit-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium orbit-text-secondary mb-1">Workspace Key</label>
              <input
                value={activeWorkspace.key}
                disabled
                className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm font-mono orbit-text-muted opacity-70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Mission &amp; Scope</label>
            <textarea
              rows={2}
              value={wsDesc}
              onChange={(e) => setWsDesc(e.target.value)}
              className="w-full rounded-lg orbit-elevated border orbit-border px-3 py-2 text-sm orbit-text-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium orbit-text-secondary mb-1">Sprint Length (days)</label>
              <input
                type="number"
                min={7}
                max={30}
                value={wsSprint}
                onChange={(e) => setWsSprint(Math.max(7, Number(e.target.value)))}
                className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm font-mono orbit-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium orbit-text-secondary mb-1">Board WIP Limit</label>
              <input
                type="number"
                min={2}
                max={50}
                value={wsWip}
                onChange={(e) => setWsWip(Math.max(2, Number(e.target.value)))}
                className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm font-mono orbit-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium orbit-text-secondary mb-1">Accent Color</label>
              <select
                value={wsAccent}
                onChange={(e) => setWsAccent(e.target.value as Workspace['accent'])}
                className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary capitalize"
              >
                {(['indigo', 'cyan', 'emerald', 'amber', 'violet'] as const).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t orbit-border">
            <Button type="submit" variant="primary">
              Save Workspace Settings
            </Button>
          </div>
        </form>
      )}

      {tab === 'labels' && (
        <div className="orbit-surface rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold orbit-text-primary">Workspace Taxonomy Labels</h3>
            <p className="text-xs orbit-text-muted">Manage tags used across tasks and projects.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {workspaceLabels.map((lbl) => (
              <div
                key={lbl.id}
                className="orbit-elevated rounded-lg border orbit-border px-2.5 py-1.5 inline-flex items-center gap-2"
              >
                <LabelPill name={lbl.name} color={lbl.color} />
                <button
                  type="button"
                  onClick={() => deleteLabel(lbl.id)}
                  aria-label={`Delete label ${lbl.name}`}
                  className="orbit-text-muted hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!lblName.trim()) return;
              addLabel(lblName, lblColor);
              setLblName('');
            }}
            className="flex flex-wrap items-center gap-2 pt-3 border-t orbit-border"
          >
            <input
              value={lblName}
              onChange={(e) => setLblName(e.target.value)}
              placeholder="New label slug (e.g., latency)"
              className="h-8 rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-primary"
            />
            <select
              value={lblColor}
              onChange={(e) => setLblColor(e.target.value as AccentTone)}
              className="h-8 rounded-lg orbit-elevated border orbit-border px-2 text-xs orbit-text-primary capitalize"
            >
              {LABEL_COLORS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" variant="primary" leftIcon={<Plus className="h-3.5 w-3.5" />}>
              Add Label
            </Button>
          </form>
        </div>
      )}

      {tab === 'team' && (
        <div className="orbit-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b orbit-border">
            <div>
              <h3 className="text-sm font-semibold orbit-text-primary">Active Operator Identity</h3>
              <p className="text-xs orbit-text-muted">Comments and new tasks will be attributed to this user.</p>
            </div>
            <select
              aria-label="Active operator"
              value={state.settings.currentUserId}
              onChange={(e) => updateSettings({ currentUserId: e.target.value })}
              className="h-9 rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-primary"
            >
              {state.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y orbit-border">
            {workspaceMembers.map((m) => (
              <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar member={m} size="md" showAvailability />
                  <div>
                    <div className="text-xs font-semibold orbit-text-primary">{m.name}</div>
                    <div className="text-[11px] orbit-text-secondary">
                      {m.role} · {m.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-[11px] orbit-text-muted">Weekly Cap:</label>
                  <input
                    type="number"
                    min={4}
                    max={30}
                    value={m.weeklyCapacityPoints}
                    onChange={(e) =>
                      updateMember(m.id, { weeklyCapacityPoints: Math.max(4, Number(e.target.value)) })
                    }
                    className="w-16 h-8 rounded-lg orbit-elevated border orbit-border px-2 text-xs font-mono orbit-text-primary"
                  />
                  <span className="text-[11px] font-mono orbit-text-muted">pts</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'appearance' && (
        <div className="orbit-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold orbit-text-primary">Interface Theme</div>
              <div className="text-xs orbit-text-muted">Switch between Obsidian Dark and Daylight Crisp Light.</div>
            </div>
            <div className="orbit-elevated rounded-xl p-1 border orbit-border inline-flex gap-1">
              {(['dark', 'light'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateSettings({ theme: t })}
                  className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    state.settings.theme === t ? 'bg-indigo-600 text-white' : 'orbit-text-secondary'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t orbit-border">
            <div>
              <div className="text-sm font-semibold orbit-text-primary">Board Card Density</div>
              <div className="text-xs orbit-text-muted">Adjust spacing and label visibility on Kanban cards.</div>
            </div>
            <div className="orbit-elevated rounded-xl p-1 border orbit-border inline-flex gap-1">
              {(['comfortable', 'compact'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateSettings({ density: d })}
                  className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    state.settings.density === d ? 'bg-indigo-600 text-white' : 'orbit-text-secondary'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t orbit-border">
            <div>
              <div className="text-sm font-semibold orbit-text-primary">Show Subtask Progress on Board</div>
              <div className="text-xs orbit-text-muted">Display subtask progress bars directly on Kanban cards.</div>
            </div>
            <input
              type="checkbox"
              checked={state.settings.showSubtasksOnBoard}
              onChange={(e) => updateSettings({ showSubtasksOnBoard: e.target.checked })}
              className="h-4 w-4 accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t orbit-border">
            <div>
              <div className="text-sm font-semibold orbit-text-primary">Global Keyboard Shortcuts</div>
              <div className="text-xs orbit-text-muted">Enable ⌘K command palette, C to create task, and 1–8 view switching.</div>
            </div>
            <input
              type="checkbox"
              checked={state.settings.enableKeyboardShortcuts}
              onChange={(e) => updateSettings({ enableKeyboardShortcuts: e.target.checked })}
              className="h-4 w-4 accent-indigo-600 cursor-pointer"
            />
          </div>
        </div>
      )}

      {tab === 'data' && (
        <div className="orbit-surface rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold orbit-text-primary">Export &amp; Backup</h3>
              <p className="text-xs orbit-text-muted">
                All changes persist automatically in localStorage. Download a full JSON snapshot anytime.
              </p>
            </div>
            <Button variant="secondary" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={handleExportAll}>
              Export JSON Snapshot
            </Button>
          </div>

          <div className="pt-4 border-t orbit-border space-y-2">
            <h3 className="text-sm font-semibold orbit-text-primary">Restore from JSON Snapshot</h3>
            <textarea
              rows={3}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste exported ORBIT JSON state here..."
              className="w-full rounded-xl orbit-elevated border orbit-border p-3 text-xs font-mono orbit-text-primary"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={!importText.trim()}
              leftIcon={<Upload className="h-3.5 w-3.5" />}
              onClick={handleImport}
            >
              Import Snapshot
            </Button>
          </div>

          <div className="pt-4 border-t orbit-border flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-rose-400">Reset Demo Environment</h3>
              <p className="text-xs orbit-text-muted">
                Restore all workspaces, projects, tasks, and metrics back to initial realistic seed data.
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => setConfirmReset(true)}
            >
              Reset Seed Data
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetAllData}
        title="Reset all ORBIT data?"
        description="This will erase all custom tasks, projects, workspaces, and comments stored in this browser and restore the default engineering seed dataset."
        confirmLabel="Restore Defaults"
      />
    </div>
  );
};
