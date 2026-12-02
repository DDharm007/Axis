import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import { TaskPriority, TaskType } from '../types/orbit';
import {
  TASK_PRIORITY_META,
  TASK_TYPE_META,
  computeActiveCycleBurndown,
  computeMemberWorkload,
  computeWorkspaceTelemetry,
} from '../utils/calculations';
import { BurndownChart, VelocityTrendChart } from '../components/charts/Charts';
import { Avatar, Button, ProgressBar } from '../components/ui/Primitives';

export const AnalyticsPage: React.FC = () => {
  const {
    activeWorkspace,
    workspaceTasks,
    workspaceProjects,
    workspaceCycles,
    workspaceMembers,
    pushToast,
  } = useOrbit();

  const [projectFilter, setProjectFilter] = useState('all');

  const scopedTasks = useMemo(
    () =>
      projectFilter === 'all'
        ? workspaceTasks
        : workspaceTasks.filter((t) => t.projectId === projectFilter),
    [workspaceTasks, projectFilter]
  );

  const telemetry = useMemo(
    () => computeWorkspaceTelemetry(scopedTasks, workspaceProjects, workspaceCycles),
    [scopedTasks, workspaceProjects, workspaceCycles]
  );

  const burndown = useMemo(
    () => computeActiveCycleBurndown(telemetry.activeCycle, scopedTasks),
    [telemetry.activeCycle, scopedTasks]
  );

  const velocityBars = useMemo(() => {
    const bars = workspaceCycles
      .filter((c) => c.status !== 'upcoming')
      .map((c) => {
        const cTasks = scopedTasks.filter((t) => t.cycleId === c.id);
        const completed =
          c.status === 'completed' && c.completedPointsSnapshot !== undefined
            ? c.completedPointsSnapshot
            : cTasks.filter((t) => t.status === 'done').reduce((s, t) => s + t.storyPoints, 0);
        return {
          label: c.name.split('·')[0].trim(),
          planned: c.plannedPoints,
          completed,
        };
      });
    return bars.length > 0 ? bars : [{ label: 'Current', planned: telemetry.totalPoints, completed: telemetry.completedPoints }];
  }, [workspaceCycles, scopedTasks, telemetry.totalPoints, telemetry.completedPoints]);

  const typeCounts = useMemo(() => {
    const total = Math.max(1, scopedTasks.length);
    return (Object.keys(TASK_TYPE_META) as TaskType[]).map((type) => {
      const count = scopedTasks.filter((t) => t.type === type).length;
      const pts = scopedTasks.filter((t) => t.type === type).reduce((s, t) => s + t.storyPoints, 0);
      return {
        type,
        label: TASK_TYPE_META[type].label,
        count,
        pts,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [scopedTasks]);

  const priorityCounts = useMemo(() => {
    const total = Math.max(1, scopedTasks.length);
    return (Object.keys(TASK_PRIORITY_META) as TaskPriority[]).map((priority) => {
      const count = scopedTasks.filter((t) => t.priority === priority).length;
      return {
        priority,
        label: TASK_PRIORITY_META[priority].label,
        color: TASK_PRIORITY_META[priority].color,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [scopedTasks]);

  const memberStats = useMemo(
    () =>
      workspaceMembers
        .map((m) => computeMemberWorkload(m, scopedTasks))
        .sort((a, b) => b.completedPoints + b.allocatedPoints - (a.completedPoints + a.allocatedPoints)),
    [workspaceMembers, scopedTasks]
  );

  const bugRatioPct =
    scopedTasks.length > 0
      ? Math.round((scopedTasks.filter((t) => t.type === 'bug').length / scopedTasks.length) * 100)
      : 0;
  const predictabilityPct =
    velocityBars.length > 0
      ? Math.round(
          velocityBars.reduce(
            (s, b) => s + (b.planned > 0 ? Math.min(100, (b.completed / b.planned) * 100) : 100),
            0
          ) / velocityBars.length
        )
      : 0;

  const exportReport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workspace: activeWorkspace.name,
      projectFilter,
      telemetry,
      velocityBars,
      typeBreakdown: typeCounts,
      priorityBreakdown: priorityCounts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeWorkspace.key.toLowerCase()}-analytics.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Analytics JSON report downloaded', tone: 'success' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold orbit-text-primary">Engineering Analytics</h2>
          <p className="text-xs orbit-text-secondary">
            Cycle predictability, work-type mix, cycle time, and contributor throughput for {activeWorkspace.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Scope analytics by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="h-8 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
          >
            <option value="all">All Projects</option>
            {workspaceProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
          <Button variant="secondary" size="sm" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportReport}>
            Export JSON
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary">Cycle Predictability</div>
          <div className="text-2xl font-bold font-mono text-indigo-400 mt-1">{predictabilityPct}%</div>
          <div className="text-[11px] orbit-text-muted mt-0.5">Committed vs shipped ratio</div>
        </div>
        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary">Mean Cycle Time</div>
          <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">{telemetry.avgCycleDays}d</div>
          <div className="text-[11px] orbit-text-muted mt-0.5">Creation to production done</div>
        </div>
        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary">Defect / Bug Ratio</div>
          <div className="text-2xl font-bold font-mono orbit-text-primary mt-1">{bugRatioPct}%</div>
          <div className="text-[11px] orbit-text-muted mt-0.5">Share of engineering backlog</div>
        </div>
        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary">Delivered Scope</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            {telemetry.completedPoints} <span className="text-sm font-normal orbit-text-muted">pts</span>
          </div>
          <div className="text-[11px] orbit-text-muted mt-0.5">{telemetry.doneTasks} completed issues</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="orbit-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold orbit-text-primary">Sprint Velocity Trend</h3>
              <p className="text-xs orbit-text-muted">Planned vs completed points per cycle</p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 orbit-text-muted">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-500/50" /> Planned
              </span>
              <span className="inline-flex items-center gap-1.5 text-indigo-400">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" /> Completed
              </span>
            </div>
          </div>
          <VelocityTrendChart data={velocityBars} height={210} />
        </div>

        <div className="orbit-surface rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold orbit-text-primary">Active Cycle Burnup / Burndown</h3>
            <p className="text-xs orbit-text-muted">Remaining scope across cycle timeline</p>
          </div>
          <BurndownChart data={burndown} height={210} />
        </div>
      </div>

      {/* Breakdowns & Engineer Throughput */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="orbit-surface rounded-2xl p-5 space-y-3.5">
          <h3 className="text-sm font-semibold orbit-text-primary">Investment Mix by Type</h3>
          <div className="space-y-3">
            {typeCounts.map((tc) => (
              <div key={tc.type} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="orbit-text-secondary">{tc.label}</span>
                  <span className="font-mono orbit-text-primary">
                    {tc.count} ({tc.pts}p · {tc.pct}%)
                  </span>
                </div>
                <ProgressBar value={tc.pct} tone="indigo" />
              </div>
            ))}
          </div>
        </div>

        <div className="orbit-surface rounded-2xl p-5 space-y-3.5">
          <h3 className="text-sm font-semibold orbit-text-primary">Priority Severity Profile</h3>
          <div className="space-y-3">
            {priorityCounts.map((pc) => (
              <div key={pc.priority} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="orbit-text-secondary">{pc.label}</span>
                  <span className="font-mono orbit-text-primary">
                    {pc.count} tasks ({pc.pct}%)
                  </span>
                </div>
                <ProgressBar
                  value={pc.pct}
                  tone={
                    pc.priority === 'urgent'
                      ? 'rose'
                      : pc.priority === 'high'
                        ? 'amber'
                        : pc.priority === 'medium'
                          ? 'indigo'
                          : 'cyan'
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <div className="orbit-surface rounded-2xl p-5 space-y-3.5">
          <h3 className="text-sm font-semibold orbit-text-primary">Engineer Delivery Throughput</h3>
          <div className="space-y-2.5">
            {memberStats.map((ms) => (
              <div key={ms.member.id} className="orbit-elevated rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar member={ms.member} size="xs" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium orbit-text-primary truncate">{ms.member.name}</div>
                    <div className="text-[10.5px] font-mono orbit-text-muted">
                      {ms.completedTasks.length} done · {ms.activeTasks.length} active
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono text-xs shrink-0">
                  <span className="text-emerald-400 font-semibold">{ms.completedPoints}p</span>
                  <span className="orbit-text-muted"> / {ms.allocatedPoints}p</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
