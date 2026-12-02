import { useMemo, useState } from 'react';
import { BarChart3, Download, ShieldCheck, Timer, TrendingUp } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { TaskStatus, TaskType } from '../../types/orbit';
import {
  buildTasksCsv,
  computeMemberWorkloads,
  computeProjectSummaries,
  computeWorkspaceMetrics,
  STATUS_META,
  TYPE_META,
} from '../../utils/calculations';
import { HealthBadge } from '../ui/Badges';

const CYCLE_SERIES = [
  { sprint: 'C19', planned: 38, completed: 34, cycleDays: 4.1, deploys: 22 },
  { sprint: 'C20', planned: 42, completed: 39, cycleDays: 3.8, deploys: 27 },
  { sprint: 'C21', planned: 40, completed: 40, cycleDays: 3.4, deploys: 31 },
  { sprint: 'C22', planned: 45, completed: 41, cycleDays: 3.6, deploys: 29 },
  { sprint: 'C23', planned: 44, completed: 43, cycleDays: 3.1, deploys: 36 },
];

export function AnalyticsView() {
  const {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceTasks,
    pushToast,
  } = useOrbit();

  const [projectFilter, setProjectFilter] = useState<string>('all');

  const scopedTasks = useMemo(
    () =>
      projectFilter === 'all'
        ? workspaceTasks
        : workspaceTasks.filter((t) => t.projectId === projectFilter),
    [workspaceTasks, projectFilter],
  );

  const metrics = useMemo(
    () =>
      computeWorkspaceMetrics(
        activeWorkspace,
        state.projects,
        state.tasks,
        state.members,
      ),
    [activeWorkspace, state.projects, state.tasks, state.members],
  );

  const projectSummaries = useMemo(
    () =>
      computeProjectSummaries(
        activeWorkspace.id,
        state.projects,
        state.milestones,
        state.tasks,
      ),
    [activeWorkspace.id, state.projects, state.milestones, state.tasks],
  );

  const workloads = useMemo(
    () => computeMemberWorkloads(activeWorkspace, state.members, state.tasks),
    [activeWorkspace, state.members, state.tasks],
  );

  const typeDistribution = useMemo(() => {
    const types: TaskType[] = ['feature', 'bug', 'chore', 'incident'];
    return types.map((t) => {
      const items = scopedTasks.filter((task) => task.type === t);
      const pts = items.reduce((s, item) => s + item.estimatePoints, 0);
      const done = items.filter((item) => item.status === 'done').length;
      return {
        type: t,
        label: TYPE_META[t].label,
        color: TYPE_META[t].color,
        count: items.length,
        points: pts,
        done,
      };
    });
  }, [scopedTasks]);

  const currentCycleBar = {
    sprint: activeWorkspace.key,
    planned: scopedTasks.reduce((s, t) => s + t.estimatePoints, 0),
    completed: scopedTasks
      .filter((t) => t.status === 'done')
      .reduce((s, t) => s + t.estimatePoints, 0),
    cycleDays: 2.9,
    deploys: 39,
  };

  const velocitySeries = [...CYCLE_SERIES, currentCycleBar];
  const maxBarPts = Math.max(...velocitySeries.map((v) => Math.max(v.planned, v.completed)), 10);

  const handleExportCsv = () => {
    const csv = buildTasksCsv(scopedTasks, workspaceProjects, state.members);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeWorkspace.key.toLowerCase()}-engineering-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Analytics CSV exported',
      description: `${scopedTasks.length} scoped issues included`,
      tone: 'success',
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Engineering Analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Delivery velocity, DORA cycle telemetry, and issue composition for {activeWorkspace.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="analytics-proj-filter" className="sr-only">
            Filter analytics by project
          </label>
          <select
            id="analytics-proj-filter"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-lg border px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="all">All Workspace Projects ({workspaceProjects.length})</option>
            {workspaceProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* DORA-Inspired KPI Row */}
      <section aria-label="DORA engineering metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Median Cycle Time</span>
            <Timer className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              2.9d
            </span>
            <span className="font-mono-tech text-xs text-emerald-400">-14% vs C22</span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">In Progress → Production Done</p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Deployment Frequency</span>
            <TrendingUp className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              5.6 / day
            </span>
            <span className="font-mono-tech text-xs text-emerald-400">+18% WoW</span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">39 verified canary &amp; prod rollouts</p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Incident SLA Target</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {activeWorkspace.incidentSlaHours}h
            </span>
            <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
              {scopedTasks.filter((t) => t.type === 'incident' && t.status !== 'done').length} open
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {metrics.healthyProjectsCount}/{workspaceProjects.length} projects on track
          </p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Live Scope Completion</span>
            <BarChart3 className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {currentCycleBar.planned > 0
                ? Math.round((currentCycleBar.completed / currentCycleBar.planned) * 100)
                : 0}
              %
            </span>
            <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
              {currentCycleBar.completed}/{currentCycleBar.planned} pts
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Across {scopedTasks.length} scoped issues
          </p>
        </div>
      </section>

      {/* SVG Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Velocity & Throughput Bar Chart */}
        <section
          aria-label="Sprint velocity chart"
          className="rounded-2xl border p-5 lg:col-span-2"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Cycle Velocity: Planned vs. Shipped Story Points
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Historical cycles combined with live {activeWorkspace.key} workspace progress
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-500/50" aria-hidden="true" />
                Committed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" aria-hidden="true" />
                Shipped
              </span>
            </div>
          </div>

          <figure>
            <svg
              role="img"
              aria-label="Bar chart comparing planned and completed story points across cycles"
              viewBox="0 0 640 240"
              className="w-full overflow-visible"
            >
              {/* Horizontal Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 200 - ratio * 165;
                const val = Math.round(maxBarPts * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1="40"
                      y1={y}
                      x2="620"
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="32"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[var(--text-muted)] text-[10px] font-mono-tech"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {velocitySeries.map((pt, idx) => {
                const groupX = 68 + idx * 92;
                const plannedH = (pt.planned / maxBarPts) * 165;
                const completedH = (pt.completed / maxBarPts) * 165;
                return (
                  <g key={pt.sprint}>
                    <rect
                      x={groupX}
                      y={200 - plannedH}
                      width="24"
                      height={Math.max(2, plannedH)}
                      rx="4"
                      fill="rgba(148, 163, 184, 0.35)"
                    />
                    <rect
                      x={groupX + 28}
                      y={200 - completedH}
                      width="24"
                      height={Math.max(2, completedH)}
                      rx="4"
                      fill={idx === velocitySeries.length - 1 ? '#06B6D4' : '#6366F1'}
                    />
                    <text
                      x={groupX + 26}
                      y="222"
                      textAnchor="middle"
                      className="fill-[var(--text-secondary)] text-[11px] font-mono-tech"
                    >
                      {pt.sprint}
                    </text>
                    <text
                      x={groupX + 40}
                      y={194 - completedH}
                      textAnchor="middle"
                      className="fill-[var(--text-primary)] text-[10px] font-mono-tech"
                    >
                      {pt.completed}
                    </text>
                  </g>
                );
              })}
            </svg>
            <figcaption className="mt-2 text-xs text-[var(--text-muted)]">
              Rightmost bar reflects live updates as tasks move to Done in {activeWorkspace.name}.
            </figcaption>
          </figure>
        </section>

        {/* Issue Type Composition */}
        <section
          aria-label="Issue type composition"
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Work Mix by Issue Type
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Feature delivery vs. reliability, bugs &amp; tech debt
          </p>

          <div className="mt-5 space-y-4">
            {typeDistribution.map((item) => {
              const pct =
                scopedTasks.length > 0 ? Math.round((item.count / scopedTasks.length) * 100) : 0;
              return (
                <div key={item.type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                    <span className="font-mono-tech text-[var(--text-secondary)]">
                      {item.count} issues · {item.points} pts ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Status Funnel
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(['in_progress', 'in_review', 'blocked'] as TaskStatus[]).map((st) => {
                const count = scopedTasks.filter((t) => t.status === st).length;
                return (
                  <div
                    key={st}
                    className="rounded-lg border p-2.5 text-center"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div
                      className="font-mono-tech text-lg font-bold"
                      style={{ color: STATUS_META[st].color }}
                    >
                      {count}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {STATUS_META[st].shortLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Project SLA & Workload Summary Table */}
      <section
        aria-label="Project delivery scorecard"
        className="rounded-2xl border p-5"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Project Delivery &amp; Engineer Throughput Scorecard
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Calculated live from current task points, blockers, and capacity allocations.
            </p>
          </div>
          <span className="font-mono-tech text-xs text-[var(--text-muted)]">
            {workloads.length} active engineers
          </span>
        </div>

        <div tabIndex={0} role="region" aria-label="Project scorecard table" className="orbit-table-region">
          <table className="orbit-responsive-table w-full border-collapse text-left text-sm">
            <thead>
              <tr
                className="border-b text-xs uppercase tracking-wider text-[var(--text-muted)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <th scope="col" className="py-2.5 pr-4 font-medium">Project</th>
                <th scope="col" className="py-2.5 px-3 font-medium">Health</th>
                <th scope="col" className="py-2.5 px-3 font-medium">Tasks</th>
                <th scope="col" className="py-2.5 px-3 font-medium">Points</th>
                <th scope="col" className="py-2.5 px-3 font-medium">Blockers</th>
                <th scope="col" className="py-2.5 pl-3 text-right font-medium">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {projectSummaries.map((ps) => (
                <tr key={ps.project.id} className="hover:bg-[var(--bg-hover)]">
                  <td data-label="Project" className="py-3 pr-4 font-medium text-[var(--text-primary)]">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: ps.project.color }}
                        aria-hidden="true"
                      />
                      <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                        {ps.project.key}
                      </span>
                      <span>{ps.project.name}</span>
                    </span>
                  </td>
                  <td data-label="Health" className="py-3 px-3">
                    <HealthBadge health={ps.project.health} />
                  </td>
                  <td data-label="Tasks" className="py-3 px-3 font-mono-tech text-xs text-[var(--text-secondary)]">
                    {ps.completedTasks}/{ps.totalTasks}
                  </td>
                  <td data-label="Points" className="py-3 px-3 font-mono-tech text-xs text-[var(--text-secondary)]">
                    {ps.completedPoints}/{ps.totalPoints} pts
                  </td>
                  <td data-label="Blockers" className="py-3 px-3 font-mono-tech text-xs">
                    <span className={ps.blockedTasks > 0 ? 'font-semibold text-rose-400' : 'text-[var(--text-muted)]'}>
                      {ps.blockedTasks}
                    </span>
                  </td>
                  <td data-label="Completion" className="py-3 pl-3 text-right font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
                    {ps.progressPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
