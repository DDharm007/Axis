import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  FolderKanban,
  Gauge,
  Plus,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { NavRoute, TaskStatus, TaskViewMode } from '../../types/orbit';
import {
  computeMemberWorkloads,
  computeProjectSummaries,
  computeWorkspaceMetrics,
  formatRelativeTime,
  formatShortDate,
  PRIORITY_META,
  STATUS_META,
} from '../../utils/calculations';
import { HealthBadge, MemberAvatar, PriorityBadge, StatusBadge } from '../ui/Badges';

interface CommandCenterViewProps {
  onNavigate: (route: NavRoute, taskMode?: TaskViewMode) => void;
  onOpenCreateTask: (status?: TaskStatus) => void;
  onOpenTaskDetail: (taskId: string) => void;
  onSelectProject: (projectId: string) => void;
}

export function CommandCenterView({
  onNavigate,
  onOpenCreateTask,
  onOpenTaskDetail,
  onSelectProject,
}: CommandCenterViewProps) {
  const {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceMilestones,
    workspaceTasks,
    workspaceMembers,
    workspaceActivities,
    updateTask,
  } = useOrbit();

  const [triageFilter, setTriageFilter] = useState<'attention' | 'review' | 'all'>('attention');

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

  const triageTasks = useMemo(() => {
    const active = workspaceTasks.filter((t) => t.status !== 'done');
    const filtered =
      triageFilter === 'attention'
        ? active.filter(
            (t) => t.status === 'blocked' || t.priority === 'urgent' || t.priority === 'high',
          )
        : triageFilter === 'review'
          ? active.filter((t) => t.status === 'in_review')
          : active;

    return filtered
      .slice()
      .sort((a, b) => {
        if (a.status === 'blocked' && b.status !== 'blocked') return -1;
        if (b.status === 'blocked' && a.status !== 'blocked') return 1;
        return PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight;
      })
      .slice(0, 6);
  }, [workspaceTasks, triageFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<TaskStatus, number> = {
      backlog: 0,
      todo: 0,
      in_progress: 0,
      in_review: 0,
      blocked: 0,
      done: 0,
    };
    for (const t of workspaceTasks) counts[t.status] += 1;
    return counts;
  }, [workspaceTasks]);

  const upcomingMilestones = useMemo(
    () =>
      workspaceMilestones
        .filter((m) => m.status === 'open')
        .slice()
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [workspaceMilestones],
  );

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Intelligent Operational Briefing Banner */}
      <section
        aria-label="Operational briefing"
        className="orbit-grid-bg relative overflow-hidden rounded-2xl border p-5 sm:p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}>
              <Sparkles className="h-3 w-3 text-indigo-400" aria-hidden="true" />
              <span>Command Center · {activeWorkspace.name}</span>
              <span className="font-mono-tech text-[var(--text-muted)]">
                {metrics.daysUntilSprintEnd}d left in cycle
              </span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              {metrics.blockedTasks > 0
                ? `${metrics.blockedTasks} blocked ${metrics.blockedTasks === 1 ? 'item requires' : 'items require'} escalation before cycle close`
                : 'All delivery streams nominal — zero active blockers'}
            </h1>
            <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
              {activeWorkspace.description} Currently tracking{' '}
              <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                {metrics.completedPoints}/{metrics.totalPoints}
              </span>{' '}
              story points ({metrics.velocityPct}%) across {workspaceProjects.length} projects and{' '}
              {workspaceMembers.length} engineers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenCreateTask('in_progress')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Dispatch Task
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tasks', 'board')}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
            >
              Open Kanban
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Live KPI Cards */}
      <section aria-label="Workspace KPIs" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Cycle Velocity</span>
            <Zap className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {metrics.velocityPct}%
            </span>
            <span className="font-mono-tech text-xs text-emerald-400">
              {metrics.completedPoints}/{metrics.totalPoints} pts
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all"
              style={{ width: `${metrics.velocityPct}%` }}
            />
          </div>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Blocked &amp; Urgent</span>
            <AlertOctagon
              className={`h-4 w-4 ${metrics.blockedTasks > 0 ? 'text-rose-400' : 'text-emerald-400'}`}
              aria-hidden="true"
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {metrics.blockedTasks}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              blocked ·{' '}
              <span className="font-mono-tech text-amber-400">{metrics.urgentTasks} P0</span>
            </span>
          </div>
          <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
            {metrics.atRiskProjectsCount > 0
              ? `${metrics.atRiskProjectsCount} project(s) flagged at risk`
              : 'All projects tracking within SLA'}
          </p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Active &amp; In Review</span>
            <Clock className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {metrics.inProgressTasks + metrics.inReviewTasks}
            </span>
            <span className="font-mono-tech text-xs text-cyan-400">
              {metrics.inReviewTasks} awaiting review
            </span>
          </div>
          <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
            {metrics.completedTasks} of {metrics.totalTasks} tasks shipped ({metrics.completionRatePct}%)
          </p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Team Utilization</span>
            <Gauge className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {metrics.avgCapacityUtilPct}%
            </span>
            <span
              className={`text-xs font-medium ${
                metrics.overloadedMembersCount > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {metrics.overloadedMembersCount > 0
                ? `${metrics.overloadedMembersCount} over WIP`
                : 'Balanced load'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('workload')}
            className="mt-2 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Inspect capacity matrix →
          </button>
        </div>
      </section>

      {/* Main Split: Priority Triage + Pipeline Distribution */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Needs Attention / Triage Queue */}
        <section
          aria-label="Priority triage queue"
          className="rounded-2xl border p-5 xl:col-span-2"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Triage &amp; Execution Queue
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Update status inline or click any key to open full engineering spec.
              </p>
            </div>
            <div
              className="inline-flex rounded-lg border p-0.5 text-xs"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              role="group"
              aria-label="Filter triage queue"
            >
              {(
                [
                  { id: 'attention', label: 'Blocked & Urgent' },
                  { id: 'review', label: 'In Review' },
                  { id: 'all', label: 'All Open' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTriageFilter(tab.id)}
                  aria-pressed={triageFilter === tab.id}
                  className="rounded-md px-2.5 py-1 font-medium transition-colors"
                  style={{
                    backgroundColor: triageFilter === tab.id ? 'var(--bg-surface)' : 'transparent',
                    color:
                      triageFilter === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {triageTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed py-10 text-center text-sm text-[var(--text-muted)]" style={{ borderColor: 'var(--border-strong)' }}>
              No tasks match this triage lens.
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {triageTasks.map((task) => {
                const assignee = state.members.find((m) => m.id === task.assigneeId);
                const proj = workspaceProjects.find((p) => p.id === task.projectId);
                return (
                  <li
                    key={task.id}
                    className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenTaskDetail(task.id)}
                          className="font-mono-tech text-xs font-semibold text-[var(--accent)] hover:underline"
                        >
                          {task.key}
                        </button>
                        {proj && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: proj.color }}
                              aria-hidden="true"
                            />
                            {proj.name}
                          </span>
                        )}
                        <PriorityBadge priority={task.priority} />
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenTaskDetail(task.id)}
                        className="mt-1 block truncate text-left text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {task.title}
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <MemberAvatar member={assignee} size="xs" showPresence />
                      <select
                        aria-label={`Change status for ${task.key}`}
                        value={task.status}
                        onChange={(e) =>
                          updateTask(task.id, { status: e.target.value as TaskStatus })
                        }
                        className="rounded-lg border px-2 py-1 text-xs font-medium text-[var(--text-primary)]"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        {Object.entries(STATUS_META).map(([val, meta]) => (
                          <option key={val} value={val}>
                            {meta.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Workflow Pipeline Breakdown */}
        <section
          aria-label="Workflow status distribution"
          className="flex flex-col justify-between rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Workflow Distribution
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Live stage breakdown across {workspaceTasks.length} tracked issues
            </p>

            {/* Stacked Horizontal Flow Bar */}
            <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              {(Object.keys(STATUS_META) as TaskStatus[]).map((statusKey) => {
                const count = statusCounts[statusKey];
                const pct = workspaceTasks.length > 0 ? (count / workspaceTasks.length) * 100 : 0;
                if (pct === 0) return null;
                return (
                  <div
                    key={statusKey}
                    title={`${STATUS_META[statusKey].label}: ${count}`}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: STATUS_META[statusKey].color,
                    }}
                  />
                );
              })}
            </div>

            <ul className="mt-4 space-y-2.5">
              {(Object.keys(STATUS_META) as TaskStatus[]).map((statusKey) => {
                const count = statusCounts[statusKey];
                const pct =
                  workspaceTasks.length > 0 ? Math.round((count / workspaceTasks.length) * 100) : 0;
                return (
                  <li key={statusKey} className="flex items-center justify-between text-xs">
                    <StatusBadge status={statusKey} />
                    <div className="flex items-center gap-3 font-mono-tech">
                      <span className="text-[var(--text-secondary)]">{pct}%</span>
                      <span className="w-6 text-right font-semibold text-[var(--text-primary)]">
                        {count}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Engineer Quick Pulse */}
          <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-secondary)]">Squad Availability</span>
              <button
                type="button"
                onClick={() => onNavigate('workload')}
                className="text-[var(--accent)] hover:underline"
              >
                Rebalance
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {workloads.map((w) => (
                <div
                  key={w.member.id}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: w.overloaded ? 'rgba(245, 158, 11, 0.5)' : 'var(--border-subtle)',
                  }}
                >
                  <MemberAvatar member={w.member} size="xs" showPresence />
                  <span className="font-medium text-[var(--text-primary)]">
                    {w.member.name.split(' ')[0]}
                  </span>
                  <span
                    className={`font-mono-tech ${
                      w.overloaded ? 'text-amber-400' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {w.utilizationPct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Project Health Matrix + Upcoming Milestones + Live Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Project Health Matrix */}
        <section
          aria-label="Project health matrix"
          className="rounded-2xl border p-5 lg:col-span-2"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Project Portfolio Health
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              View all projects →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {projectSummaries.map((ps) => {
              const lead = state.members.find((m) => m.id === ps.project.leadId);
              return (
                <button
                  key={ps.project.id}
                  type="button"
                  onClick={() => onSelectProject(ps.project.id)}
                  className="flex flex-col justify-between rounded-xl border p-4 text-left transition-colors hover:border-[var(--border-strong)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-sm"
                          style={{ backgroundColor: ps.project.color }}
                          aria-hidden="true"
                        />
                        <span className="font-mono-tech text-[11px] font-semibold text-[var(--text-muted)]">
                          {ps.project.key}
                        </span>
                      </div>
                      <div className="mt-1 truncate text-sm font-semibold text-[var(--text-primary)]">
                        {ps.project.name}
                      </div>
                    </div>
                    <HealthBadge health={ps.project.health} />
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">
                        {ps.completedTasks}/{ps.totalTasks} tasks · {ps.completedMilestones}/
                        {ps.milestones.length} milestones
                      </span>
                      <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                        {ps.progressPct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${ps.progressPct}%`,
                          backgroundColor: ps.project.color,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <MemberAvatar member={lead} size="xs" />
                        <span>{lead?.name ?? 'Lead'}</span>
                      </span>
                      <span className="font-mono-tech">
                        Target {formatShortDate(ps.project.targetDate)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Column: Upcoming Milestones + Live Activity */}
        <div className="space-y-6">
          <section
            aria-label="Upcoming milestones"
            className="rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Upcoming Milestones
            </h2>
            <ul className="mt-3 space-y-2.5">
              {upcomingMilestones.length === 0 ? (
                <li className="text-xs text-[var(--text-muted)]">
                  All milestones in this workspace are completed.
                </li>
              ) : (
                upcomingMilestones.map((ms) => {
                  const proj = workspaceProjects.find((p) => p.id === ms.projectId);
                  const linked = workspaceTasks.filter((t) => t.milestoneId === ms.id);
                  const doneCount = linked.filter((t) => t.status === 'done').length;
                  return (
                    <li
                      key={ms.id}
                      className="rounded-xl border p-3"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {ms.title}
                        </span>
                        <span className="shrink-0 font-mono-tech text-[11px] text-amber-400">
                          {formatShortDate(ms.dueDate)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>{proj?.name}</span>
                        <span className="font-mono-tech">
                          {doneCount}/{linked.length} done
                        </span>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </section>

          <section
            aria-label="Recent engineering activity"
            className="rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-[var(--text-primary)]">
                <Activity className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                Live Feed
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('activity')}
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Full log →
              </button>
            </div>

            <ul className="space-y-3">
              {workspaceActivities.slice(0, 5).map((ev) => {
                const actor = state.members.find((m) => m.id === ev.actorId);
                return (
                  <li key={ev.id} className="flex items-start gap-2.5 text-xs">
                    <MemberAvatar member={actor} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {actor?.name.split(' ')[0] ?? 'System'}
                        </span>{' '}
                        {ev.summary}
                      </p>
                      {ev.detail && (
                        <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                          {ev.detail}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                      {formatRelativeTime(ev.createdAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      {/* Footer note with Flame/CheckCircle2 quick status */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          All state mutations persist automatically to local storage across refreshes.
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono-tech">
          <Flame className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
          Press ⌘K / Ctrl+K for command palette
        </span>
      </div>
    </div>
  );
}
