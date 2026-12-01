import { isOverdueTask, type WorkspacePayload } from './storage';
import type { Priority, Project, TaskFilterState, TaskItem, TaskStatus } from './types';

const VALID_PRIORITIES = new Set<Priority>(['low', 'medium', 'high']);
const VALID_STATUSES = new Set<TaskStatus>(['todo', 'in_progress', 'completed']);

const PRIO_WEIGHT: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export type ParseWorkspaceResult =
  | { ok: true; data: WorkspacePayload; droppedInvalid: number }
  | { ok: false; error: string };

/** Validate and normalize a JSON workspace payload from localStorage or backup import. */
export function parseWorkspacePayload(raw: string): ParseWorkspaceResult {
  try {
    const parsed = JSON.parse(raw) as Partial<WorkspacePayload>;
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) {
      return { ok: false, error: 'Workspace JSON must contain projects and tasks arrays.' };
    }

    const projects = parsed.projects.filter(
      (p): p is Project =>
        Boolean(p) &&
        typeof p.id === 'string' &&
        p.id.trim().length > 0 &&
        typeof p.name === 'string' &&
        p.name.trim().length > 0 &&
        typeof p.color === 'string',
    );
    const validIds = new Set(projects.map((p) => p.id));
    const tasks = parsed.tasks.filter(
      (t): t is TaskItem =>
        Boolean(t) &&
        typeof t.id === 'string' &&
        t.id.trim().length > 0 &&
        typeof t.title === 'string' &&
        t.title.trim().length > 0 &&
        validIds.has(t.projectId) &&
        VALID_PRIORITIES.has(t.priority) &&
        VALID_STATUSES.has(t.status),
    );

    const droppedInvalid =
      parsed.projects.length - projects.length + (parsed.tasks.length - tasks.length);

    return { ok: true, data: { projects, tasks }, droppedInvalid };
  } catch {
    return { ok: false, error: 'Malformed JSON workspace payload.' };
  }
}

/** Serialize workspace projects and tasks as a portable JSON backup envelope. */
export function exportWorkspaceJSON(data: WorkspacePayload): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      projects: data.projects,
      tasks: data.tasks,
    },
    null,
    2,
  );
}

/** Filter and sort tasks consistently across List and Kanban Board views. */
export function filterAndSortTasks(tasks: TaskItem[], filters: TaskFilterState): TaskItem[] {
  const q = filters.search.trim().toLowerCase();
  const list = tasks.filter((t) => {
    if (filters.status !== 'all' && t.status !== filters.status) return false;
    if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
    if (filters.projectId !== 'all' && t.projectId !== filters.projectId) return false;
    if (filters.overdueOnly && !isOverdueTask(t)) return false;
    if (q && !t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (filters.sort === 'due_asc') {
      return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
    }
    if (filters.sort === 'due_desc') {
      return (b.dueDate || '0000-01-01').localeCompare(a.dueDate || '0000-01-01');
    }
    if (filters.sort === 'priority_desc') {
      return PRIO_WEIGHT[b.priority] - PRIO_WEIGHT[a.priority];
    }
    return PRIO_WEIGHT[a.priority] - PRIO_WEIGHT[b.priority];
  });

  return list;
}

export interface DashboardMetrics {
  totalProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completionPct: number;
}

/** Compute aggregate dashboard KPI metrics from workspace projects and tasks. */
export function computeDashboardMetrics(
  projects: Project[],
  tasks: TaskItem[],
): DashboardMetrics {
  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter((t) => isOverdueTask(t)).length;
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalProjects,
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    completionPct,
  };
}
