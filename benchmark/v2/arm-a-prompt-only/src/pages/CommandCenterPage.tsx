import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  Layers,
  Plus,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import {
  PROJECT_HEALTH_META,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
  computeActiveCycleBurndown,
  computeFocusInsights,
  computeMemberWorkload,
  computeProjectMetrics,
  computeWorkspaceTelemetry,
  formatRelativeTime,
  formatShortDate,
} from '../utils/calculations';
import { BurndownChart, Sparkline, StatusDonutChart } from '../components/charts/Charts';
import { Avatar, Button, ProgressBar } from '../components/ui/Primitives';

export const CommandCenterPage: React.FC = () => {
  const {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceTasks,
    workspaceCycles,
    workspaceMembers,
    workspaceActivities,
    setActiveView,
    setTaskViewMode,
    setTaskFilterPreset,
    openTask,
    openProject,
    openNewTaskModal,
    setProjectModalOpen,
  } = useOrbit();

  const telemetry = useMemo(
    () => computeWorkspaceTelemetry(workspaceTasks, workspaceProjects, workspaceCycles),
    [workspaceTasks, workspaceProjects, workspaceCycles]
  );

  const workloads = useMemo(
    () => workspaceMembers.map((m) => computeMemberWorkload(m, workspaceTasks)),
    [workspaceMembers, workspaceTasks]
  );

  const insights = useMemo(
    () => computeFocusInsights(workspaceTasks, workspaceProjects, state.milestones, workloads),
    [workspaceTasks, workspaceProjects, state.milestones, workloads]
  );

  const burndown = useMemo(
    () => computeActiveCycleBurndown(telemetry.activeCycle, workspaceTasks),
    [telemetry.activeCycle, workspaceTasks]
  );

  const donutSegments = useMemo(
    () =>
      TASK_STATUS_ORDER.map((st) => ({
        label: TASK_STATUS_META[st].label,
        value: workspaceTasks.filter((t) => t.status === st).length,
        color: TASK_STATUS_META[st].color,
      })),
    [workspaceTasks]
  );

  const velocitySeries = useMemo(() => {
    const completed = workspaceCycles
      .filter((c) => c.status === 'completed')
      .map((c) => c.completedPointsSnapshot ?? c.plannedPoints);
    return [...completed, telemetry.completedPoints || 12];
  }, [workspaceCycles, telemetry.completedPoints]);

  const cycleCompletionPct =
    telemetry.totalPoints > 0
      ? Math.round((telemetry.completedPoints / telemetry.totalPoints) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Hero Operational Banner */}
      <section className="orbit-surface orbit-grid-bg rounded-2xl p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
              <Sparkles className="h-3 w-3" />
              <span>{activeWorkspace.name} · Command Center</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight orbit-text-primary">
              {telemetry.activeCycle ? telemetry.activeCycle.name : `${activeWorkspace.name} Operations`}
            </h2>
            <p className="text-xs sm:text-sm orbit-text-secondary leading-relaxed">
              {activeWorkspace.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Layers className="h-3.5 w-3.5" />}
              onClick={() => {
                setActiveView('tasks');
                setTaskViewMode('kanban');
              }}
            >
              Open Board
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FolderKanban className="h-3.5 w-3.5" />}
              onClick={() => setProjectModalOpen(true)}
            >
              New Project
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => openNewTaskModal()}
            >
              New Task
            </Button>
          </div>
        </div>
      </section>

      {/* KPI Telemetry Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="orbit-surface rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium orbit-text-secondary">Throughput &amp; Velocity</span>
            <TrendingUp className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-2xl font-bold font-mono orbit-text-primary">
                {telemetry.completedPoints}
                <span className="text-sm font-normal orbit-text-muted"> / {telemetry.totalPoints} pts</span>
              </div>
              <div className="text-[11px] text-emerald-400 font-medium mt-0.5">
                {cycleCompletionPct}% shipped ({telemetry.doneTasks}/{telemetry.totalTasks} tasks)
              </div>
            </div>
            <Sparkline data={velocitySeries} color="#6366f1" />
          </div>
        </div>

        <div className="orbit-surface rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium orbit-text-secondary">Mean Cycle Time</span>
            <Clock className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-2xl font-bold font-mono orbit-text-primary">
                {telemetry.avgCycleDays}d
              </div>
              <div className="text-[11px] orbit-text-secondary mt-0.5">
                {telemetry.activeTasks} active in dev / review
              </div>
            </div>
            <Sparkline data={[4.6, 4.1, 3.8, 3.5, telemetry.avgCycleDays]} color="#22d3ee" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setTaskFilterPreset({ status: 'blocked' });
            setActiveView('tasks');
            setTaskViewMode('table');
          }}
          className="orbit-surface rounded-2xl p-4 flex flex-col justify-between gap-3 text-left hover:border-rose-500/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-medium orbit-text-secondary">Blocked &amp; Overdue</span>
            <AlertTriangle
              className={`h-4 w-4 ${telemetry.blockedTasks > 0 ? 'text-rose-400' : 'text-emerald-400'}`}
            />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono orbit-text-primary">
              {telemetry.blockedTasks}
              <span className="text-sm font-normal orbit-text-muted"> blocked</span>
            </div>
            <div className="text-[11px] text-rose-400 font-medium mt-0.5">
              {telemetry.overdueTasks} overdue target date · Click to triage →
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('projects')}
          className="orbit-surface rounded-2xl p-4 flex flex-col justify-between gap-3 text-left hover:border-indigo-500/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-medium orbit-text-secondary">Project Health</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="space-y-2 w-full">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono orbit-text-primary">
                {telemetry.onTrackPct}%
              </span>
              <span className="text-[11px] font-mono orbit-text-muted">
                {telemetry.onTrackCount}/{telemetry.activeProjectsCount} on track
              </span>
            </div>
            <ProgressBar value={telemetry.onTrackPct} tone="emerald" />
          </div>
        </button>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 orbit-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold orbit-text-primary">Cycle Burndown Trajectory</h3>
              <p className="text-xs orbit-text-muted">
                Ideal guideline vs remaining committed story points
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="inline-flex items-center gap-1.5 orbit-text-secondary">
                <span className="h-2 w-2 rounded-full bg-indigo-500" /> Actual Remaining
              </span>
              <span className="inline-flex items-center gap-1.5 orbit-text-muted">
                <span className="h-0.5 w-3 bg-slate-500" /> Ideal
              </span>
            </div>
          </div>
          <BurndownChart data={burndown} height={210} />
        </div>

        <div className="lg:col-span-5 orbit-surface rounded-2xl p-5 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold orbit-text-primary">Workstream Distribution</h3>
            <p className="text-xs orbit-text-muted">Live breakdown across workflow stages</p>
          </div>
          <StatusDonutChart
            segments={donutSegments}
            centerValue={telemetry.totalTasks}
            centerLabel="Tasks"
          />
        </div>
      </section>

      {/* Focus Queue + Projects + Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Focus Queue */}
        <div className="lg:col-span-5 orbit-surface rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold orbit-text-primary">Intelligent Focus Queue</h3>
            </div>
            <span className="text-[11px] font-mono orbit-text-muted">{insights.length} signals</span>
          </div>

          {insights.length === 0 ? (
            <div className="orbit-elevated rounded-xl p-6 text-center text-xs orbit-text-secondary">
              Nominal orbit. Zero blockers, zero overloaded engineers, and all milestones on schedule.
            </div>
          ) : (
            <div className="space-y-2">
              {insights.map((ins) => {
                const badgeTone =
                  ins.severity === 'critical'
                    ? 'border-rose-500/35 bg-rose-500/10'
                    : ins.severity === 'warning'
                      ? 'border-amber-500/30 bg-amber-500/10'
                      : 'border-indigo-500/30 bg-indigo-500/10';
                const dotTone =
                  ins.severity === 'critical'
                    ? 'bg-rose-500'
                    : ins.severity === 'warning'
                      ? 'bg-amber-400'
                      : 'bg-indigo-400';

                return (
                  <div
                    key={ins.id}
                    className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${badgeTone}`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${dotTone}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold orbit-text-primary truncate">{ins.title}</div>
                        <div className="text-[11px] orbit-text-secondary truncate">{ins.subtitle}</div>
                      </div>
                    </div>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => {
                        if (ins.targetType === 'task') openTask(ins.targetId);
                        else if (ins.targetType === 'project') {
                          setActiveView('projects');
                          openProject(ins.targetId);
                        } else setActiveView('workload');
                      }}
                    >
                      {ins.actionLabel}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Projects Snapshot */}
        <div className="lg:col-span-4 orbit-surface rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold orbit-text-primary">Active Initiatives</h3>
            <button
              type="button"
              onClick={() => setActiveView('projects')}
              className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 cursor-pointer"
            >
              All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="space-y-2.5">
            {workspaceProjects.slice(0, 4).map((proj) => {
              const m = computeProjectMetrics(proj, state.tasks, state.milestones);
              const hm = PROJECT_HEALTH_META[proj.health];
              const lead = state.members.find((mem) => mem.id === proj.leadId);
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    setActiveView('projects');
                    openProject(proj.id);
                  }}
                  className="w-full orbit-elevated rounded-xl p-3 text-left space-y-2 hover:brightness-110 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded orbit-surface orbit-text-secondary">
                        {proj.code}
                      </span>
                      <span className="text-xs font-semibold orbit-text-primary truncate">{proj.name}</span>
                    </div>
                    <span className={`h-2 w-2 rounded-full shrink-0 ${hm.dotClass}`} title={hm.label} />
                  </div>
                  <ProgressBar
                    value={m.progressPct}
                    tone={proj.health === 'at_risk' ? 'amber' : proj.health === 'off_track' ? 'rose' : 'indigo'}
                  />
                  <div className="flex items-center justify-between text-[11px] font-mono orbit-text-muted">
                    <span>
                      {m.progressPct}% · {m.doneTasks}/{m.totalTasks} tasks
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Avatar member={lead} size="xs" />
                      <span>Due {formatShortDate(proj.targetDate)}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Activity Stream */}
        <div className="lg:col-span-3 orbit-surface rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold orbit-text-primary">Activity Stream</h3>
            <button
              type="button"
              onClick={() => setActiveView('activity')}
              className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {workspaceActivities.slice(0, 5).map((act) => {
              const actor = state.members.find((m) => m.id === act.actorId);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    if (act.entityType === 'task') openTask(act.entityId);
                    else if (act.entityType === 'project') {
                      setActiveView('projects');
                      openProject(act.entityId);
                    }
                  }}
                  className="w-full flex items-start gap-2.5 text-left group cursor-pointer"
                >
                  <Avatar member={actor} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs orbit-text-primary group-hover:text-indigo-400 transition-colors leading-snug">
                      {act.summary}
                    </div>
                    <div className="text-[10.5px] font-mono orbit-text-muted mt-0.5">
                      {actor?.name.split(' ')[0]} · {formatRelativeTime(act.createdAt)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
