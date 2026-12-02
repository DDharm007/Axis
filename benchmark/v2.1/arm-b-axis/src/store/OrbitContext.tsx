import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildSeedOrbitState } from '../data/seed';
import type {
  ActivityEvent,
  EngineeringTask,
  Milestone,
  NavRoute,
  NotificationItem,
  OrbitSettings,
  OrbitState,
  Project,
  TaskFilterState,
  TaskPriority,
  TaskStatus,
  TeamMember,
  Workspace,
} from '../types/orbit';

export const STORAGE_KEY = 'orbit_axis_v21_state';

export const DEFAULT_TASK_FILTERS: TaskFilterState = {
  search: '',
  status: 'all',
  priority: 'all',
  projectId: 'all',
  assigneeId: 'all',
  overdueOnly: false,
  sort: 'due_asc',
};

export function validateStoredState(raw: unknown): OrbitState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<OrbitState>;
  if (
    !Array.isArray(obj.workspaces) ||
    obj.workspaces.length === 0 ||
    !Array.isArray(obj.projects) ||
    !Array.isArray(obj.tasks) ||
    !Array.isArray(obj.members) ||
    !obj.settings
  ) {
    return null;
  }
  const activeId =
    typeof obj.activeWorkspaceId === 'string' &&
    obj.workspaces.some((w) => w.id === obj.activeWorkspaceId)
      ? obj.activeWorkspaceId
      : obj.workspaces[0].id;

  return {
    schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 2,
    activeWorkspaceId: activeId,
    workspaces: obj.workspaces,
    projects: obj.projects,
    milestones: Array.isArray(obj.milestones) ? obj.milestones : [],
    tasks: obj.tasks,
    members: obj.members,
    activities: Array.isArray(obj.activities) ? obj.activities : [],
    notifications: Array.isArray(obj.notifications) ? obj.notifications : [],
    settings: obj.settings,
  };
}

function loadInitialState(): { state: OrbitState; corruptedNotice: string | null } {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return { state: buildSeedOrbitState(), corruptedNotice: null };
    }
    const parsed = JSON.parse(saved);
    const validated = validateStoredState(parsed);
    if (!validated) {
      return {
        state: buildSeedOrbitState(),
        corruptedNotice:
          'Stored ORBIT workspace snapshot failed schema validation and was safely restored to defaults.',
      };
    }
    return { state: validated, corruptedNotice: null };
  } catch {
    return {
      state: buildSeedOrbitState(),
      corruptedNotice:
        'Corrupted localStorage JSON detected; restored clean ORBIT engineering workspace defaults.',
    };
  }
}

export interface OrbitContextValue {
  state: OrbitState;
  activeWorkspace: Workspace;
  workspaceProjects: Project[];
  workspaceMilestones: Milestone[];
  workspaceTasks: EngineeringTask[];
  workspaceMembers: TeamMember[];
  workspaceActivities: ActivityEvent[];
  workspaceNotifications: NotificationItem[];
  route: NavRoute;
  selectedProjectId: string | null;
  selectedTaskId: string | null;
  taskFilters: TaskFilterState;
  commandPaletteOpen: boolean;
  newTaskModalOpen: boolean;
  newTaskDefaultStatus: TaskStatus;
  newProjectModalOpen: boolean;
  corruptedRecoveryNotice: string | null;
  dismissRecoveryNotice: () => void;
  navigate: (route: NavRoute, projectId?: string | null) => void;
  setActiveWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string, description: string, cycleName: string) => { ok: boolean; error?: string };
  updateWorkspace: (workspaceId: string, patch: Partial<Workspace>) => void;
  openTaskDrawer: (taskId: string | null) => void;
  openNewTaskModal: (defaultStatus?: TaskStatus) => void;
  closeNewTaskModal: () => void;
  setNewProjectModalOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setTaskFilters: React.Dispatch<React.SetStateAction<TaskFilterState>>;
  createTask: (input: {
    title: string;
    description: string;
    projectId: string;
    priority: TaskPriority;
    status: TaskStatus;
    assigneeId: string;
    storyPoints: number;
    estimateHours: number;
    dueDate: string;
    labels: string[];
  }) => { ok: boolean; error?: string };
  updateTask: (taskId: string, patch: Partial<EngineeringTask>, activityMsg?: string) => void;
  deleteTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addTaskComment: (taskId: string, body: string) => void;
  createProject: (input: {
    name: string;
    code: string;
    summary: string;
    leadId: string;
    targetDate: string;
    health: Project['health'];
    status: Project['status'];
  }) => { ok: boolean; error?: string };
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  createMilestone: (input: { projectId: string; title: string; dueDate: string }) => { ok: boolean; error?: string };
  toggleMilestone: (milestoneId: string) => void;
  deleteMilestone: (milestoneId: string) => void;
  updateMember: (memberId: string, patch: Partial<TeamMember>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<OrbitSettings>) => void;
  resetDemoData: () => void;
  exportStateJson: () => string;
  importStateJson: (jsonText: string) => { ok: boolean; error?: string };
}

const OrbitContext = createContext<OrbitContextValue | null>(null);

export const OrbitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);
  const [state, setState] = useState<OrbitState>(initial.state);
  const [corruptedRecoveryNotice, setCorruptedRecoveryNotice] = useState<string | null>(
    initial.corruptedNotice,
  );
  const [route, setRoute] = useState<NavRoute>(initial.state.settings.defaultRoute || '/');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskFilters, setTaskFilters] = useState<TaskFilterState>(DEFAULT_TASK_FILTERS);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [newTaskDefaultStatus, setNewTaskDefaultStatus] = useState<TaskStatus>('todo');
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);

  // Persist cleanly on state change
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota failure
    }
  }, [state]);

  // Apply theme & density attributes onto <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.setAttribute('data-density', state.settings.density);
  }, [state.settings.theme, state.settings.density]);

  // Keyboard shortcuts: Ctrl/Cmd+K for Command Palette, Escape to close active modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setNewTaskModalOpen(false);
        setNewProjectModalOpen(false);
        setSelectedTaskId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeWorkspace = useMemo(
    () => state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0],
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
    () => state.members.filter((m) => m.workspaceId === activeWorkspace.id),
    [state.members, activeWorkspace.id],
  );
  const workspaceActivities = useMemo(
    () =>
      state.activities
        .filter((a) => a.workspaceId === activeWorkspace.id)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [state.activities, activeWorkspace.id],
  );
  const workspaceNotifications = useMemo(
    () => state.notifications.filter((n) => n.workspaceId === activeWorkspace.id),
    [state.notifications, activeWorkspace.id],
  );

  const navigate = (nextRoute: NavRoute, projectId: string | null = null) => {
    setRoute(nextRoute);
    if (nextRoute === '/projects/:id') {
      const fallbackId = projectId ?? workspaceProjects[0]?.id ?? null;
      setSelectedProjectId(fallbackId);
    } else if (projectId !== null) {
      setSelectedProjectId(projectId);
    }
    window.location.hash = `#${nextRoute}`;
  };

  const logEvent = (
    draft: OrbitState,
    entityType: ActivityEvent['entityType'],
    entityId: string,
    summary: string,
  ): ActivityEvent => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId: draft.activeWorkspaceId,
    actorId: draft.members.find((m) => m.workspaceId === draft.activeWorkspaceId)?.id ?? 'mem-elena',
    entityType,
    entityId,
    summary,
    timestamp: new Date().toISOString(),
  });

  const setActiveWorkspace = (workspaceId: string) => {
    setState((prev) => ({ ...prev, activeWorkspaceId: workspaceId }));
    setSelectedProjectId(null);
    setSelectedTaskId(null);
    setTaskFilters(DEFAULT_TASK_FILTERS);
  };

  const createWorkspace = (name: string, description: string, cycleName: string) => {
    if (!name.trim()) return { ok: false, error: 'Workspace name is required.' };
    const id = `ws-${Date.now().toString(36)}`;
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const ws: Workspace = {
      id,
      name: name.trim(),
      slug,
      description: description.trim() || 'Dedicated engineering operations workspace.',
      accentColor: '#6366f1',
      cycleName: cycleName.trim() || 'Cycle 01 · Foundation',
      cycleStart: '2026-12-01',
      cycleEnd: '2026-12-15',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      activeWorkspaceId: id,
      workspaces: [...prev.workspaces, ws],
      members: [
        ...prev.members,
        {
          id: `mem-${Date.now().toString(36)}`,
          workspaceId: id,
          name: prev.settings.profileName || 'Elena Rostova',
          role: prev.settings.profileRole || 'Workspace Lead',
          capacityHours: 36,
          wipLimit: 4,
          avatarColor: '#6366f1',
        },
      ],
    }));
    return { ok: true };
  };

  const updateWorkspace = (workspaceId: string, patch: Partial<Workspace>) => {
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) => (w.id === workspaceId ? { ...w, ...patch } : w)),
    }));
  };

  const createTask: OrbitContextValue['createTask'] = (input) => {
    if (!input.title.trim()) return { ok: false, error: 'Task title cannot be empty.' };
    if (!input.projectId) return { ok: false, error: 'Select a target project.' };
    setState((prev) => {
      const proj = prev.projects.find((p) => p.id === input.projectId);
      const nextNum = prev.tasks.length + 101;
      const newTask: EngineeringTask = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        key: `${proj?.code ?? 'ORB'}-${nextNum}`,
        workspaceId: prev.activeWorkspaceId,
        projectId: input.projectId,
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        priority: input.priority,
        assigneeId: input.assigneeId,
        labels: input.labels,
        storyPoints: input.storyPoints,
        estimateHours: input.estimateHours,
        dueDate: input.dueDate || '2026-12-10',
        subtasks: [],
        comments: [],
        updatedAt: new Date().toISOString(),
      };
      const ev = logEvent(prev, 'task', newTask.id, `Created ${newTask.key}: ${newTask.title}`);
      return {
        ...prev,
        tasks: [newTask, ...prev.tasks],
        activities: [ev, ...prev.activities],
      };
    });
    return { ok: true };
  };

  const updateTask: OrbitContextValue['updateTask'] = (taskId, patch, activityMsg) => {
    setState((prev) => {
      const existing = prev.tasks.find((t) => t.id === taskId);
      if (!existing) return prev;
      const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
      const msg = activityMsg ?? `Updated ${existing.key} (${Object.keys(patch).join(', ')})`;
      const ev = logEvent(prev, 'task', taskId, msg);
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? updated : t)),
        activities: [ev, ...prev.activities],
      };
    });
  };

  const deleteTask = (taskId: string) => {
    setState((prev) => {
      const existing = prev.tasks.find((t) => t.id === taskId);
      if (!existing) return prev;
      const ev = logEvent(prev, 'task', taskId, `Deleted ${existing.key}: ${existing.title}`);
      return {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
        activities: [ev, ...prev.activities],
      };
    });
    if (selectedTaskId === taskId) setSelectedTaskId(null);
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updatedAt: new Date().toISOString(),
              subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
            }
          : t,
      ),
    }));
  };

  const addTaskComment = (taskId: string, body: string) => {
    const clean = body.trim();
    if (!clean) return;
    setState((prev) => {
      const actorId =
        prev.members.find((m) => m.workspaceId === prev.activeWorkspaceId)?.id ?? 'mem-elena';
      const ev = logEvent(prev, 'task', taskId, `Commented on task: "${clean.slice(0, 64)}"`);
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                updatedAt: new Date().toISOString(),
                comments: [
                  ...t.comments,
                  {
                    id: `cm-${Date.now()}`,
                    authorId: actorId,
                    body: clean,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : t,
        ),
        activities: [ev, ...prev.activities],
      };
    });
  };

  const createProject: OrbitContextValue['createProject'] = (input) => {
    if (!input.name.trim()) return { ok: false, error: 'Project name is required.' };
    const code = (input.code.trim() || input.name.trim().slice(0, 4)).toUpperCase();
    const id = `proj-${Date.now().toString(36)}`;
    const project: Project = {
      id,
      workspaceId: state.activeWorkspaceId,
      code,
      name: input.name.trim(),
      summary: input.summary.trim() || 'Engineering initiative tracked in ORBIT.',
      status: input.status,
      health: input.health,
      leadId: input.leadId || workspaceMembers[0]?.id || '',
      color: '#6366f1',
      startDate: '2026-12-02',
      targetDate: input.targetDate || '2026-12-20',
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => {
      const ev = logEvent(prev, 'project', id, `Launched project ${project.name} (${project.code})`);
      return {
        ...prev,
        projects: [project, ...prev.projects],
        activities: [ev, ...prev.activities],
      };
    });
    return { ok: true };
  };

  const updateProject = (projectId: string, patch: Partial<Project>) => {
    setState((prev) => {
      const existing = prev.projects.find((p) => p.id === projectId);
      if (!existing) return prev;
      const ev = logEvent(prev, 'project', projectId, `Updated project ${existing.name}`);
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p,
        ),
        activities: [ev, ...prev.activities],
      };
    });
  };

  // Referential cleanup: removing project cleans up dependent milestones & tasks atomically
  const deleteProject = (projectId: string) => {
    setState((prev) => {
      const existing = prev.projects.find((p) => p.id === projectId);
      if (!existing) return prev;
      const ev = logEvent(
        prev,
        'project',
        projectId,
        `Deleted project ${existing.name} and linked milestones/tasks`,
      );
      return {
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
        milestones: prev.milestones.filter((m) => m.projectId !== projectId),
        tasks: prev.tasks.filter((t) => t.projectId !== projectId),
        activities: [ev, ...prev.activities],
      };
    });
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
      if (route === '/projects/:id') navigate('/projects');
    }
  };

  const createMilestone: OrbitContextValue['createMilestone'] = (input) => {
    if (!input.title.trim()) return { ok: false, error: 'Milestone title is required.' };
    const id = `ms-${Date.now().toString(36)}`;
    setState((prev) => {
      const ms: Milestone = {
        id,
        workspaceId: prev.activeWorkspaceId,
        projectId: input.projectId,
        title: input.title.trim(),
        dueDate: input.dueDate || '2026-12-15',
        completed: false,
        progressPct: 0,
      };
      const ev = logEvent(prev, 'milestone', id, `Added milestone '${ms.title}'`);
      return {
        ...prev,
        milestones: [...prev.milestones, ms],
        activities: [ev, ...prev.activities],
      };
    });
    return { ok: true };
  };

  const toggleMilestone = (milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) =>
        m.id === milestoneId
          ? { ...m, completed: !m.completed, progressPct: !m.completed ? 100 : 50 }
          : m,
      ),
    }));
  };

  const deleteMilestone = (milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== milestoneId),
    }));
  };

  const updateMember = (memberId: string, patch: Partial<TeamMember>) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.workspaceId === prev.activeWorkspaceId ? { ...n, read: true } : n,
      ),
    }));
  };

  const updateSettings = (patch: Partial<OrbitSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const resetDemoData = () => {
    const fresh = buildSeedOrbitState();
    setState(fresh);
    setSelectedProjectId(null);
    setSelectedTaskId(null);
    setTaskFilters(DEFAULT_TASK_FILTERS);
    setCorruptedRecoveryNotice(null);
  };

  const exportStateJson = () => JSON.stringify(state, null, 2);

  const importStateJson = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      const valid = validateStoredState(parsed);
      if (!valid) return { ok: false, error: 'Snapshot failed ORBIT schema validation.' };
      setState(valid);
      setCorruptedRecoveryNotice(null);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid JSON syntax in backup payload.' };
    }
  };

  return (
    <OrbitContext.Provider
      value={{
        state,
        activeWorkspace,
        workspaceProjects,
        workspaceMilestones,
        workspaceTasks,
        workspaceMembers,
        workspaceActivities,
        workspaceNotifications,
        route,
        selectedProjectId,
        selectedTaskId,
        taskFilters,
        commandPaletteOpen,
        newTaskModalOpen,
        newTaskDefaultStatus,
        newProjectModalOpen,
        corruptedRecoveryNotice,
        dismissRecoveryNotice: () => setCorruptedRecoveryNotice(null),
        navigate,
        setActiveWorkspace,
        createWorkspace,
        updateWorkspace,
        openTaskDrawer: (taskId) => setSelectedTaskId(taskId),
        openNewTaskModal: (defaultStatus = 'todo') => {
          setNewTaskDefaultStatus(defaultStatus);
          setNewTaskModalOpen(true);
        },
        closeNewTaskModal: () => setNewTaskModalOpen(false),
        setNewProjectModalOpen,
        setCommandPaletteOpen,
        setTaskFilters,
        createTask,
        updateTask,
        deleteTask,
        toggleSubtask,
        addTaskComment,
        createProject,
        updateProject,
        deleteProject,
        createMilestone,
        toggleMilestone,
        deleteMilestone,
        updateMember,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        resetDemoData,
        exportStateJson,
        importStateJson,
      }}
    >
      {children}
    </OrbitContext.Provider>
  );
};

export function useOrbit(): OrbitContextValue {
  const ctx = useContext(OrbitContext);
  if (!ctx) throw new Error('useOrbit must be used inside OrbitProvider');
  return ctx;
}
