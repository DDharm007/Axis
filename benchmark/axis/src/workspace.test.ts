import { describe, expect, it } from 'vitest';
import { createSampleWorkspace, isOverdueTask, shiftDaysISO } from './storage';
import {
  computeDashboardMetrics,
  exportWorkspaceJSON,
  filterAndSortTasks,
  parseWorkspacePayload,
} from './workspace';
import type { TaskFilterState } from './types';

const BASE_FILTERS: TaskFilterState = {
  search: '',
  status: 'all',
  priority: 'all',
  projectId: 'all',
  overdueOnly: false,
  sort: 'due_asc',
};

describe('TaskFlow workspace domain logic', () => {
  it('flags past-due non-completed tasks as overdue and ignores completed tasks', () => {
    expect(isOverdueTask({ dueDate: shiftDaysISO(-1), status: 'todo' })).toBe(true);
    expect(isOverdueTask({ dueDate: shiftDaysISO(-3), status: 'in_progress' })).toBe(true);
    expect(isOverdueTask({ dueDate: shiftDaysISO(-3), status: 'completed' })).toBe(false);
    expect(isOverdueTask({ dueDate: shiftDaysISO(2), status: 'todo' })).toBe(false);
    expect(isOverdueTask({ dueDate: '', status: 'todo' })).toBe(false);
  });

  it('filters by search, status, priority, project, and overdueOnly', () => {
    const { tasks } = createSampleWorkspace();

    const searchMatches = filterAndSortTasks(tasks, { ...BASE_FILTERS, search: 'rate limiter' });
    expect(searchMatches.length).toBe(1);
    expect(searchMatches[0]?.id).toBe('t-101');

    const highCompleted = filterAndSortTasks(tasks, {
      ...BASE_FILTERS,
      status: 'completed',
      priority: 'medium',
    });
    expect(highCompleted.every((t) => t.status === 'completed' && t.priority === 'medium')).toBe(
      true,
    );

    const gatewayOnly = filterAndSortTasks(tasks, {
      ...BASE_FILTERS,
      projectId: 'p-gateway',
    });
    expect(gatewayOnly.every((t) => t.projectId === 'p-gateway')).toBe(true);

    const overdueOnly = filterAndSortTasks(tasks, { ...BASE_FILTERS, overdueOnly: true });
    expect(overdueOnly.length).toBeGreaterThan(0);
    expect(overdueOnly.every((t) => isOverdueTask(t))).toBe(true);
  });

  it('sorts tasks accurately by due date and priority', () => {
    const { tasks } = createSampleWorkspace();

    const byPrioDesc = filterAndSortTasks(tasks, { ...BASE_FILTERS, sort: 'priority_desc' });
    expect(byPrioDesc[0]?.priority).toBe('high');
    expect(byPrioDesc[byPrioDesc.length - 1]?.priority).toBe('low');

    const byDueAsc = filterAndSortTasks(tasks, { ...BASE_FILTERS, sort: 'due_asc' });
    for (let i = 1; i < byDueAsc.length; i += 1) {
      const prev = byDueAsc[i - 1]?.dueDate || '9999-12-31';
      const curr = byDueAsc[i]?.dueDate || '9999-12-31';
      expect(prev.localeCompare(curr)).toBeLessThanOrEqual(0);
    }
  });

  it('computes accurate dashboard metrics and completion percentage', () => {
    const { projects, tasks } = createSampleWorkspace();
    const metrics = computeDashboardMetrics(projects, tasks);

    expect(metrics.totalProjects).toBe(projects.length);
    expect(metrics.totalTasks).toBe(tasks.length);
    expect(metrics.completedTasks + metrics.pendingTasks).toBe(metrics.totalTasks);
    expect(metrics.overdueTasks).toBeGreaterThan(0);
    expect(metrics.completionPct).toBe(
      Math.round((metrics.completedTasks / metrics.totalTasks) * 100),
    );
  });

  it('round-trips workspace JSON export and import safely', () => {
    const sample = createSampleWorkspace();
    const json = exportWorkspaceJSON(sample);
    const parsed = parseWorkspacePayload(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.droppedInvalid).toBe(0);
      expect(parsed.data.projects.length).toBe(sample.projects.length);
      expect(parsed.data.tasks.length).toBe(sample.tasks.length);
    }
  });

  it('rejects corrupted JSON and schema-invalid payloads without crashing', () => {
    const malformed = parseWorkspacePayload('{broken-json');
    expect(malformed.ok).toBe(false);

    const wrongShape = parseWorkspacePayload('{"projects": "nope"}');
    expect(wrongShape.ok).toBe(false);
  });

  it('drops orphan tasks whose projectId does not exist', () => {
    const payload = JSON.stringify({
      projects: [{ id: 'p-1', name: 'Valid', description: '', color: '#2563eb', deadline: '', updatedAt: '' }],
      tasks: [
        {
          id: 't-valid',
          projectId: 'p-1',
          title: 'Kept',
          description: '',
          priority: 'high',
          status: 'todo',
          dueDate: '',
          updatedAt: '',
        },
        {
          id: 't-orphan',
          projectId: 'p-missing',
          title: 'Dropped',
          description: '',
          priority: 'high',
          status: 'todo',
          dueDate: '',
          updatedAt: '',
        },
      ],
    });
    const parsed = parseWorkspacePayload(payload);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.tasks.map((t) => t.id)).toEqual(['t-valid']);
      expect(parsed.droppedInvalid).toBe(1);
    }
  });
});
