import { useEffect, useMemo, useReducer, useState } from 'react';
import {
  BarChart3,
  Bell,
  Columns3,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Layers,
  List,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  CommandPalette,
  ConfirmModal,
  NotificationDrawer,
  ProjectModal,
  TaskDetailDrawer,
  TaskModal,
  WorkspaceModal,
} from './components/ShellOverlays';
import {
  computeWorkspaceMetrics,
  filterAndSortTasks,
  isOverdue,
  loadOrbitState,
  orbitReducer,
  saveOrbitState,
  type OrbitAction,
} from './domain';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BoardAndTablePage } from './pages/BoardAndTablePage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SettingsPage } from './pages/SettingsPage';
import { TeamWorkloadPage } from './pages/TeamWorkloadPage';
import { WorkspacesPage } from './pages/WorkspacesPage';
import type { EngineeringTask, NavPage, OrbitState, Project, TaskFilters } from './types';

const DEFAULT_FILTERS: TaskFilters = {
  search: '',
  status: 'all',
  priority: 'all',
  projectId: 'all',
  assigneeId: 'all',
  overdueOnly: false,
  sort: 'due_asc',
};

function reducerWithPersist(
  prev: { state: OrbitState; warning: string | null },
  action: OrbitAction | { type: 'DISMISS_WARNING' } | { type: 'SET_WARNING'; msg: string },
): { state: OrbitState; warning: string | null } {
  if (action.type === 'DISMISS_WARNING') {
    return { ...prev, warning: null };
  }
  if (action.type === 'SET_WARNING') {
    return { ...prev, warning: action.msg };
  }
  const next = orbitReducer(prev.state, action);
  const saveErr = saveOrbitState(next);
  return { state: next, warning: saveErr };
}

export function App() {
  const [{ state, warning }, dispatch] = useReducer(reducerWithPersist, undefined, loadOrbitState);
  const [page, setPage] = useState<NavPage>('command-center');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [wsModalOpen, setWsModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<EngineeringTask | null>(null);
  const [taskDefaultProject, setTaskDefaultProject] = useState<string | undefined>(undefined);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);

  const [deleteProjectTarget, setDeleteProjectTarget] = useState<Project | null>(null);
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<EngineeringTask | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.setAttribute('data-density', state.settings.density);
  }, [state.settings.theme, state.settings.density]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setNotifOpen(false);
        setWsModalOpen(false);
        setProjectModalOpen(false);
        setTaskModalOpen(false);
        setOpenTaskId(null);
        setDeleteProjectTarget(null);
        setDeleteTaskTarget(null);
        setResetConfirmOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeWorkspace =
    state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0]!;
  const wsProjects = useMemo(
    () => state.projects.filter((p) => p.workspaceId === activeWorkspace.id),
    [state.projects, activeWorkspace.id],
  );
  const wsTasks = useMemo(
    () => state.tasks.filter((t) => t.workspaceId === activeWorkspace.id),
    [state.tasks, activeWorkspace.id],
  );
  const wsMilestones = useMemo(
    () => state.milestones.filter((m) => m.workspaceId === activeWorkspace.id),
    [state.milestones, activeWorkspace.id],
  );
  const wsMembers = useMemo(
    () => state.members.filter((m) => m.workspaceId === activeWorkspace.id),
    [state.members, activeWorkspace.id],
  );
  const effectiveMembers = wsMembers.length > 0 ? wsMembers : state.members;
  const wsActivities = useMemo(
    () => state.activities.filter((a) => a.workspaceId === activeWorkspace.id),
    [state.activities, activeWorkspace.id],
  );
  const wsNotifications = useMemo(
    () => state.notifications.filter((n) => n.workspaceId === activeWorkspace.id),
    [state.notifications, activeWorkspace.id],
  );

  const visibleTasks = useMemo(() => filterAndSortTasks(wsTasks, filters), [wsTasks, filters]);
  const summary = useMemo(
    () => computeWorkspaceMetrics(wsProjects, wsTasks, wsNotifications),
    [wsProjects, wsTasks, wsNotifications],
  );
  const overdueCount = wsTasks.filter(isOverdue).length;
  const openTask = openTaskId ? state.tasks.find((t) => t.id === openTaskId) ?? null : null;

  const navigate = (nextPage: NavPage) => {
    setPage(nextPage);
    if (nextPage !== 'project-detail') setSelectedProjectId(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="orb-shell">
      <aside className={`orb-sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="orb-brand">
          <div className="orb-logo" aria-hidden="true">O</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.02em' }}>ORBIT</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-soft)' }}>Engineering Operations</div>
          </div>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-soft)', textTransform: 'uppercase' }}>
            Active Workspace
          </span>
          <select
            className="orb-ws-select-btn"
            aria-label="Workspace switcher"
            value={activeWorkspace.id}
            onChange={(e) => {
              dispatch({ type: 'SWITCH_WORKSPACE', workspaceId: e.target.value });
              setSelectedProjectId(null);
            }}
          >
            {state.workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                [{w.slug}] {w.name}
              </option>
            ))}
          </select>
        </label>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div className="orb-nav-group-label">Core</div>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'command-center' ? 'active' : ''}`}
            onClick={() => navigate('command-center')}
          >
            <span className="orb-nav-left"><LayoutDashboard size={16} /> Command Center</span>
          </button>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'projects' || page === 'project-detail' ? 'active' : ''}`}
            onClick={() => navigate('projects')}
          >
            <span className="orb-nav-left"><FolderKanban size={16} /> Projects</span>
            <span className="orb-pill">{wsProjects.length}</span>
          </button>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'workspaces' ? 'active' : ''}`}
            onClick={() => navigate('workspaces')}
          >
            <span className="orb-nav-left"><Layers size={16} /> Workspaces</span>
            <span className="orb-pill">{state.workspaces.length}</span>
          </button>

          <div className="orb-nav-group-label">Execution Views</div>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'board' ? 'active' : ''}`}
            onClick={() => navigate('board')}
          >
            <span className="orb-nav-left"><Columns3 size={16} /> Kanban Board</span>
            {overdueCount > 0 && <span className="orb-pill" style={{ color: 'var(--err)' }}>{overdueCount} late</span>}
          </button>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'tasks' ? 'active' : ''}`}
            onClick={() => navigate('tasks')}
          >
            <span className="orb-nav-left"><List size={16} /> Task Table</span>
            <span className="orb-pill">{wsTasks.length}</span>
          </button>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'roadmap' ? 'active' : ''}`}
            onClick={() => navigate('roadmap')}
          >
            <span className="orb-nav-left"><GitBranch size={16} /> Roadmap</span>
          </button>

          <div className="orb-nav-group-label">Operations</div>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'team' ? 'active' : ''}`}
            onClick={() => navigate('team')}
          >
            <span className="orb-nav-left"><Users size={16} /> Team Workload</span>
          </button>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'analytics' ? 'active' : ''}`}
            onClick={() => navigate('analytics')}
          >
            <span className="orb-nav-left"><BarChart3 size={16} /> Analytics</span>
          </button>
          <button
            type="button"
            className={`orb-nav-btn ${page === 'settings' ? 'active' : ''}`}
            onClick={() => navigate('settings')}
          >
            <span className="orb-nav-left"><Settings size={16} /> Settings</span>
          </button>
        </nav>

        <div style={{ marginTop: 'auto', fontSize: '0.74rem', color: 'var(--text-soft)', padding: '8px 6px', borderTop: '1px solid var(--border)' }}>
          <div>{state.settings.profileName}</div>
          <div>Shortcuts: <code>⌘K</code> / <code>/</code> search · <code>Esc</code> close</div>
        </div>
      </aside>

      <div className="orb-main">
        <header className="orb-topbar">
          <div className="orb-topbar-left">
            <button
              type="button"
              className="orb-menu-btn"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <button
              type="button"
              className="orb-cmd-trigger"
              aria-label="Open global search and command palette"
              onClick={() => setPaletteOpen(true)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Search size={14} /> Search or jump...
              </span>
              <code className="mono" style={{ fontSize: '0.72rem' }}>Ctrl+K</code>
            </button>
          </div>

          <div className="orb-topbar-actions">
            <button
              type="button"
              className="btn-icon"
              aria-label="Toggle color theme"
              onClick={() =>
                dispatch({
                  type: 'UPDATE_SETTINGS',
                  patch: { theme: state.settings.theme === 'light' ? 'dark' : 'light' },
                })
              }
            >
              {state.settings.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              aria-label="Open notifications"
              onClick={() => setNotifOpen(true)}
            >
              <Bell size={15} />
              <span>Inbox</span>
              {summary.unreadNotifications > 0 && (
                <span className="badge badge-accent mono">{summary.unreadNotifications}</span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setEditingProject(null);
                setProjectModalOpen(true);
              }}
            >
              <Plus size={15} /> New Project
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingTask(null);
                setTaskDefaultProject(selectedProjectId ?? undefined);
                setTaskModalOpen(true);
              }}
            >
              <Plus size={15} /> New Task
            </button>
          </div>
        </header>

        <main className="orb-content">
          {warning && (
            <div role="alert" className="orb-alert">
              <span>{warning}</span>
              <button
                type="button"
                className="btn-icon"
                aria-label="Dismiss warning"
                onClick={() => dispatch({ type: 'DISMISS_WARNING' })}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {page === 'command-center' && (
            <CommandCenterPage
              workspaceName={activeWorkspace.name}
              projects={wsProjects}
              tasks={wsTasks}
              milestones={wsMilestones}
              members={effectiveMembers}
              activities={wsActivities}
              onNavigate={navigate}
              onInspectOverdue={() => {
                setFilters({ ...DEFAULT_FILTERS, overdueOnly: true });
                navigate('tasks');
              }}
              onSelectProject={(pid) => {
                setSelectedProjectId(pid);
                navigate('project-detail');
              }}
            />
          )}

          {page === 'workspaces' && (
            <WorkspacesPage
              workspaces={state.workspaces}
              activeWorkspaceId={activeWorkspace.id}
              projects={state.projects}
              tasks={state.tasks}
              members={state.members}
              onSwitchWorkspace={(id) => {
                dispatch({ type: 'SWITCH_WORKSPACE', workspaceId: id });
                navigate('command-center');
              }}
              onOpenNewWorkspace={() => setWsModalOpen(true)}
            />
          )}

          {(page === 'projects' || page === 'project-detail') && (
            <ProjectsPage
              projects={wsProjects}
              tasks={wsTasks}
              milestones={wsMilestones}
              members={effectiveMembers}
              activities={wsActivities}
              selectedProjectId={selectedProjectId}
              onSelectProject={(pid) => {
                setSelectedProjectId(pid);
                setPage(pid ? 'project-detail' : 'projects');
              }}
              onCreateProject={() => {
                setEditingProject(null);
                setProjectModalOpen(true);
              }}
              onEditProject={(p) => {
                setEditingProject(p);
                setProjectModalOpen(true);
              }}
              onDeleteProject={(p) => setDeleteProjectTarget(p)}
              onCreateMilestone={(payload) => dispatch({ type: 'CREATE_MILESTONE', payload: { ...payload, completed: false } })}
              onToggleMilestone={(milestoneId) => dispatch({ type: 'TOGGLE_MILESTONE', milestoneId })}
              onDeleteMilestone={(milestoneId) => dispatch({ type: 'DELETE_MILESTONE', milestoneId })}
              onOpenTask={(t) => setOpenTaskId(t.id)}
              onCreateTaskForProject={(pid) => {
                setEditingTask(null);
                setTaskDefaultProject(pid);
                setTaskModalOpen(true);
              }}
            />
          )}

          {(page === 'board' || page === 'tasks') && (
            <BoardAndTablePage
              mode={page}
              onSwitchMode={(m) => navigate(m)}
              tasks={visibleTasks}
              totalWorkspaceTasks={wsTasks.length}
              projects={wsProjects}
              members={effectiveMembers}
              filters={filters}
              onFiltersChange={setFilters}
              onCreateTask={() => {
                setEditingTask(null);
                setTaskDefaultProject(undefined);
                setTaskModalOpen(true);
              }}
              onOpenTask={(t) => setOpenTaskId(t.id)}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onDeleteTask={(t) => setDeleteTaskTarget(t)}
              onUpdateTask={(taskId, patch) => dispatch({ type: 'UPDATE_TASK', taskId, patch })}
            />
          )}

          {page === 'roadmap' && (
            <RoadmapPage
              projects={wsProjects}
              milestones={wsMilestones}
              tasks={wsTasks}
              onSelectProject={(pid) => {
                setSelectedProjectId(pid);
                setPage('project-detail');
              }}
              onToggleMilestone={(milestoneId) => dispatch({ type: 'TOGGLE_MILESTONE', milestoneId })}
            />
          )}

          {page === 'team' && (
            <TeamWorkloadPage
              members={effectiveMembers}
              tasks={wsTasks}
              onOpenTask={(t) => setOpenTaskId(t.id)}
              onReassignTask={(taskId, assigneeId) => dispatch({ type: 'UPDATE_TASK', taskId, patch: { assigneeId } })}
            />
          )}

          {page === 'analytics' && (
            <AnalyticsPage projects={wsProjects} tasks={wsTasks} members={effectiveMembers} />
          )}

          {page === 'settings' && (
            <SettingsPage
              state={state}
              workspace={activeWorkspace}
              onUpdateSettings={(patch) => dispatch({ type: 'UPDATE_SETTINGS', patch })}
              onUpdateWorkspace={(patch) =>
                dispatch({ type: 'UPDATE_WORKSPACE', workspaceId: activeWorkspace.id, patch })
              }
              onImportState={(next) => dispatch({ type: 'REPLACE_STATE', state: next })}
              onRequestReset={() => setResetConfirmOpen(true)}
              onWarn={(msg) => dispatch({ type: 'SET_WARNING', msg })}
            />
          )}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        projects={wsProjects}
        tasks={wsTasks}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onQuickCreateTask={() => {
          setEditingTask(null);
          setTaskModalOpen(true);
        }}
        onOpenTask={(t) => setOpenTaskId(t.id)}
      />

      <NotificationDrawer
        open={notifOpen}
        notifications={wsNotifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={(notificationId, read) => dispatch({ type: 'MARK_NOTIFICATION_READ', notificationId, read })}
        onMarkAllRead={() => dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' })}
        onNavigate={navigate}
      />

      <TaskDetailDrawer
        task={openTask}
        projects={wsProjects}
        members={effectiveMembers}
        onClose={() => setOpenTaskId(null)}
        onUpdate={(patch) => {
          if (openTask) dispatch({ type: 'UPDATE_TASK', taskId: openTask.id, patch });
        }}
        onAddComment={(body) => {
          if (openTask) {
            dispatch({
              type: 'ADD_TASK_COMMENT',
              taskId: openTask.id,
              authorId: effectiveMembers[0]?.id ?? 'm-1',
              body,
            });
          }
        }}
        onDelete={() => {
          if (openTask) setDeleteTaskTarget(openTask);
        }}
      />

      <WorkspaceModal
        open={wsModalOpen}
        onClose={() => setWsModalOpen(false)}
        onSave={(payload) => {
          dispatch({ type: 'CREATE_WORKSPACE', payload });
          setWsModalOpen(false);
          navigate('command-center');
        }}
      />

      <ProjectModal
        key={editingProject?.id ?? (projectModalOpen ? 'new-proj' : 'closed-proj')}
        open={projectModalOpen}
        editing={editingProject}
        members={effectiveMembers}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
        onSave={(payload) => {
          if (editingProject) {
            dispatch({ type: 'UPDATE_PROJECT', projectId: editingProject.id, patch: payload });
          } else {
            dispatch({ type: 'CREATE_PROJECT', payload });
          }
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
      />

      <TaskModal
        key={editingTask?.id ?? (taskModalOpen ? `new-task-${taskDefaultProject ?? ''}` : 'closed-task')}
        open={taskModalOpen}
        editing={editingTask}
        defaultProjectId={taskDefaultProject}
        projects={wsProjects}
        members={effectiveMembers}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={(payload) => {
          if (editingTask) {
            dispatch({ type: 'UPDATE_TASK', taskId: editingTask.id, patch: payload });
          } else {
            dispatch({ type: 'CREATE_TASK', payload });
          }
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deleteProjectTarget)}
        title="Delete Project"
        message={
          deleteProjectTarget
            ? `Delete "${deleteProjectTarget.name}" and its ${state.tasks.filter((t) => t.projectId === deleteProjectTarget.id).length} assigned task(s)?`
            : ''
        }
        onCancel={() => setDeleteProjectTarget(null)}
        onConfirm={() => {
          if (deleteProjectTarget) {
            dispatch({ type: 'DELETE_PROJECT', projectId: deleteProjectTarget.id });
            if (selectedProjectId === deleteProjectTarget.id) {
              setSelectedProjectId(null);
              setPage('projects');
            }
          }
          setDeleteProjectTarget(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTaskTarget)}
        title="Delete Engineering Task"
        message={deleteTaskTarget ? `Delete "${deleteTaskTarget.key}: ${deleteTaskTarget.title}"?` : ''}
        onCancel={() => setDeleteTaskTarget(null)}
        onConfirm={() => {
          if (deleteTaskTarget) {
            dispatch({ type: 'DELETE_TASK', taskId: deleteTaskTarget.id });
            if (openTaskId === deleteTaskTarget.id) setOpenTaskId(null);
          }
          setDeleteTaskTarget(null);
        }}
      />

      <ConfirmModal
        open={resetConfirmOpen}
        title="Reset Sample Workspace Data"
        message="Restore the default ORBIT seed workspaces, projects, milestones, and tasks?"
        confirmLabel="Reset Workspace"
        danger={false}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          dispatch({ type: 'RESET_SEED' });
          setFilters(DEFAULT_FILTERS);
          setSelectedProjectId(null);
          setResetConfirmOpen(false);
        }}
      />
    </div>
  );
}

export default App;
