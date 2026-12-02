import { describe, expect, it } from 'vitest';
import {
  computeAnalyticsBreakdown,
  computeProjectProgress,
  computeWorkspaceMetrics,
  filterAndSortTasks,
  isOverdue,
  orbitReducer,
  parseOrbitStorage,
} from './domain';
import { createSeedState, shiftDays } from './seed';
import type { TaskFilters } from './types';

const DEFAULT_FILTERS: TaskFilters = {
  search: '',
  status: 'all',
  priority: 'all',
  projectId: 'all',
  assigneeId: 'all',
  overdueOnly: false,
  sort: 'due_asc',
};

describe('ORBIT V2 domain engine & invariants', () => {
  it('computes workspace KPIs accurately from live tasks & projects', () => {
    const seed = createSeedState();
    const wsProjects = seed.projects.filter((p) => p.workspaceId === 'ws-core');
    const wsTasks = seed.tasks.filter((t) => t.workspaceId === 'ws-core');
    const wsNotifs = seed.notifications.filter((n) => n.workspaceId === 'ws-core');

    const metrics = computeWorkspaceMetrics(wsProjects, wsTasks, wsNotifs);
    expect(metrics.totalProjects).toBe(wsProjects.length);
    expect(metrics.completedTasks + metrics.pendingTasks).toBe(metrics.totalTasks);
    expect(metrics.overdueTasks).toBeGreaterThanOrEqual(2);
    expect(metrics.unreadNotifications).toBe(2);
  });

  it('flags overdue tasks strictly for past-due non-done items', () => {
    expect(isOverdue({ dueDate: shiftDays(-1), status: 'todo' })).toBe(true);
    expect(isOverdue({ dueDate: shiftDays(-2), status: 'in_progress' })).toBe(true);
    expect(isOverdue({ dueDate: shiftDays(-2), status: 'done' })).toBe(false);
    expect(isOverdue({ dueDate: shiftDays(2), status: 'todo' })).toBe(false);
  });

  it('enforces referential cascade cleanup when deleting a project', () => {
    const seed = createSeedState();
    const projId = 'p-gateway';
    const next = orbitReducer(seed, { type: 'DELETE_PROJECT', projectId: projId });
    expect(next.projects.some((p) => p.id === projId)).toBe(false);
    expect(next.tasks.some((t) => t.projectId === projId)).toBe(false);
    expect(next.milestones.some((m) => m.projectId === projId)).toBe(false);
  });

  it('switches workspace cleanly and creates tasks scoped to active workspace', () => {
    const seed = createSeedState();
    const switched = orbitReducer(seed, { type: 'SWITCH_WORKSPACE', workspaceId: 'ws-cloud' });
    expect(switched.activeWorkspaceId).toBe('ws-cloud');

    const created = orbitReducer(switched, {
      type: 'CREATE_TASK',
      payload: {
        projectId: 'p-telemetry',
        title: 'Add cold-tier eviction metrics',
        description: 'Track S3 lifecycle expiration bytes',
        status: 'todo',
        priority: 'high',
        assigneeId: 'm-5',
        labels: ['storage'],
        estimateHours: 6,
        dueDate: shiftDays(4),
      },
    });
    const newest = created.tasks[0]!;
    expect(newest.workspaceId).toBe('ws-cloud');
    expect(newest.key).toMatch(/^SRE-/);
  });

  it('filters by search, status, priority, assignee, overdue and sorts accurately', () => {
    const seed = createSeedState();
    const wsTasks = seed.tasks.filter((t) => t.workspaceId === 'ws-core');

    const search = filterAndSortTasks(wsTasks, { ...DEFAULT_FILTERS, search: 'CORE-101' });
    expect(search.length).toBe(1);
    expect(search[0]?.id).toBe('t-101');

    const prioSorted = filterAndSortTasks(wsTasks, { ...DEFAULT_FILTERS, sort: 'priority_desc' });
    expect(prioSorted[0]?.priority).toBe('urgent');
    expect(prioSorted[prioSorted.length - 1]?.priority).toBe('low');

    const byMember = filterAndSortTasks(wsTasks, { ...DEFAULT_FILTERS, assigneeId: 'm-2' });
    expect(byMember.length).toBeGreaterThan(0);
    expect(byMember.every((t) => t.assigneeId === 'm-2')).toBe(true);
  });

  it('recomputes analytics breakdown and project progress dynamically after mutations', () => {
    const seed = createSeedState();
    const before = computeProjectProgress('p-gateway', seed.tasks, seed.milestones);
    const updated = orbitReducer(seed, {
      type: 'UPDATE_TASK',
      taskId: 't-101',
      patch: { status: 'done' },
    });
    const after = computeProjectProgress('p-gateway', updated.tasks, updated.milestones);
    expect(after.doneTasks).toBe(before.doneTasks + 1);
    expect(after.pct).toBeGreaterThan(before.pct);

    const analytics = computeAnalyticsBreakdown(
      updated.tasks.filter((t) => t.workspaceId === 'ws-core'),
    );
    expect(analytics.byStatus.done).toBe(4);
    expect(analytics.doneHours).toBeGreaterThan(0);
  });

  it('rejects corrupted storage JSON and enforces referential integrity on import', () => {
    expect(parseOrbitStorage('{broken_json').ok).toBe(false);
    expect(parseOrbitStorage('{"workspaces": []}').ok).toBe(false);

    const seed = createSeedState();
    const valid = parseOrbitStorage(JSON.stringify(seed));
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.state.workspaces.length).toBe(3);
      expect(valid.state.tasks.length).toBe(seed.tasks.length);
    }
  });

  it('updates notifications read state and persists settings updates', () => {
    const seed = createSeedState();
    const marked = orbitReducer(seed, { type: 'MARK_ALL_NOTIFICATIONS_READ' });
    expect(
      marked.notifications.filter((n) => n.workspaceId === 'ws-core' && !n.read).length,
    ).toBe(0);

    const themed = orbitReducer(marked, {
      type: 'UPDATE_SETTINGS',
      patch: { theme: 'dark', density: 'compact' },
    });
    expect(themed.settings.theme).toBe('dark');
    expect(themed.settings.density).toBe('compact');
  });
});
