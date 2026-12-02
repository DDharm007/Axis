import React, { useMemo, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import type { NavRoute, TaskPriority } from '../types/orbit';
import {
  STATUS_META,
  STATUS_ORDER,
  computeBurndownSeries,
  computeProjectProgress,
  computeWorkspaceKpis,
} from '../utils/calculations';
import {
  BurndownAreaChart,
  ComparisonBarChart,
  StatusDonutChart,
} from '../components/charts/Charts';
import { Button, ConfirmDialog, MetricTile } from '../components/ui/Primitives';

export const AnalyticsPage: React.FC = () => {
  const { workspaceProjects, workspaceTasks, workspaceMembers, workspaceMilestones, exportStateJson } =
    useOrbit();

  const kpis = useMemo(
    () =>
      computeWorkspaceKpis(
        workspaceProjects,
        workspaceTasks,
        workspaceMembers,
        workspaceMilestones,
      ),
    [workspaceProjects, workspaceTasks, workspaceMembers, workspaceMilestones],
  );
  const burndown = useMemo(() => computeBurndownSeries(workspaceTasks), [workspaceTasks]);

  const statusSegments = useMemo(
    () =>
      STATUS_ORDER.map((s) => ({
        label: STATUS_META[s].label,
        value: workspaceTasks.filter((t) => t.status === s).length,
        color: STATUS_META[s].color,
      })),
    [workspaceTasks],
  );

  const priorityItems = useMemo(() => {
    const order: Array<{ key: TaskPriority; label: string; color: string }> = [
      { key: 'urgent', label: 'Urgent', color: '#ef4444' },
      { key: 'high', label: 'High', color: '#f59e0b' },
      { key: 'medium', label: 'Medium', color: '#3b82f6' },
      { key: 'low', label: 'Low', color: '#64748b' },
    ];
    return order.map((o) => ({
      label: o.label,
      value: workspaceTasks.filter((t) => t.priority === o.key).length,
      color: o.color,
    }));
  }, [workspaceTasks]);

  const handleDownloadSnapshot = () => {
    const blob = new Blob([exportStateJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orbit-analytics-snapshot.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="orb-page-title">Engineering Analytics</h1>
          <p className="orb-subtitle">
            Multi-dimensional delivery throughput, priority balance, workflow bottlenecks, and project velocity.
          </p>
        </div>
        <Button variant="secondary" leftIcon={<Download size={15} />} onClick={handleDownloadSnapshot}>
          Export Snapshot
        </Button>
      </div>

      <section className="orb-grid-4">
        <MetricTile
          label="Completion Rate"
          value={`${kpis.completionPct}%`}
          sublabel={`${kpis.doneTasks} of ${kpis.totalTasks} tasks done`}
          tone="ok"
        />
        <MetricTile
          label="Points Velocity"
          value={`${kpis.completedPoints} pt`}
          sublabel={`${kpis.totalPoints - kpis.completedPoints} pt remaining`}
        />
        <MetricTile
          label="Cycle Utilization"
          value={`${kpis.utilizationPct}%`}
          sublabel={`${workspaceMembers.length} active engineers`}
        />
        <MetricTile
          label="Schedule Exposure"
          value={kpis.overdueTasks}
          sublabel={kpis.atRiskProjects > 0 ? `${kpis.atRiskProjects} projects at risk` : 'Nominal'}
          tone={kpis.overdueTasks > 0 ? 'warn' : 'ok'}
        />
      </section>

      <section className="orb-grid-2-asym">
        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="orb-section-title">Burndown Trajectory</h2>
          <BurndownAreaChart data={burndown} />
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="orb-section-title">Workflow Stage Composition</h2>
          <StatusDonutChart segments={statusSegments} centerLabel="Total" />
        </div>
      </section>

      <section className="orb-grid-2">
        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="orb-section-title">Task Priority Distribution</h2>
          <ComparisonBarChart items={priorityItems} ariaLabel="Task priority bar comparison" />
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="orb-section-title">Project Delivery Completion (%)</h2>
          <ComparisonBarChart
            ariaLabel="Project completion percentage comparison"
            items={workspaceProjects.map((p) => ({
              label: p.code,
              value: computeProjectProgress(p.id, workspaceTasks).pct,
              color: p.color,
            }))}
          />
        </div>
      </section>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const {
    state,
    updateSettings,
    exportStateJson,
    importStateJson,
    resetDemoData,
  } = useOrbit();

  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="orb-page-title">Settings &amp; Data Governance</h1>
        <p className="orb-subtitle">
          Configure appearance, density, operator identity, schema-checked JSON backups, and state reset.
        </p>
      </div>

      {statusMsg && (
        <div role="status" className="orb-badge orb-badge-info" style={{ width: 'fit-content' }}>
          {statusMsg}
        </div>
      )}

      <section className="orb-grid-2">
        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="orb-section-title">Appearance &amp; Operator Profile</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="set-theme" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Color Theme
            </label>
            <select
              id="set-theme"
              className="orb-select"
              value={state.settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as 'dark' | 'light' })}
            >
              <option value="dark">Obsidian Dark</option>
              <option value="light">Crisp Light</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="set-density" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Layout Density
            </label>
            <select
              id="set-density"
              className="orb-select"
              value={state.settings.density}
              onChange={(e) =>
                updateSettings({ density: e.target.value as 'comfortable' | 'compact' })
              }
            >
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="set-default-route" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Default Landing View
            </label>
            <select
              id="set-default-route"
              className="orb-select"
              value={state.settings.defaultRoute}
              onChange={(e) => updateSettings({ defaultRoute: e.target.value as NavRoute })}
            >
              <option value="/">Command Center</option>
              <option value="/board">Kanban Board</option>
              <option value="/projects">Projects</option>
              <option value="/analytics">Analytics</option>
            </select>
          </div>

          <div className="orb-grid-2" style={{ gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="set-name" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Operator Name
              </label>
              <input
                id="set-name"
                className="orb-input"
                value={state.settings.profileName}
                onChange={(e) => updateSettings({ profileName: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="set-role" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Role Title
              </label>
              <input
                id="set-role"
                className="orb-input"
                value={state.settings.profileRole}
                onChange={(e) => updateSettings({ profileRole: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="orb-section-title">Backup Restore &amp; Safety Reset</h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Export a full ORBIT workspace snapshot or validate and import JSON payloads safely.
          </p>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              leftIcon={<Download size={14} />}
              onClick={() => {
                setImportText(exportStateJson());
                setStatusMsg('Copied active ORBIT state JSON into editor.');
              }}
            >
              Load Current Snapshot
            </Button>
            <Button
              variant="danger"
              leftIcon={<RotateCcw size={14} />}
              onClick={() => setConfirmReset(true)}
            >
              Reset Demo Data
            </Button>
          </div>

          <textarea
            aria-label="Workspace JSON backup payload"
            className="orb-textarea mono"
            style={{ minHeight: 140, fontSize: '0.78rem' }}
            placeholder="Paste serialized ORBIT state JSON here to import..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />

          <div>
            <Button
              variant="primary"
              leftIcon={<Upload size={14} />}
              onClick={() => {
                const res = importStateJson(importText);
                setStatusMsg(res.ok ? 'Workspace state imported and verified.' : res.error ?? 'Import failed.');
              }}
            >
              Validate &amp; Import JSON
            </Button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset ORBIT Workspace Data?"
        description="This reverts all workspaces, projects, milestones, tasks, and preferences back to factory seed defaults."
        confirmLabel="Reset Data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetDemoData();
          setStatusMsg('Restored default ORBIT seed workspaces.');
        }}
      />
    </div>
  );
};
