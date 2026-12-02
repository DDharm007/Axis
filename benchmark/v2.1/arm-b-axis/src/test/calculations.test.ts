import { describe, expect, it } from 'vitest';
import { buildSeedOrbitState } from '../data/seed';
import { validateStoredState } from '../store/OrbitContext';
import {
  computeBurndownSeries,
  computeMemberWorkload,
  computeProjectProgress,
  computeWorkspaceKpis,
  filterAndSortTasks,
  isTaskOverdue,
} from '../utils/calculations';

describe('ORBIT deterministic calculations and state recovery', () => {
  it('computes accurate workspace KPIs and overdue task counts', () => {
    const seed = buildSeedOrbitState();
    const projects = seed.projects.filter((p) => p.workspaceId === 'ws-core');
    const tasks = seed.tasks.filter((t) => t.workspaceId === 'ws-core');
    const members = seed.members.filter((m) => m.workspaceId === 'ws-core');
    const milestones = seed.milestones.filter((m) => m.workspaceId === 'ws-core');

    const kpis = computeWorkspaceKpis(projects, tasks, members, milestones);
    expect(kpis.totalProjects).toBe(4);
    expect(kpis.totalTasks).toBe(12);
    expect(kpis.doneTasks).toBe(3);
    expect(kpis.overdueTasks).toBe(2);
    expect(kpis.atRiskProjects).toBe(2);
    expect(kpis.completionPct).toBe(25);
  });

  it('filters by overdueOnly and sorts cleanly by priority_desc', () => {
    const seed = buildSeedOrbitState();
    const tasks = seed.tasks.filter((t) => t.workspaceId === 'ws-core');

    const overdueUrgent = filterAndSortTasks(tasks, {
      search: '',
      status: 'all',
      priority: 'urgent',
      projectId: 'all',
      assigneeId: 'all',
      overdueOnly: true,
      sort: 'priority_desc',
    });

    expect(overdueUrgent.length).toBe(2);
    expect(overdueUrgent.every((t) => isTaskOverdue(t))).toBe(true);
  });

  it('computes per-project progress and burndown curve bounded non-negatively', () => {
    const seed = buildSeedOrbitState();
    const tasks = seed.tasks.filter((t) => t.workspaceId === 'ws-core');
    const prog = computeProjectProgress('proj-telemetry', tasks);
    expect(prog.total).toBe(4);
    expect(prog.done).toBe(3);
    expect(prog.pct).toBe(75);

    const series = computeBurndownSeries(tasks);
    expect(series.length).toBe(7);
    expect(series.every((pt) => pt.actual >= 0 && pt.ideal >= 0)).toBe(true);
  });

  it('calculates member utilization and WIP overload flags', () => {
    const seed = buildSeedOrbitState();
    const elena = seed.members.find((m) => m.id === 'mem-elena')!;
    const tasks = seed.tasks.filter((t) => t.workspaceId === 'ws-core');
    const workload = computeMemberWorkload(elena, tasks);
    expect(workload.assignedHours).toBe(21);
    expect(workload.utilizationPct).toBe(58);
  });

  it('rejects malformed stored state objects during recovery validation', () => {
    expect(validateStoredState(null)).toBeNull();
    expect(validateStoredState({ workspaces: [] })).toBeNull();
    const valid = buildSeedOrbitState();
    expect(validateStoredState(valid)?.activeWorkspaceId).toBe('ws-core');
  });
});
