import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedState } from '../data/seed';
import {
  ActivityEvent,
  AppSettings,
  LabelDef,
  Milestone,
  NotificationItem,
  OrbitState,
  Project,
  Task,
  TaskStatus,
  TaskViewMode,
  TeamMember,
  ViewId,
  Workspace,
} from '../types/orbit';
import { TASK_STATUS_META } from '../utils/calculations';

const STORAGE_KEY = 'orbit_engops_state_v1';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface TaskFilterPreset {
  status?: TaskStatus | 'all';
  projectId?: string | 'all';
  assigneeId?: string | 'all';
  search?: string;
}

interface NewTaskModalOptions {
  defaultStatus?: TaskStatus;
  defaultProjectId?: string;
  defaultAssigneeId?: string | null;
}

interface OrbitContextValue {
  state: OrbitState;
  activeWorkspace: Workspace;
  workspaceProjects: Project[];
  workspaceTasks: Task[];
  workspaceCycles: OrbitState['cycles'];
  workspaceLabels: LabelDef[];
  workspaceMembers: TeamMember[];
  workspaceActivities: ActivityEvent[];
  workspaceNotifications: NotificationItem[];
  unreadNotificationsCount: number;
  currentUser: TeamMember;

  // Navigation & overlays
  activeView: ViewId;
  setActiveView: (view: ViewId) => void;
  taskViewMode: TaskViewMode;
  setTaskViewMode: (mode: TaskViewMode) => void;
  taskFilterPreset: TaskFilterPreset | null;
  setTaskFilterPreset: (preset: TaskFilterPreset | null) => void;
  selectedTaskId: string | null;
  openTask: (taskId: string | null) => void;
  selectedProjectId: string | null;
  openProject: (projectId: string | null) => void;
  newTaskOptions: NewTaskModalOptions | null;
  openNewTaskModal: (opts?: NewTaskModalOptions) => void;
  closeNewTaskModal: () => void;
  isProjectModalOpen: boolean;
  setProjectModalOpen: (open: boolean) => void;
  isWorkspaceModalOpen: boolean;
  setWorkspaceModalOpen: (open: boolean) => void;
  isCommandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  isShortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;

  // Toasts
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Mutations
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (input: Omit<Workspace, 'id' | 'createdAt'>) => Workspace;
  updateWorkspace: (workspaceId: string, patch: Partial<Workspace>) => void;

  createTask: (
    input: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'comments' | 'subtasks' | 'blockedByIds'> & {
      subtasks?: Task['subtasks'];
      blockedByIds?: string[];
    }
  ) => Task;
  updateTask: (taskId: string, patch: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  bulkUpdateTasks: (taskIds: string[], patch: Partial<Task>) => void;
  bulkDeleteTasks: (taskIds: string[]) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  addComment: (taskId: string, body: string) => void;

  createProject: (input: Omit<Project, 'id' | 'createdAt'>) => Project;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  createMilestone: (input: Omit<Milestone, 'id'>) => void;
  toggleMilestone: (milestoneId: string) => void;
  deleteMilestone: (milestoneId: string) => void;

  addMember: (input: Omit<TeamMember, 'id' | 'initials'>) => void;
  updateMember: (memberId: string, patch: Partial<TeamMember>) => void;

  addLabel: (name: string, color: LabelDef['color']) => void;
  deleteLabel: (labelId: string) => void;

  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;

  updateSettings: (patch: Partial<AppSettings>) => void;
  resetAllData: () => void;
  importState: (rawJson: string) => boolean;
}

const OrbitContext = createContext<OrbitContextValue | null>(null);

function loadInitialState(): OrbitState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as OrbitState;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.workspaces) || parsed.workspaces.length === 0) {
      return createSeedState();
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const OrbitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<OrbitState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>('command-center');
  const [taskViewMode, setTaskViewMode] = useState<TaskViewMode>('kanban');
  const [taskFilterPreset, setTaskFilterPreset] = useState<TaskFilterPreset | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [newTaskOptions, setNewTaskOptions] = useState<NewTaskModalOptions | null>(null);
  const [isProjectModalOpen, setProjectModalOpen] = useState(false);
  const [isWorkspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [isCommandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setShortcutsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const activeWorkspace = useMemo(
    () => state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0],
    [state.workspaces, state.activeWorkspaceId]
  );

  const workspaceProjects = useMemo(
    () => state.projects.filter((p) => p.workspaceId === activeWorkspace.id),
    [state.projects, activeWorkspace.id]
  );

  const workspaceTasks = useMemo(
    () => state.tasks.filter((t) => t.workspaceId === activeWorkspace.id),
    [state.tasks, activeWorkspace.id]
  );

  const workspaceCycles = useMemo(
    () => state.cycles.filter((c) => c.workspaceId === activeWorkspace.id),
    [state.cycles, activeWorkspace.id]
  );

  const workspaceLabels = useMemo(
    () => state.labels.filter((l) => l.workspaceId === activeWorkspace.id),
    [state.labels, activeWorkspace.id]
  );

  const workspaceMembers = useMemo(
    () => state.members.filter((m) => m.workspaceIds.includes(activeWorkspace.id)),
    [state.members, activeWorkspace.id]
  );

  const workspaceActivities = useMemo(
    () =>
      [...state.activities]
        .filter((a) => a.workspaceId === activeWorkspace.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.activities, activeWorkspace.id]
  );

  const workspaceNotifications = useMemo(
    () =>
      [...state.notifications]
        .filter((n) => n.workspaceId === activeWorkspace.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.notifications, activeWorkspace.id]
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const currentUser = useMemo(
    () => state.members.find((m) => m.id === state.settings.currentUserId) ?? state.members[0],
    [state.members, state.settings.currentUserId]
  );

  const openTask = useCallback((taskId: string | null) => {
    setSelectedTaskId(taskId);
  }, []);

  const openProject = useCallback((projectId: string | null) => {
    setSelectedProjectId(projectId);
  }, []);

  const openNewTaskModal = useCallback((opts: NewTaskModalOptions = {}) => {
    setNewTaskOptions(opts);
  }, []);

  const closeNewTaskModal = useCallback(() => {
    setNewTaskOptions(null);
  }, []);

  const switchWorkspace = useCallback(
    (workspaceId: string) => {
      setState((prev) => ({ ...prev, activeWorkspaceId: workspaceId }));
      setSelectedTaskId(null);
      setSelectedProjectId(null);
      setTaskFilterPreset(null);
      const ws = state.workspaces.find((w) => w.id === workspaceId);
      if (ws) {
        pushToast({ title: `Switched to ${ws.name}`, description: `Workspace key: ${ws.key}`, tone: 'info' });
      }
    },
    [state.workspaces, pushToast]
  );

  const createWorkspace = useCallback(
    (input: Omit<Workspace, 'id' | 'createdAt'>): Workspace => {
      const id = makeId('ws');
      const ws: Workspace = {
        ...input,
        id,
        key: input.key.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'ORB',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const defaultCycleId = makeId('cyc');
      const today = new Date();
      const end = new Date();
      end.setDate(today.getDate() + ws.sprintLengthDays);

      setState((prev) => ({
        ...prev,
        activeWorkspaceId: id,
        workspaces: [...prev.workspaces, ws],
        members: prev.members.map((m) =>
          m.id === prev.settings.currentUserId
            ? { ...m, workspaceIds: [...new Set([...m.workspaceIds, id])] }
            : m
        ),
        cycles: [
          ...prev.cycles,
          {
            id: defaultCycleId,
            workspaceId: id,
            name: `Cycle 01 · ${ws.name} Kickoff`,
            startDate: today.toISOString().slice(0, 10),
            endDate: end.toISOString().slice(0, 10),
            status: 'active',
            plannedPoints: 20,
          },
        ],
        labels: [
          ...prev.labels,
          { id: makeId('lbl'), workspaceId: id, name: 'core', color: ws.accent },
          { id: makeId('lbl'), workspaceId: id, name: 'bugfix', color: 'rose' },
        ],
        nextTaskNumbers: { ...prev.nextTaskNumbers, [id]: 101 },
        activities: [
          {
            id: makeId('act'),
            workspaceId: id,
            actorId: prev.settings.currentUserId,
            kind: 'workspace_created',
            entityType: 'workspace',
            entityId: id,
            summary: `Created workspace ${ws.name} (${ws.key})`,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      pushToast({ title: `Workspace ${ws.name} created`, tone: 'success' });
      return ws;
    },
    [pushToast]
  );

  const updateWorkspace = useCallback(
    (workspaceId: string, patch: Partial<Workspace>) => {
      setState((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((w) => (w.id === workspaceId ? { ...w, ...patch } : w)),
      }));
      pushToast({ title: 'Workspace settings saved', tone: 'success' });
    },
    [pushToast]
  );

  const createTask: OrbitContextValue['createTask'] = useCallback(
    (input) => {
      const ws = state.workspaces.find((w) => w.id === input.workspaceId) ?? activeWorkspace;
      const nextNum = state.nextTaskNumbers[ws.id] ?? 101;
      const newId = `${ws.key}-${nextNum}`;
      const now = new Date().toISOString();
      const task: Task = {
        ...input,
        id: newId,
        subtasks: input.subtasks ?? [],
        comments: [],
        blockedByIds: input.blockedByIds ?? [],
        createdAt: now,
        updatedAt: now,
        completedAt: input.status === 'done' ? now : undefined,
      };

      setState((prev) => ({
        ...prev,
        tasks: [task, ...prev.tasks],
        nextTaskNumbers: { ...prev.nextTaskNumbers, [ws.id]: nextNum + 1 },
        activities: [
          {
            id: makeId('act'),
            workspaceId: ws.id,
            actorId: prev.settings.currentUserId,
            kind: 'task_created',
            entityType: 'task',
            entityId: newId,
            summary: `Created ${newId}: ${task.title}`,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      pushToast({ title: `Created ${newId}`, description: task.title, tone: 'success' });
      return task;
    },
    [state.workspaces, state.nextTaskNumbers, activeWorkspace, pushToast]
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<Task>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const existing = prev.tasks.find((t) => t.id === taskId);
        if (!existing) return prev;

        const nextStatus = patch.status ?? existing.status;
        const completedAt =
          nextStatus === 'done'
            ? existing.completedAt ?? now
            : patch.status && patch.status !== 'done'
              ? undefined
              : existing.completedAt;

        const updated: Task = {
          ...existing,
          ...patch,
          updatedAt: now,
          completedAt,
        };

        const activitiesToAdd: ActivityEvent[] = [];
        const notificationsToAdd: NotificationItem[] = [];

        if (patch.status && patch.status !== existing.status) {
          const kind: ActivityEvent['kind'] =
            patch.status === 'done'
              ? 'task_completed'
              : patch.status === 'blocked'
                ? 'task_blocked'
                : 'task_updated';
          activitiesToAdd.push({
            id: makeId('act'),
            workspaceId: existing.workspaceId,
            actorId: prev.settings.currentUserId,
            kind,
            entityType: 'task',
            entityId: existing.id,
            summary: `Moved ${existing.id} to ${TASK_STATUS_META[patch.status].label}`,
            detail: existing.title,
            createdAt: now,
          });
          if (patch.status === 'blocked') {
            notificationsToAdd.push({
              id: makeId('notif'),
              workspaceId: existing.workspaceId,
              title: `${existing.id} marked Blocked`,
              message: existing.title,
              severity: 'warning',
              read: false,
              entityType: 'task',
              entityId: existing.id,
              createdAt: now,
            });
          }
        } else if (patch.assigneeId !== undefined && patch.assigneeId !== existing.assigneeId) {
          const assignee = prev.members.find((m) => m.id === patch.assigneeId);
          activitiesToAdd.push({
            id: makeId('act'),
            workspaceId: existing.workspaceId,
            actorId: prev.settings.currentUserId,
            kind: 'task_updated',
            entityType: 'task',
            entityId: existing.id,
            summary: `Assigned ${existing.id} to ${assignee ? assignee.name : 'Unassigned'}`,
            createdAt: now,
          });
        }

        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? updated : t)),
          activities: [...activitiesToAdd, ...prev.activities],
          notifications: [...notificationsToAdd, ...prev.notifications],
        };
      });
    },
    []
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
      setSelectedTaskId((curr) => (curr === taskId ? null : curr));
      pushToast({ title: `Deleted ${taskId}`, tone: 'info' });
    },
    [pushToast]
  );

  const bulkUpdateTasks = useCallback(
    (taskIds: string[], patch: Partial<Task>) => {
      const now = new Date().toISOString();
      const idSet = new Set(taskIds);
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (!idSet.has(t.id)) return t;
          const nextStatus = patch.status ?? t.status;
          return {
            ...t,
            ...patch,
            updatedAt: now,
            completedAt: nextStatus === 'done' ? t.completedAt ?? now : undefined,
          };
        }),
      }));
      pushToast({ title: `Updated ${taskIds.length} task${taskIds.length > 1 ? 's' : ''}`, tone: 'success' });
    },
    [pushToast]
  );

  const bulkDeleteTasks = useCallback(
    (taskIds: string[]) => {
      const idSet = new Set(taskIds);
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => !idSet.has(t.id)),
      }));
      pushToast({ title: `Deleted ${taskIds.length} task${taskIds.length > 1 ? 's' : ''}`, tone: 'info' });
    },
    [pushToast]
  );

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updatedAt: now,
              subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, completed: !s.completed } : s)),
            }
          : t
      ),
    }));
  }, []);

  const addSubtask = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updatedAt: now,
              subtasks: [...t.subtasks, { id: makeId('st'), title: trimmed, completed: false }],
            }
          : t
      ),
    }));
  }, []);

  const deleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, updatedAt: now, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
          : t
      ),
    }));
  }, []);

  const addComment = useCallback((taskId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                updatedAt: now,
                comments: [
                  ...t.comments,
                  { id: makeId('cm'), authorId: prev.settings.currentUserId, body: trimmed, createdAt: now },
                ],
              }
            : t
        ),
        activities: [
          {
            id: makeId('act'),
            workspaceId: target.workspaceId,
            actorId: prev.settings.currentUserId,
            kind: 'comment_added',
            entityType: 'task',
            entityId: target.id,
            summary: `Commented on ${target.id}`,
            detail: trimmed.slice(0, 120),
            createdAt: now,
          },
          ...prev.activities,
        ],
      };
    });
  }, []);

  const createProject = useCallback(
    (input: Omit<Project, 'id' | 'createdAt'>): Project => {
      const now = new Date().toISOString();
      const project: Project = {
        ...input,
        id: makeId('proj'),
        code: input.code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'PRJ',
        createdAt: now.slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        projects: [project, ...prev.projects],
        activities: [
          {
            id: makeId('act'),
            workspaceId: project.workspaceId,
            actorId: prev.settings.currentUserId,
            kind: 'project_updated',
            entityType: 'project',
            entityId: project.id,
            summary: `Launched project ${project.name} (${project.code})`,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      pushToast({ title: `Project ${project.name} created`, tone: 'success' });
      return project;
    },
    [pushToast]
  );

  const updateProject = useCallback(
    (projectId: string, patch: Partial<Project>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const existing = prev.projects.find((p) => p.id === projectId);
        if (!existing) return prev;
        return {
          ...prev,
          projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...patch } : p)),
          activities: [
            {
              id: makeId('act'),
              workspaceId: existing.workspaceId,
              actorId: prev.settings.currentUserId,
              kind: 'project_updated',
              entityType: 'project',
              entityId: existing.id,
              summary: `Updated project ${patch.name ?? existing.name}`,
              createdAt: now,
            },
            ...prev.activities,
          ],
        };
      });
      pushToast({ title: 'Project updated', tone: 'success' });
    },
    [pushToast]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
        milestones: prev.milestones.filter((m) => m.projectId !== projectId),
        tasks: prev.tasks.filter((t) => t.projectId !== projectId),
      }));
      setSelectedProjectId((curr) => (curr === projectId ? null : curr));
      pushToast({ title: 'Project and linked items removed', tone: 'info' });
    },
    [pushToast]
  );

  const createMilestone = useCallback(
    (input: Omit<Milestone, 'id'>) => {
      const ms: Milestone = { ...input, id: makeId('ms') };
      setState((prev) => ({ ...prev, milestones: [...prev.milestones, ms] }));
      pushToast({ title: `Milestone "${ms.title}" added`, tone: 'success' });
    },
    [pushToast]
  );

  const toggleMilestone = useCallback((milestoneId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.milestones.find((m) => m.id === milestoneId);
      if (!target) return prev;
      const proj = prev.projects.find((p) => p.id === target.projectId);
      const nextCompleted = !target.completed;
      return {
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: nextCompleted } : m
        ),
        activities:
          nextCompleted && proj
            ? [
                {
                  id: makeId('act'),
                  workspaceId: proj.workspaceId,
                  actorId: prev.settings.currentUserId,
                  kind: 'milestone_completed',
                  entityType: 'milestone',
                  entityId: target.id,
                  summary: `Completed milestone ${target.title}`,
                  detail: proj.name,
                  createdAt: now,
                },
                ...prev.activities,
              ]
            : prev.activities,
      };
    });
  }, []);

  const deleteMilestone = useCallback((milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== milestoneId),
      tasks: prev.tasks.map((t) => (t.milestoneId === milestoneId ? { ...t, milestoneId: undefined } : t)),
    }));
  }, []);

  const addMember = useCallback(
    (input: Omit<TeamMember, 'id' | 'initials'>) => {
      const parts = input.name.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : input.name.slice(0, 2).toUpperCase();
      const member: TeamMember = { ...input, id: makeId('mem'), initials };
      setState((prev) => ({ ...prev, members: [...prev.members, member] }));
      pushToast({ title: `Added ${member.name} to team`, tone: 'success' });
    },
    [pushToast]
  );

  const updateMember = useCallback(
    (memberId: string, patch: Partial<TeamMember>) => {
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
      }));
      pushToast({ title: 'Member profile updated', tone: 'success' });
    },
    [pushToast]
  );

  const addLabel = useCallback(
    (name: string, color: LabelDef['color']) => {
      const clean = name.trim().toLowerCase().replace(/\s+/g, '-');
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        labels: [...prev.labels, { id: makeId('lbl'), workspaceId: activeWorkspace.id, name: clean, color }],
      }));
      pushToast({ title: `Label "${clean}" created`, tone: 'success' });
    },
    [activeWorkspace.id, pushToast]
  );

  const deleteLabel = useCallback((labelId: string) => {
    setState((prev) => ({
      ...prev,
      labels: prev.labels.filter((l) => l.id !== labelId),
    }));
  }, []);

  const markNotificationRead = useCallback((notifId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast({ title: 'All notifications marked read', tone: 'info' });
  }, [pushToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = createSeedState();
    setState(fresh);
    setSelectedTaskId(null);
    setSelectedProjectId(null);
    setTaskFilterPreset(null);
    pushToast({ title: 'Demo data restored to defaults', tone: 'info' });
  }, [pushToast]);

  const importState = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as OrbitState;
        if (!parsed || !Array.isArray(parsed.workspaces) || !Array.isArray(parsed.tasks)) {
          return false;
        }
        setState(parsed);
        pushToast({ title: 'Workspace data imported', tone: 'success' });
        return true;
      } catch {
        return false;
      }
    },
    [pushToast]
  );

  const value: OrbitContextValue = {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceTasks,
    workspaceCycles,
    workspaceLabels,
    workspaceMembers,
    workspaceActivities,
    workspaceNotifications,
    unreadNotificationsCount,
    currentUser,
    activeView,
    setActiveView,
    taskViewMode,
    setTaskViewMode,
    taskFilterPreset,
    setTaskFilterPreset,
    selectedTaskId,
    openTask,
    selectedProjectId,
    openProject,
    newTaskOptions,
    openNewTaskModal,
    closeNewTaskModal,
    isProjectModalOpen,
    setProjectModalOpen,
    isWorkspaceModalOpen,
    setWorkspaceModalOpen,
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    isShortcutsOpen,
    setShortcutsOpen,
    toasts,
    pushToast,
    dismissToast,
    switchWorkspace,
    createWorkspace,
    updateWorkspace,
    createTask,
    updateTask,
    deleteTask,
    bulkUpdateTasks,
    bulkDeleteTasks,
    toggleSubtask,
    addSubtask,
    deleteSubtask,
    addComment,
    createProject,
    updateProject,
    deleteProject,
    createMilestone,
    toggleMilestone,
    deleteMilestone,
    addMember,
    updateMember,
    addLabel,
    deleteLabel,
    markNotificationRead,
    markAllNotificationsRead,
    updateSettings,
    resetAllData,
    importState,
  };

  return <OrbitContext.Provider value={value}>{children}</OrbitContext.Provider>;
};

export function useOrbit(): OrbitContextValue {
  const ctx = useContext(OrbitContext);
  if (!ctx) throw new Error('useOrbit must be used inside OrbitProvider');
  return ctx;
}
