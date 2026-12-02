import React, { useEffect, useId, useState } from 'react';
import { Layers, Palette, Plug, RotateCcw, Save, Settings2 } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { DensityMode, ThemePreference } from '../../types/orbit';

type SettingsTab = 'general' | 'integrations' | 'appearance' | 'workspaces';

export function SettingsView() {
  const {
    state,
    activeWorkspace,
    updateWorkspace,
    toggleIntegration,
    createWorkspace,
    switchWorkspace,
    setTheme,
    setDensity,
    updatePreferences,
    resetDemoData,
  } = useOrbit();

  const baseId = useId();
  const [tab, setTab] = useState<SettingsTab>('general');

  // General form state
  const [wsName, setWsName] = useState(activeWorkspace.name);
  const [wsDesc, setWsDesc] = useState(activeWorkspace.description);
  const [sprintName, setSprintName] = useState(activeWorkspace.sprintName);
  const [sprintEndDate, setSprintEndDate] = useState(activeWorkspace.sprintEndDate);
  const [wipLimit, setWipLimit] = useState(activeWorkspace.wipLimitPerMember);
  const [slaHours, setSlaHours] = useState(activeWorkspace.incidentSlaHours);
  const [generalError, setGeneralError] = useState('');

  // New Workspace form state
  const [newWsName, setNewWsName] = useState('');
  const [newWsKey, setNewWsKey] = useState('');
  const [newWsDesc, setNewWsDesc] = useState('');
  const [newWsSprint, setNewWsSprint] = useState('Cycle 1 · Launch');
  const [newWsError, setNewWsError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setWsName(activeWorkspace.name);
    setWsDesc(activeWorkspace.description);
    setSprintName(activeWorkspace.sprintName);
    setSprintEndDate(activeWorkspace.sprintEndDate);
    setWipLimit(activeWorkspace.wipLimitPerMember);
    setSlaHours(activeWorkspace.incidentSlaHours);
    setGeneralError('');
  }, [activeWorkspace]);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    if (wsName.trim().length < 2) {
      setGeneralError('Workspace name must be at least 2 characters.');
      return;
    }
    updateWorkspace(activeWorkspace.id, {
      name: wsName.trim(),
      description: wsDesc.trim(),
      sprintName: sprintName.trim(),
      sprintEndDate,
      wipLimitPerMember: Math.max(1, Math.min(10, wipLimit)),
      incidentSlaHours: Math.max(1, Math.min(72, slaHours)),
    });
    setGeneralError('');
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = newWsKey.trim().toUpperCase();
    if (newWsName.trim().length < 2) {
      setNewWsError('Enter a workspace name of at least 2 characters.');
      return;
    }
    if (!/^[A-Z0-9]{2,6}$/.test(cleanKey)) {
      setNewWsError('Workspace key must be 2-6 uppercase letters or digits.');
      return;
    }
    if (state.workspaces.some((w) => w.key.toUpperCase() === cleanKey)) {
      setNewWsError('A workspace with this key already exists.');
      return;
    }
    createWorkspace({
      name: newWsName,
      key: cleanKey,
      description: newWsDesc || 'Engineering operations workspace.',
      accentColor: '#6366F1',
      sprintName: newWsSprint,
    });
    setNewWsName('');
    setNewWsKey('');
    setNewWsDesc('');
    setNewWsError('');
  };

  return (
    <div className="mx-auto max-w-[1040px] space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Workspace Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Configure workflow policies, integrations, appearance, and multi-workspace management.
        </p>
      </div>

      {/* Settings Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex flex-wrap gap-2 border-b pb-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {(
          [
            { id: 'general', label: 'Workflow & Policy', icon: Settings2 },
            { id: 'integrations', label: 'Integrations', icon: Plug },
            { id: 'appearance', label: 'Appearance', icon: Palette },
            { id: 'workspaces', label: 'Workspaces & Data', icon: Layers },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-active)' : 'var(--bg-surface)',
                borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'general' && (
        <section
          aria-label="General workflow configuration"
          className="rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <form onSubmit={handleSaveGeneral} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${baseId}-ws-name`}
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Workspace Name
                </label>
                <input
                  id={`${baseId}-ws-name`}
                  type="text"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-sprint-name`}
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Active Cycle Name
                </label>
                <input
                  id={`${baseId}-sprint-name`}
                  type="text"
                  value={sprintName}
                  onChange={(e) => setSprintName(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${baseId}-ws-desc`}
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Operational Charter
              </label>
              <textarea
                id={`${baseId}-ws-desc`}
                rows={2}
                value={wsDesc}
                onChange={(e) => setWsDesc(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor={`${baseId}-sprint-end`}
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Cycle End Date
                </label>
                <input
                  id={`${baseId}-sprint-end`}
                  type="date"
                  value={sprintEndDate}
                  onChange={(e) => setSprintEndDate(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 font-mono-tech text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-wip`}
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  WIP Limit per Engineer
                </label>
                <input
                  id={`${baseId}-wip`}
                  type="number"
                  min={1}
                  max={10}
                  value={wipLimit}
                  onChange={(e) => setWipLimit(Number(e.target.value) || 1)}
                  className="w-full rounded-lg border px-3 py-2 font-mono-tech text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-sla`}
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  P0 Incident SLA (hours)
                </label>
                <input
                  id={`${baseId}-sla`}
                  type="number"
                  min={1}
                  max={72}
                  value={slaHours}
                  onChange={(e) => setSlaHours(Number(e.target.value) || 1)}
                  className="w-full rounded-lg border px-3 py-2 font-mono-tech text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
            </div>

            {generalError && <p className="text-xs text-rose-400">{generalError}</p>}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save Policy
              </button>
            </div>
          </form>
        </section>
      )}

      {tab === 'integrations' && (
        <section
          aria-label="Workspace integrations"
          className="space-y-3 rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Connected Engineering Tooling ({activeWorkspace.name})
          </h2>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {activeWorkspace.integrations.map((int) => (
              <div
                key={int.id}
                className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {int.name}
                    </span>
                    <span className="rounded px-2 py-0.5 font-mono-tech text-[11px] text-[var(--text-muted)]" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                      {int.channel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{int.description}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={int.enabled}
                  onClick={() => toggleIntegration(activeWorkspace.id, int.id)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: int.enabled ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-elevated)',
                    borderColor: int.enabled ? '#10B981' : 'var(--border-subtle)',
                    color: int.enabled ? '#34D399' : 'var(--text-secondary)',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: int.enabled ? '#10B981' : '#64748B' }}
                    aria-hidden="true"
                  />
                  {int.enabled ? 'Connected' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'appearance' && (
        <section
          aria-label="Appearance and accessibility"
          className="space-y-6 rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Color Theme</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Choose dark, light, or automatically follow your operating system preference.
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {(['dark', 'light', 'system'] as ThemePreference[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={state.preferences.theme === mode}
                  onClick={() => setTheme(mode)}
                  className="rounded-lg border px-4 py-2 text-xs font-semibold capitalize"
                  style={{
                    backgroundColor:
                      state.preferences.theme === mode ? 'var(--bg-active)' : 'var(--bg-elevated)',
                    borderColor:
                      state.preferences.theme === mode ? 'var(--accent)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Information Density</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Adjust padding across cards and lists.
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {(['comfortable', 'compact'] as DensityMode[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={state.preferences.density === d}
                  onClick={() => setDensity(d)}
                  className="rounded-lg border px-4 py-2 text-xs font-semibold capitalize"
                  style={{
                    backgroundColor:
                      state.preferences.density === d ? 'var(--bg-active)' : 'var(--bg-elevated)',
                    borderColor:
                      state.preferences.density === d ? 'var(--accent)' : 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">Reduced Motion</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Disable interface transitions and animations.
              </div>
            </div>
            <input
              type="checkbox"
              aria-label="Enable reduced motion"
              checked={state.preferences.reducedMotion}
              onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
              className="h-4 w-4 rounded"
            />
          </div>
        </section>
      )}

      {tab === 'workspaces' && (
        <div className="space-y-6">
          <section
            aria-label="Existing workspaces"
            className="rounded-2xl border p-6"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Active Workspaces ({state.workspaces.length})
            </h2>
            <ul className="mt-3 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {state.workspaces.map((ws) => (
                <li key={ws.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg font-mono-tech text-xs font-bold text-white"
                      style={{ backgroundColor: ws.accentColor }}
                    >
                      {ws.key}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {ws.name}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">{ws.sprintName}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={ws.id === activeWorkspace.id}
                    onClick={() => switchWorkspace(ws.id)}
                    className="rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    {ws.id === activeWorkspace.id ? 'Current' : 'Switch'}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-label="Create new workspace"
            className="rounded-2xl border p-6"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Provision New Workspace
            </h2>
            <form onSubmit={handleCreateWorkspace} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="Workspace name (e.g., Security Ops)"
                  aria-label="New workspace name"
                  className="sm:col-span-2 rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
                <input
                  type="text"
                  maxLength={6}
                  value={newWsKey}
                  onChange={(e) => setNewWsKey(e.target.value.toUpperCase())}
                  placeholder="Key (SEC)"
                  aria-label="New workspace key"
                  className="rounded-lg border px-3 py-2 font-mono-tech text-sm uppercase text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={newWsDesc}
                  onChange={(e) => setNewWsDesc(e.target.value)}
                  placeholder="Charter description..."
                  aria-label="New workspace description"
                  className="rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
                <input
                  type="text"
                  value={newWsSprint}
                  onChange={(e) => setNewWsSprint(e.target.value)}
                  placeholder="Initial cycle name"
                  aria-label="Initial cycle name"
                  className="rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
              {newWsError && <p className="text-xs text-rose-400">{newWsError}</p>}
              <button
                type="submit"
                className="rounded-lg px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Create Workspace
              </button>
            </form>
          </section>

          <section
            aria-label="Reset demo data"
            className="flex flex-col gap-3 rounded-2xl border border-rose-500/30 p-6 sm:flex-row sm:items-center sm:justify-between"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Restore Baseline Demo Data
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Reset local storage back to the original interconnected seed datasets.
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Workspace Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
