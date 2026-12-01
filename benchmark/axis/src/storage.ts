import type { Priority, Project, TaskItem, TaskStatus } from '../src/types';

const WORKSPACE_STORAGE_KEY = 'taskflow_workspace_data_v1';

export interface WorkspacePayload {
  projects: Project[];
  tasks: TaskItem[];
}

export function todayLocalISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftDaysISO(delta: number): string {
  const d = new Date();
  d.setDate(d.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shiftHoursISO(hours: number): string {
  return new Date(Date.now() + hours * 3600_000).toISOString();
}

export function isOverdueTask(task: Pick<TaskItem, 'dueDate' | 'status'>): boolean {
  if (!task.dueDate || task.status === 'completed') return false;
  return task.dueDate < todayLocalISO();
}

export function createSampleWorkspace(): WorkspacePayload {
  const projects: Project[] = [
    {
      id: 'p-gateway',
      name: 'API Gateway Hardening',
      description: 'Rate limiting, request tracing, and TLS certificate automation.',
      color: '#2563eb',
      deadline: shiftDaysISO(10),
      updatedAt: shiftHoursISO(-2),
    },
    {
      id: 'p-portal',
      name: 'Customer Portal v3',
      description: 'Self-service billing, role permissions, and responsive onboarding.',
      color: '#059669',
      deadline: shiftDaysISO(6),
      updatedAt: shiftHoursISO(-5),
    },
    {
      id: 'p-analytics',
      name: 'Telemetry Pipeline',
      description: 'Event ingestion, warehouse compaction, and alerting dashboards.',
      color: '#d97706',
      deadline: shiftDaysISO(-1),
      updatedAt: shiftHoursISO(-18),
    },
    {
      id: 'p-mobile',
      name: 'Mobile Sync Engine',
      description: 'Offline mutation queue and optimistic cache reconciliation.',
      color: '#e11d48',
      deadline: shiftDaysISO(18),
      updatedAt: shiftHoursISO(-32),
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: 't-101',
      projectId: 'p-gateway',
      title: 'Implement sliding-window rate limiter',
      description: 'Enforce per-tenant burst limits and emit Retry-After headers.',
      priority: 'high',
      status: 'in_progress',
      dueDate: shiftDaysISO(-2),
      updatedAt: shiftHoursISO(-2),
    },
    {
      id: 't-102',
      projectId: 'p-gateway',
      title: 'Publish OpenAPI validation middleware',
      description: 'Reject malformed JSON payloads before handler dispatch.',
      priority: 'medium',
      status: 'completed',
      dueDate: shiftDaysISO(-4),
      updatedAt: shiftHoursISO(-24),
    },
    {
      id: 't-103',
      projectId: 'p-gateway',
      title: 'Add mTLS certificate rotation runbook',
      description: 'Document automated renewal hooks and staging verification.',
      priority: 'low',
      status: 'todo',
      dueDate: shiftDaysISO(8),
      updatedAt: shiftHoursISO(-12),
    },
    {
      id: 't-104',
      projectId: 'p-portal',
      title: 'Fix keyboard focus trap in billing dialog',
      description: 'Ensure Escape closes modal and restores trigger focus.',
      priority: 'high',
      status: 'todo',
      dueDate: shiftDaysISO(1),
      updatedAt: shiftHoursISO(-5),
    },
    {
      id: 't-105',
      projectId: 'p-portal',
      title: 'Add team role assignment matrix',
      description: 'Support Owner, Maintainer, and Viewer access levels.',
      priority: 'medium',
      status: 'completed',
      dueDate: shiftDaysISO(-1),
      updatedAt: shiftHoursISO(-10),
    },
    {
      id: 't-106',
      projectId: 'p-analytics',
      title: 'Backfill partition indexes on event logs',
      description: 'Re-index Q3 telemetry partitions without locking readers.',
      priority: 'high',
      status: 'todo',
      dueDate: shiftDaysISO(-3),
      updatedAt: shiftHoursISO(-18),
    },
    {
      id: 't-107',
      projectId: 'p-analytics',
      title: 'Configure stale-metric alert threshold',
      description: 'Trigger PagerDuty notice when ingestion lags > 5 minutes.',
      priority: 'medium',
      status: 'in_progress',
      dueDate: shiftDaysISO(3),
      updatedAt: shiftHoursISO(-7),
    },
    {
      id: 't-108',
      projectId: 'p-mobile',
      title: 'Persist offline mutation queue in IndexedDB',
      description: 'Guarantee pending actions survive app restart.',
      priority: 'low',
      status: 'todo',
      dueDate: shiftDaysISO(14),
      updatedAt: shiftHoursISO(-32),
    },
  ];

  return { projects, tasks };
}

const VALID_PRIORITIES = new Set<Priority>(['low', 'medium', 'high']);
const VALID_STATUSES = new Set<TaskStatus>(['todo', 'in_progress', 'completed']);

export function readWorkspace(): { data: WorkspacePayload; warning: string | null } {
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) {
      const seed = createSampleWorkspace();
      writeWorkspace(seed);
      return { data: seed, warning: null };
    }
    const parsed = JSON.parse(raw) as Partial<WorkspacePayload>;
    if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) {
      throw new Error('Invalid persisted schema');
    }
    const projects = parsed.projects.filter(
      (p): p is Project =>
        Boolean(p) &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        typeof p.color === 'string',
    );
    const validIds = new Set(projects.map((p) => p.id));
    const tasks = parsed.tasks.filter(
      (t): t is TaskItem =>
        Boolean(t) &&
        typeof t.id === 'string' &&
        typeof t.title === 'string' &&
        validIds.has(t.projectId) &&
        VALID_PRIORITIES.has(t.priority) &&
        VALID_STATUSES.has(t.status),
    );
    return { data: { projects, tasks }, warning: null };
  } catch {
    const seed = createSampleWorkspace();
    return {
      data: seed,
      warning: 'Stored workspace data was unreadable; restored sample workspace.',
    };
  }
}

export function writeWorkspace(data: WorkspacePayload): string | null {
  try {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(data));
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Failed saving to localStorage';
  }
}

export function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}
