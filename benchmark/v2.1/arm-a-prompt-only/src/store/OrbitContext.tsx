import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_SEED_STATE } from '../data/seed';
import type {
  ActivityCategory,
  ActivityEvent,
  AppNotification,
  DensityMode,
  EngineeringTask,
  MemberPresence,
  Milestone,
  OrbitPreferences,
  OrbitState,
  Project,
  TaskPriority,
  TaskStatus,
  TeamMember,
  ThemePreference,
  Workspace,
} from '../types/orbit';
import { generateNextTaskKey, PRIORITY_META, STATUS_META } from '../utils/calculations';

const STORAGE_KEY = 'orbit_platform_state_v1';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface CreateTaskInput {
  projectId: string;
  milestoneId?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: EngineeringTask['type'];
  assigneeId?: string;
  estimatePoints: number;
  labels: string[];
  startDate: string;
  dueDate: string;
}

export interface CreateProjectInput {
  key: string;
  name: string;
  description: string;
  status: Project['status'];
  health: Project['health'];
  leadId: string;
  startDate: string;
  targetDate: string;
  tags: string[];
  color: string;
}

export interface CreateMilestoneInput {
  projectId: string;
  title: string;
  description: string;
  dueDate: string;
}

export interface CreateWorkspaceInput {
  name: string;
  key: string;
  description: string;
  accentColor: string;
  sprintName: string;
}

interface OrbitContextValue {
  state: OrbitState;
  activeWorkspace: Workspace;
  workspaceProjects: Project[];
  workspaceMilestones: Milestone[];
  workspaceTasks: EngineeringTask[];
  workspaceMembers: TeamMember[];
  workspaceActivities: ActivityEvent[];
  workspaceNotifications: AppNotification[];
  unreadNotificationsCount: number;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;

  // Workspace actions
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (input: CreateWorkspaceInput) => Workspace;
  updateWorkspace: (workspaceId: string, patch: Partial<Workspace>) => void;
  toggleIntegration: (workspaceId: string, integrationId: string) => void;

  // Task actions
  createTask: (input: CreateTaskInput) => EngineeringTask;
  updateTask: (taskId: string, patch: Partial<EngineeringTask>) => void;
  deleteTask: (taskId: string) => void;
  bulkUpdateTasks: (taskIds: string[], patch: Partial<EngineeringTask>) => void;
  bulkDeleteTasks: (taskIds: string[]) => void;
  addTaskComment: (taskId: string, body: string, authorId?: string) => void;
  toggleChecklistItem: (taskId: string, itemId: string) => void;
  addChecklistItem: (taskId: string, text: string) => void;
  deleteChecklistItem: (taskId: string, itemId: string) => void;

  // Project & Milestone actions
  createProject: (input: CreateProjectInput) => Project;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  createMilestone: (input: CreateMilestoneInput) => Milestone;
  updateMilestone: (milestoneId: string, patch: Partial<Milestone>) => void;
  deleteMilestone: (milestoneId: string) => void;

  // Team actions
  updateMember: (memberId: string, patch: Partial<Pick<TeamMember, 'capacityPoints' | 'presence'>>) => void;

  // Notifications & Preferences
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  updatePreferences: (patch: Partial<OrbitPreferences>) => void;
  setTheme: (theme: ThemePreference) => void;
  setDensity: (density: DensityMode) => void;
  resetDemoData: () => void;
}

const OrbitContext = createContext<OrbitContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-4)}`;
}

function loadInitialState(): OrbitState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SEED_STATE;
    const parsed = JSON.parse(raw) as OrbitState;
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.workspaces) &&
      parsed.workspaces.length > 0 &&
      Array.isArray(parsed.tasks) &&
      Array.isArray(parsed.projects)
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors and fall back to seed
  }
  return INITIAL_SEED_STATE;
}

export function OrbitProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<OrbitState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Sync theme, density, and reduced motion onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.preferences.theme);
    root.setAttribute('data-density', state.preferences.density);
    root.setAttribute('data-reduced-motion', String(state.preferences.reducedMotion));
  }, [state.preferences]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const appendActivity = (
    prev: OrbitState,
    params: {
      workspaceId: string;
      actorId?: string;
      category: ActivityCategory;
      summary: string;
      detail?: string;
      entityType: ActivityEvent['entityType'];
      entityId: string;
    },
  ): ActivityEvent[] => {
    const event: ActivityEvent = {
      id: uid('act'),
      workspaceId: params.workspaceId,
      actorId: params.actorId ?? prev.members[0]?.id ?? 'mem-maya',
      category: params.category,
      summary: params.summary,
      detail: params.detail,
      entityType: params.entityType,
      entityId: params.entityId,
      createdAt: new Date().toISOString(),
    };
    return [event, ...prev.activities].slice(0, 120);
  };

  const activeWorkspace = useMemo(
    () =>
      state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0],
    [state.workspaces, state.activeWorkspaceId],
  );

  const workspaceProjects = useMemo(
    () => state.projects.filter((p) => p.workspaceId === activeWorkspace.id),
    [state.projects, activeWorkspace.id],
  );

  const workspaceMilestones = useMemo(
    () => state.milestones.filter((m) => m.workspaceId === activeWorkspace.id),
    [state.milestones, activeWorkspace.id],
  );

  const workspaceTasks = useMemo(
    () => state.tasks.filter((t) => t.workspaceId === activeWorkspace.id),
    [state.tasks, activeWorkspace.id],
  );

  const workspaceMembers = useMemo(
    () => state.members.filter((m) => m.workspaceIds.includes(activeWorkspace.id)),
    [state.members, activeWorkspace.id],
  );

  const workspaceActivities = useMemo(
    () =>
      state.activities
        .filter((a) => a.workspaceId === activeWorkspace.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [state.activities, activeWorkspace.id],
  );

  const workspaceNotifications = useMemo(
    () =>
      state.notifications
        .filter((n) => n.workspaceId === activeWorkspace.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [state.notifications, activeWorkspace.id],
  );

  const unreadNotificationsCount = useMemo(
    () => workspaceNotifications.filter((n) => !n.read).length,
    [workspaceNotifications],
  );

  const switchWorkspace = useCallback(
    (workspaceId: string) => {
      setState((prev) => {
        if (!prev.workspaces.some((w) => w.id === workspaceId)) return prev;
        return { ...prev, activeWorkspaceId: workspaceId };
      });
      const ws = state.workspaces.find((w) => w.id === workspaceId);
      if (ws) {
        pushToast({ title: `Switched to ${ws.name}`, description: ws.sprintName, tone: 'info' });
      }
    },
    [pushToast, state.workspaces],
  );

  const createWorkspace = useCallback(
    (input: CreateWorkspaceInput): Workspace => {
      const ws: Workspace = {
        id: uid('ws'),
        name: input.name.trim(),
        key: input.key.trim().toUpperCase().slice(0, 6),
        description: input.description.trim(),
        accentColor: input.accentColor,
        sprintName: input.sprintName.trim() || 'Cycle 1 · Foundation',
        sprintEndDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        wipLimitPerMember: 3,
        incidentSlaHours: 4,
        integrations: [
          {
            id: uid('int'),
            name: 'GitHub Enterprise',
            description: 'Sync pull requests and commit status checks.',
            enabled: true,
            channel: `orbit-org/${input.key.toLowerCase()}`,
          },
          {
            id: uid('int'),
            name: 'Slack Digest',
            description: 'Daily cycle summary and blocker alerts.',
            enabled: false,
            channel: `#eng-${input.key.toLowerCase()}`,
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        activeWorkspaceId: ws.id,
        workspaces: [...prev.workspaces, ws],
        members: prev.members.map((m, idx) =>
          idx < 4 ? { ...m, workspaceIds: [...m.workspaceIds, ws.id] } : m,
        ),
        activities: appendActivity(prev, {
          workspaceId: ws.id,
          category: 'project_created',
          summary: `initialized workspace ${ws.name} (${ws.key})`,
          entityType: 'workspace',
          entityId: ws.id,
        }),
      }));
      pushToast({ title: 'Workspace created', description: `${ws.name} is now active`, tone: 'success' });
      return ws;
    },
    [pushToast],
  );

  const updateWorkspace = useCallback(
    (workspaceId: string, patch: Partial<Workspace>) => {
      setState((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((w) => (w.id === workspaceId ? { ...w, ...patch } : w)),
      }));
      pushToast({ title: 'Workspace settings saved', tone: 'success' });
    },
    [pushToast],
  );

  const toggleIntegration = useCallback((workspaceId: string, integrationId: string) => {
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) =>
        w.id === workspaceId
          ? {
              ...w,
              integrations: w.integrations.map((int) =>
                int.id === integrationId ? { ...int, enabled: !int.enabled } : int,
              ),
            }
          : w,
      ),
    }));
  }, []);

  const createTask = useCallback(
    (input: CreateTaskInput): EngineeringTask => {
      let createdTask!: EngineeringTask;
      setState((prev) => {
        const wsId = prev.activeWorkspaceId;
        const proj = prev.projects.find((p) => p.id === input.projectId);
        const key = generateNextTaskKey(proj?.key ?? 'ORB', prev.tasks);
        const now = new Date().toISOString();
        createdTask = {
          id: uid('task'),
          key,
          workspaceId: wsId,
          projectId: input.projectId,
          milestoneId: input.milestoneId || undefined,
          title: input.title.trim(),
          description: input.description.trim(),
          status: input.status,
          priority: input.priority,
          type: input.type,
          assigneeId: input.assigneeId || undefined,
          reporterId: prev.members[0]?.id ?? 'mem-maya',
          estimatePoints: input.estimatePoints,
          labels: input.labels,
          startDate: input.startDate,
          dueDate: input.dueDate,
          createdAt: now,
          updatedAt: now,
          checklist: [],
          comments: [],
        };

        return {
          ...prev,
          tasks: [createdTask, ...prev.tasks],
          activities: appendActivity(prev, {
            workspaceId: wsId,
            actorId: input.assigneeId ?? prev.members[0]?.id,
            category: 'task_created',
            summary: `created ${createdTask.key}`,
            detail: createdTask.title,
            entityType: 'task',
            entityId: createdTask.id,
          }),
        };
      });
      pushToast({
        title: `Created ${createdTask.key}`,
        description: createdTask.title,
        tone: 'success',
      });
      return createdTask;
    },
    [pushToast],
  );

  const updateTask = useCallback((taskId: string, patch: Partial<EngineeringTask>) => {
    setState((prev) => {
      const existing = prev.tasks.find((t) => t.id === taskId);
      if (!existing) return prev;
      const now = new Date().toISOString();
      const updated = { ...existing, ...patch, updatedAt: now };

      let category: ActivityCategory = 'task_updated';
      let summary = `updated ${existing.key}`;
      if (patch.status && patch.status !== existing.status) {
        category = 'status_changed';
        summary = `moved ${existing.key} to ${STATUS_META[patch.status].label}`;
      } else if (patch.priority && patch.priority !== existing.priority) {
        category = 'priority_changed';
        summary = `set ${existing.key} priority to ${PRIORITY_META[patch.priority].label}`;
      }

      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? updated : t)),
        activities: appendActivity(prev, {
          workspaceId: existing.workspaceId,
          actorId: updated.assigneeId ?? prev.members[0]?.id,
          category,
          summary,
          detail: existing.title,
          entityType: 'task',
          entityId: existing.id,
        }),
      };
    });
  }, []);

  const deleteTask = useCallback(
    (taskId: string) => {
      setState((prev) => {
        const existing = prev.tasks.find((t) => t.id === taskId);
        if (!existing) return prev;
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== taskId),
          activities: appendActivity(prev, {
            workspaceId: existing.workspaceId,
            category: 'task_deleted',
            summary: `deleted ${existing.key}`,
            detail: existing.title,
            entityType: 'task',
            entityId: existing.id,
          }),
        };
      });
      pushToast({ title: 'Task deleted', tone: 'warning' });
    },
    [pushToast],
  );

  const bulkUpdateTasks = useCallback(
    (taskIds: string[], patch: Partial<EngineeringTask>) => {
      if (taskIds.length === 0) return;
      const idSet = new Set(taskIds);
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (idSet.has(t.id) ? { ...t, ...patch, updatedAt: now } : t)),
        activities: appendActivity(prev, {
          workspaceId: prev.activeWorkspaceId,
          category: 'task_updated',
          summary: `bulk updated ${taskIds.length} tasks`,
          entityType: 'workspace',
          entityId: prev.activeWorkspaceId,
        }),
      }));
      pushToast({ title: `Updated ${taskIds.length} tasks`, tone: 'success' });
    },
    [pushToast],
  );

  const bulkDeleteTasks = useCallback(
    (taskIds: string[]) => {
      if (taskIds.length === 0) return;
      const idSet = new Set(taskIds);
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => !idSet.has(t.id)),
        activities: appendActivity(prev, {
          workspaceId: prev.activeWorkspaceId,
          category: 'task_deleted',
          summary: `deleted ${taskIds.length} tasks`,
          entityType: 'workspace',
          entityId: prev.activeWorkspaceId,
        }),
      }));
      pushToast({ title: `Deleted ${taskIds.length} tasks`, tone: 'warning' });
    },
    [pushToast],
  );

  const addTaskComment = useCallback((taskId: string, body: string, authorId?: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setState((prev) => {
      const existing = prev.tasks.find((t) => t.id === taskId);
      if (!existing) return prev;
      const resolvedAuthor = authorId ?? prev.members[0]?.id ?? 'mem-maya';
      const comment = {
        id: uid('cm'),
        authorId: resolvedAuthor,
        body: trimmed,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? { ...t, updatedAt: new Date().toISOString(), comments: [...t.comments, comment] }
            : t,
        ),
        activities: appendActivity(prev, {
          workspaceId: existing.workspaceId,
          actorId: resolvedAuthor,
          category: 'comment_added',
          summary: `commented on ${existing.key}`,
          detail: trimmed.slice(0, 90),
          entityType: 'task',
          entityId: existing.id,
        }),
      };
    });
  }, []);

  const toggleChecklistItem = useCallback((taskId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updatedAt: new Date().toISOString(),
              checklist: t.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
            }
          : t,
      ),
    }));
  }, []);

  const addChecklistItem = useCallback((taskId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updatedAt: new Date().toISOString(),
              checklist: [...t.checklist, { id: uid('chk'), text: trimmed, done: false }],
            }
          : t,
      ),
    }));
  }, []);

  const deleteChecklistItem = useCallback((taskId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updatedAt: new Date().toISOString(),
              checklist: t.checklist.filter((c) => c.id !== itemId),
            }
          : t,
      ),
    }));
  }, []);

  const createProject = useCallback(
    (input: CreateProjectInput): Project => {
      let created!: Project;
      setState((prev) => {
        created = {
          id: uid('proj'),
          workspaceId: prev.activeWorkspaceId,
          key: input.key.trim().toUpperCase().slice(0, 5),
          name: input.name.trim(),
          description: input.description.trim(),
          status: input.status,
          health: input.health,
          leadId: input.leadId,
          startDate: input.startDate,
          targetDate: input.targetDate,
          tags: input.tags,
          color: input.color,
        };
        return {
          ...prev,
          projects: [created, ...prev.projects],
          activities: appendActivity(prev, {
            workspaceId: prev.activeWorkspaceId,
            actorId: input.leadId,
            category: 'project_created',
            summary: `created project ${created.name} (${created.key})`,
            entityType: 'project',
            entityId: created.id,
          }),
        };
      });
      pushToast({ title: `Created project ${created.name}`, tone: 'success' });
      return created;
    },
    [pushToast],
  );

  const updateProject = useCallback(
    (projectId: string, patch: Partial<Project>) => {
      setState((prev) => {
        const existing = prev.projects.find((p) => p.id === projectId);
        if (!existing) return prev;
        return {
          ...prev,
          projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...patch } : p)),
          activities: appendActivity(prev, {
            workspaceId: existing.workspaceId,
            category: 'project_updated',
            summary: `updated project ${patch.name ?? existing.name}`,
            entityType: 'project',
            entityId: existing.id,
          }),
        };
      });
      pushToast({ title: 'Project updated', tone: 'success' });
    },
    [pushToast],
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
        milestones: prev.milestones.filter((m) => m.projectId !== projectId),
        tasks: prev.tasks.filter((t) => t.projectId !== projectId),
      }));
      pushToast({ title: 'Project and linked items removed', tone: 'warning' });
    },
    [pushToast],
  );

  const createMilestone = useCallback(
    (input: CreateMilestoneInput): Milestone => {
      let created!: Milestone;
      setState((prev) => {
        created = {
          id: uid('ms'),
          workspaceId: prev.activeWorkspaceId,
          projectId: input.projectId,
          title: input.title.trim(),
          description: input.description.trim(),
          dueDate: input.dueDate,
          status: 'open',
        };
        return {
          ...prev,
          milestones: [...prev.milestones, created],
        };
      });
      pushToast({ title: 'Milestone created', description: created.title, tone: 'success' });
      return created;
    },
    [pushToast],
  );

  const updateMilestone = useCallback((milestoneId: string, patch: Partial<Milestone>) => {
    setState((prev) => {
      const existing = prev.milestones.find((m) => m.id === milestoneId);
      if (!existing) return prev;
      const nextStatus = patch.status ?? existing.status;
      return {
        ...prev,
        milestones: prev.milestones.map((m) => (m.id === milestoneId ? { ...m, ...patch } : m)),
        activities:
          nextStatus === 'completed' && existing.status !== 'completed'
            ? appendActivity(prev, {
                workspaceId: existing.workspaceId,
                category: 'milestone_completed',
                summary: `completed milestone ${existing.title}`,
                entityType: 'milestone',
                entityId: existing.id,
              })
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

  const updateMember = useCallback(
    (memberId: string, patch: Partial<Pick<TeamMember, 'capacityPoints' | 'presence'>>) => {
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
      }));
    },
    [],
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.workspaceId === prev.activeWorkspaceId ? { ...n, read: true } : n,
      ),
    }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<OrbitPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const setTheme = useCallback((theme: ThemePreference) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, theme },
    }));
  }, []);

  const setDensity = useCallback((density: DensityMode) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, density },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setState(INITIAL_SEED_STATE);
    pushToast({ title: 'Demo data restored', description: 'All workspaces reset to baseline.', tone: 'info' });
  }, [pushToast]);

  const value: OrbitContextValue = {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceMilestones,
    workspaceTasks,
    workspaceMembers,
    workspaceActivities,
    workspaceNotifications,
    unreadNotificationsCount,
    toasts,
    dismissToast,
    pushToast,
    switchWorkspace,
    createWorkspace,
    updateWorkspace,
    toggleIntegration,
    createTask,
    updateTask,
    deleteTask,
    bulkUpdateTasks,
    bulkDeleteTasks,
    addTaskComment,
    toggleChecklistItem,
    addChecklistItem,
    deleteChecklistItem,
    createProject,
    updateProject,
    deleteProject,
    createMilestone,
    updateMilestone,
    deleteMilestone,
    updateMember,
    markNotificationRead,
    markAllNotificationsRead,
    updatePreferences,
    setTheme,
    setDensity,
    resetDemoData,
  };

  return <OrbitContext.Provider value={value}>{children}</OrbitContext.Provider>;
}

export function useOrbit(): OrbitContextValue {
  const ctx = useContext(OrbitContext);
  if (!ctx) {
    throw new Error('useOrbit must be used inside OrbitProvider');
  }
  return ctx;
}

export type { MemberPresence };
