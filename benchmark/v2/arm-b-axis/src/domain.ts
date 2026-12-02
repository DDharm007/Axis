import { createSeedState, todayISO } from './seed';
import type {
  EngineeringTask,
  Milestone,
  OrbitState,
  Project,
  TaskFilters,
  TaskPriority,
  TaskStatus,
  Workspace,
  WorkspaceSettings,
} from './types';

export const ORBIT_STORAGE_KEY = 'orbit_axis_workspace_v2';

const PRIO_WEIGHT: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
}

export function isOverdue(task: Pick<EngineeringTask, 'dueDate' | 'status'>): boolean {
  if (!task.dueDate || task.status === 'done') return false;
  return task.dueDate < todayISO();
}

export type ParseResult =
  | { ok: true; state: OrbitState }
  | { ok: false; error: string };

/** Validate & normalize persisted or imported JSON without letting corrupt schemas crash ORBIT. */
export function parseOrbitStorage(raw: string): ParseResult {
  try {
    const parsed = JSON.parse(raw) as Partial<OrbitState>;
    if (
      !parsed ||
      !Array.isArray(parsed.workspaces) ||
      parsed.workspaces.length === 0 ||
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.tasks)
    ) {
      return { ok: false, error: 'Invalid ORBIT workspace snapshot schema.' };
    }
    const seed = createSeedState();
    const wsIds = new Set(parsed.workspaces.map((w) => w.id));
    const activeWorkspaceId =
      parsed.activeWorkspaceId && wsIds.has(parsed.activeWorkspaceId)
        ? parsed.activeWorkspaceId
        : parsed.workspaces[0]!.id;

    const projects = parsed.projects.filter(
      (p) => p && typeof p.id === 'string' && typeof p.name === 'string' && wsIds.has(p.workspaceId),
    );
    const projIds = new Set(projects.map((p) => p.id));

    const tasks = parsed.tasks.filter(
      (t) =>
        t &&
        typeof t.id === 'string' &&
        typeof t.title === 'string' &&
        projIds.has(t.projectId) &&
        wsIds.has(t.workspaceId),
    );
    const milestones = Array.isArray(parsed.milestones)
      ? parsed.milestones.filter((m) => m && projIds.has(m.projectId) && wsIds.has(m.workspaceId))
      : [];

    const state: OrbitState = {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      activeWorkspaceId,
      workspaces: parsed.workspaces,
      members: Array.isArray(parsed.members) ? parsed.members : seed.members,
      projects,
      milestones,
      tasks,
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      settings: { ...seed.settings, ...parsed.settings },
    };
    return { ok: true, state };
  } catch {
    return { ok: false, error: 'Stored ORBIT workspace JSON was corrupted; restored sample workspace.' };
  }
}

export function loadOrbitState(): { state: OrbitState; warning: string | null } {
  try {
    const raw = window.localStorage.getItem(ORBIT_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveOrbitState(seed);
      return { state: seed, warning: null };
    }
    const parsed = parseOrbitStorage(raw);
    if (!parsed.ok) {
      const seed = createSeedState();
      return { state: seed, warning: parsed.error };
    }
    return { state: parsed.state, warning: null };
  } catch {
    return {
      state: createSeedState(),
      warning: 'Could not read localStorage; loaded default sample workspace.',
    };
  }
}

export function saveOrbitState(state: OrbitState): string | null {
  try {
    window.localStorage.setItem(ORBIT_STORAGE_KEY, JSON.stringify(state));
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Unable to save workspace state';
  }
}

export type OrbitAction =
  | { type: 'SWITCH_WORKSPACE'; workspaceId: string }
  | { type: 'CREATE_WORKSPACE'; payload: Omit<Workspace, 'id' | 'createdAt'> }
  | { type: 'UPDATE_WORKSPACE'; workspaceId: string; patch: Partial<Pick<Workspace, 'name' | 'slug' | 'description' | 'accentColor'>> }
  | { type: 'CREATE_PROJECT'; payload: Omit<Project, 'id' | 'workspaceId' | 'updatedAt'> }
  | { type: 'UPDATE_PROJECT'; projectId: string; patch: Partial<Omit<Project, 'id' | 'workspaceId'>> }
  | { type: 'DELETE_PROJECT'; projectId: string }
  | { type: 'CREATE_MILESTONE'; payload: Omit<Milestone, 'id' | 'workspaceId'> }
  | { type: 'TOGGLE_MILESTONE'; milestoneId: string }
  | { type: 'DELETE_MILESTONE'; milestoneId: string }
  | { type: 'CREATE_TASK'; payload: Omit<EngineeringTask, 'id' | 'key' | 'workspaceId' | 'comments' | 'updatedAt'> }
  | { type: 'UPDATE_TASK'; taskId: string; patch: Partial<Omit<EngineeringTask, 'id' | 'workspaceId'>> }
  | { type: 'DELETE_TASK'; taskId: string }
  | { type: 'ADD_TASK_COMMENT'; taskId: string; authorId: string; body: string }
  | { type: 'MARK_NOTIFICATION_READ'; notificationId: string; read: boolean }
  | { type: 'MARK_ALL_NOTIFICATIONS_READ' }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<WorkspaceSettings> }
  | { type: 'REPLACE_STATE'; state: OrbitState }
  | { type: 'RESET_SEED' };

export function orbitReducer(state: OrbitState, action: OrbitAction): OrbitState {
  const now = new Date().toISOString();
  const wsId = state.activeWorkspaceId;
  const leadActor =
    state.members.find((m) => m.workspaceId === wsId)?.id ?? state.members[0]?.id ?? 'm-1';

  switch (action.type) {
    case 'SWITCH_WORKSPACE':
      if (!state.workspaces.some((w) => w.id === action.workspaceId)) return state;
      return { ...state, activeWorkspaceId: action.workspaceId };

    case 'CREATE_WORKSPACE': {
      const ws: Workspace = { id: makeId('ws'), createdAt: now, ...action.payload };
      return {
        ...state,
        activeWorkspaceId: ws.id,
        workspaces: [...state.workspaces, ws],
        activities: [
          {
            id: makeId('ev'),
            workspaceId: ws.id,
            actorId: leadActor,
            entityType: 'workspace',
            entityId: ws.id,
            summary: `Created workspace "${ws.name}" (${ws.slug})`,
            timestamp: now,
          },
          ...state.activities,
        ],
      };
    }

    case 'UPDATE_WORKSPACE':
      return {
        ...state,
        workspaces: state.workspaces.map((w) =>
          w.id === action.workspaceId ? { ...w, ...action.patch } : w,
        ),
      };

    case 'CREATE_PROJECT': {
      const project: Project = {
        id: makeId('proj'),
        workspaceId: wsId,
        updatedAt: now,
        ...action.payload,
      };
      return {
        ...state,
        projects: [project, ...state.projects],
        activities: [
          {
            id: makeId('ev'),
            workspaceId: wsId,
            actorId: project.leadId || leadActor,
            entityType: 'project',
            entityId: project.id,
            summary: `Launched project "${project.name}"`,
            timestamp: now,
          },
          ...state.activities,
        ],
        notifications: [
          {
            id: makeId('notif'),
            workspaceId: wsId,
            title: `New project: ${project.name}`,
            detail: `Target date ${project.targetDate || 'unscheduled'}.`,
            severity: 'success',
            read: false,
            timestamp: now,
            targetPage: 'projects',
          },
          ...state.notifications,
        ],
      };
    }

    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((p) =>
          p.id === action.projectId ? { ...p, ...action.patch, updatedAt: now } : p,
        ),
        activities: [
          {
            id: makeId('ev'),
            workspaceId: wsId,
            actorId: leadActor,
            entityType: 'project',
            entityId: action.projectId,
            summary: `Updated project details`,
            timestamp: now,
          },
          ...state.activities,
        ],
      };

    case 'DELETE_PROJECT': {
      const target = state.projects.find((p) => p.id === action.projectId);
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.projectId),
        tasks: state.tasks.filter((t) => t.projectId !== action.projectId),
        milestones: state.milestones.filter((m) => m.projectId !== action.projectId),
        activities: [
          {
            id: makeId('ev'),
            workspaceId: wsId,
            actorId: leadActor,
            entityType: 'project',
            entityId: action.projectId,
            summary: `Deleted project "${target?.name ?? action.projectId}" and cascaded child records`,
            timestamp: now,
          },
          ...state.activities,
        ],
      };
    }

    case 'CREATE_MILESTONE': {
      const ms: Milestone = { id: makeId('ms'), workspaceId: wsId, ...action.payload };
      return {
        ...state,
        milestones: [...state.milestones, ms],
        activities: [
          {
            id: makeId('ev'),
            workspaceId: wsId,
            actorId: leadActor,
            entityType: 'milestone',
            entityId: ms.id,
            summary: `Added milestone "${ms.title}"`,
            timestamp: now,
          },
          ...state.activities,
        ],
      };
    }

    case 'TOGGLE_MILESTONE':
      return {
        ...state,
        milestones: state.milestones.map((m) =>
          m.id === action.milestoneId ? { ...m, completed: !m.completed } : m,
        ),
      };

    case 'DELETE_MILESTONE':
      return {
        ...state,
        milestones: state.milestones.filter((m) => m.id !== action.milestoneId),
      };

    case 'CREATE_TASK': {
      const ws = state.workspaces.find((w) => w.id === wsId);
      const wsTasks = state.tasks.filter((t) => t.workspaceId === wsId).length;
      const key = `${ws?.slug ?? 'ORB'}-${110 + wsTasks}`;
      const task: EngineeringTask = {
        id: makeId('task'),
        key,
        workspaceId: wsId,
        comments: [],
        updatedAt: now,
        ...action.payload,
      };
      return {
        ...state,
        tasks: [task, ...state.tasks],
        projects: state.projects.map((p) =>
          p.id === task.projectId ? { ...p, updatedAt: now } : p,
        ),
        activities: [
          {
            id: makeId('ev'),
            workspaceId: wsId,
            actorId: task.assigneeId || leadActor,
            entityType: 'task',
            entityId: task.id,
            summary: `Created ${task.key}: ${task.title}`,
            timestamp: now,
          },
          ...state.activities,
        ],
        notifications: [
          {
            id: makeId('notif'),
            workspaceId: wsId,
            title: `Task ${task.key} created`,
            detail: `${task.title} (${task.priority.toUpperCase()})`,
            severity: 'info',
            read: false,
            timestamp: now,
            targetPage: 'tasks',
          },
          ...state.notifications,
        ],
      };
    }

    case 'UPDATE_TASK': {
      const prevTask = state.tasks.find((t) => t.id === action.taskId);
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.taskId ? { ...t, ...action.patch, updatedAt: now } : t,
        ),
        activities: [
          {
            id: makeId('ev'),
            workspaceId: prevTask?.workspaceId ?? wsId,
            actorId: prevTask?.assigneeId ?? leadActor,
            entityType: 'task',
            entityId: action.taskId,
            summary: `Updated ${prevTask?.key ?? action.taskId}${action.patch.status ? ` → ${action.patch.status}` : ''}`,
            timestamp: now,
          },
          ...state.activities,
        ],
      };
    }

    case 'DELETE_TASK': {
      const prevTask = state.tasks.find((t) => t.id === action.taskId);
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.taskId),
        activities: [
          {
            id: makeId('ev'),
            workspaceId: prevTask?.workspaceId ?? wsId,
            actorId: leadActor,
            entityType: 'task',
            entityId: action.taskId,
            summary: `Removed task ${prevTask?.key ?? action.taskId}`,
            timestamp: now,
          },
          ...state.activities,
        ],
      };
    }

    case 'ADD_TASK_COMMENT':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.taskId
            ? {
                ...t,
                updatedAt: now,
                comments: [
                  ...t.comments,
                  {
                    id: makeId('cmt'),
                    authorId: action.authorId,
                    body: action.body,
                    createdAt: now,
                  },
                ],
              }
            : t,
        ),
      };

    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.notificationId ? { ...n, read: action.read } : n,
        ),
      };

    case 'MARK_ALL_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.workspaceId === wsId ? { ...n, read: true } : n,
        ),
      };

    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.patch },
      };

    case 'REPLACE_STATE':
      return action.state;

    case 'RESET_SEED':
      return createSeedState();
  }
}

export function filterAndSortTasks(
  tasks: EngineeringTask[],
  filters: TaskFilters,
): EngineeringTask[] {
  const q = filters.search.trim().toLowerCase();
  const list = tasks.filter((t) => {
    if (filters.status !== 'all' && t.status !== filters.status) return false;
    if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
    if (filters.projectId !== 'all' && t.projectId !== filters.projectId) return false;
    if (filters.assigneeId !== 'all' && t.assigneeId !== filters.assigneeId) return false;
    if (filters.overdueOnly && !isOverdue(t)) return false;
    if (
      q &&
      !t.title.toLowerCase().includes(q) &&
      !t.key.toLowerCase().includes(q) &&
      !t.description.toLowerCase().includes(q) &&
      !t.labels.some((l) => l.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });

  list.sort((a, b) => {
    switch (filters.sort) {
      case 'due_asc':
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
      case 'due_desc':
        return (b.dueDate || '0000-01-01').localeCompare(a.dueDate || '0000-01-01');
      case 'priority_desc':
        return PRIO_WEIGHT[b.priority] - PRIO_WEIGHT[a.priority];
      case 'priority_asc':
        return PRIO_WEIGHT[a.priority] - PRIO_WEIGHT[b.priority];
      case 'updated_desc':
        return b.updatedAt.localeCompare(a.updatedAt);
    }
  });
  return list;
}

export interface WorkspaceSummaryMetrics {
  totalProjects: number;
  atRiskProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completionPct: number;
  totalEstimateHours: number;
  completedHours: number;
  unreadNotifications: number;
}

export function computeWorkspaceMetrics(
  projects: Project[],
  tasks: EngineeringTask[],
  notifications: OrbitState['notifications'],
): WorkspaceSummaryMetrics {
  const totalProjects = projects.length;
  const atRiskProjects = projects.filter((p) => p.health !== 'on_track').length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter(isOverdue).length;
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalEstimateHours = tasks.reduce((acc, t) => acc + t.estimateHours, 0);
  const completedHours = tasks
    .filter((t) => t.status === 'done')
    .reduce((acc, t) => acc + t.estimateHours, 0);
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  return {
    totalProjects,
    atRiskProjects,
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    completionPct,
    totalEstimateHours,
    completedHours,
    unreadNotifications,
  };
}

export function computeProjectProgress(
  projectId: string,
  tasks: EngineeringTask[],
  milestones: Milestone[],
): { totalTasks: number; doneTasks: number; milestoneTotal: number; milestoneDone: number; pct: number } {
  const pTasks = tasks.filter((t) => t.projectId === projectId);
  const pMs = milestones.filter((m) => m.projectId === projectId);
  const doneTasks = pTasks.filter((t) => t.status === 'done').length;
  const milestoneDone = pMs.filter((m) => m.completed).length;
  const units = pTasks.length + pMs.length;
  const completedUnits = doneTasks + milestoneDone;
  const pct = units > 0 ? Math.round((completedUnits / units) * 100) : 0;
  return {
    totalTasks: pTasks.length,
    doneTasks,
    milestoneTotal: pMs.length,
    milestoneDone,
    pct,
  };
}

export interface AnalyticsBreakdown {
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  completionRatePct: number;
  totalHours: number;
  doneHours: number;
}

export function computeAnalyticsBreakdown(tasks: EngineeringTask[]): AnalyticsBreakdown {
  const byStatus: Record<TaskStatus, number> = {
    backlog: 0,
    todo: 0,
    in_progress: 0,
    in_review: 0,
    done: 0,
  };
  const byPriority: Record<TaskPriority, number> = {
    urgent: 0,
    high: 0,
    medium: 0,
    low: 0,
  };
  let totalHours = 0;
  let doneHours = 0;
  for (const t of tasks) {
    byStatus[t.status] += 1;
    byPriority[t.priority] += 1;
    totalHours += t.estimateHours;
    if (t.status === 'done') doneHours += t.estimateHours;
  }
  const completionRatePct =
    tasks.length > 0 ? Math.round((byStatus.done / tasks.length) * 100) : 0;
  return { byStatus, byPriority, completionRatePct, totalHours, doneHours };
}
