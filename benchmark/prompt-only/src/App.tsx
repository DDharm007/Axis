import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { ProjectModal } from './components/ProjectModal';
import { ProjectsView } from './components/ProjectsView';
import { TaskModal } from './components/TaskModal';
import { TasksView } from './components/TasksView';
import {
  PRIORITY_ORDER,
  type Project,
  type SortDirection,
  type Task,
  type TaskFilters,
  type TaskPriority,
  type TaskSortField,
  type TaskStatus,
  type ViewMode,
} from './types';
import { isTaskOverdue } from './utils/date';
import {
  createDefaultState,
  generateId,
  loadPersistedState,
  savePersistedState,
} from './utils/storage';

const INITIAL_FILTERS: TaskFilters = {
  search: '',
  status: 'all',
  priority: 'all',
  projectId: 'all',
  overdueOnly: false,
};

export function App() {
  const [{ projects, tasks, storageBanner }, setWorkspace] = useState(() => {
    const loaded = loadPersistedState();
    return {
      projects: loaded.state.projects,
      tasks: loaded.state.tasks,
      storageBanner: loaded.error,
    };
  });

  const [view, setView] = useState<ViewMode>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [filters, setFilters] = useState<TaskFilters>(INITIAL_FILTERS);
  const [sortField, setSortField] = useState<TaskSortField>('dueDate');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [pendingDeleteProject, setPendingDeleteProject] = useState<Project | null>(null);
  const [pendingDeleteTask, setPendingDeleteTask] = useState<Task | null>(null);
  const [pendingReset, setPendingReset] = useState(false);

  useEffect(() => {
    const err = savePersistedState({ version: 1, projects, tasks });
    if (err) {
      setWorkspace((prev) => ({ ...prev, storageBanner: err }));
    }
  }, [projects, tasks]);

  const filteredAndSortedTasks = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (filters.status !== 'all' && t.status !== filters.status) return false;
      if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
      if (filters.projectId !== 'all' && t.projectId !== filters.projectId) return false;
      if (filters.overdueOnly && !isTaskOverdue(t.dueDate, t.status)) return false;
      if (query) {
        const matchTitle = t.title.toLowerCase().includes(query);
        const matchDesc = t.description.toLowerCase().includes(query);
        if (!matchTitle && !matchDesc) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'dueDate') {
        const da = a.dueDate || '9999-12-31';
        const db = b.dueDate || '9999-12-31';
        cmp = da.localeCompare(db);
      } else if (sortField === 'priority') {
        cmp = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      } else {
        cmp = a.updatedAt.localeCompare(b.updatedAt);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [tasks, filters, sortField, sortDir]);

  const handleSaveProject = (data: {
    name: string;
    description: string;
    color: string;
    deadline: string;
  }) => {
    const now = new Date().toISOString();
    if (editingProject) {
      setWorkspace((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === editingProject.id ? { ...p, ...data, updatedAt: now } : p,
        ),
      }));
    } else {
      const next: Project = {
        id: generateId('proj'),
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      setWorkspace((prev) => ({ ...prev, projects: [next, ...prev.projects] }));
    }
    setProjectModalOpen(false);
    setEditingProject(null);
  };

  const handleSaveTask = (data: {
    title: string;
    description: string;
    projectId: string;
    priority: TaskPriority;
    status: TaskStatus;
    dueDate: string;
  }) => {
    const now = new Date().toISOString();
    if (editingTask) {
      setWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === editingTask.id
            ? {
                ...t,
                ...data,
                updatedAt: now,
                completedAt: data.status === 'completed' ? t.completedAt ?? now : undefined,
              }
            : t,
        ),
        projects: prev.projects.map((p) =>
          p.id === data.projectId ? { ...p, updatedAt: now } : p,
        ),
      }));
    } else {
      const next: Task = {
        id: generateId('task'),
        ...data,
        createdAt: now,
        updatedAt: now,
        completedAt: data.status === 'completed' ? now : undefined,
      };
      setWorkspace((prev) => ({
        ...prev,
        tasks: [next, ...prev.tasks],
        projects: prev.projects.map((p) =>
          p.id === data.projectId ? { ...p, updatedAt: now } : p,
        ),
      }));
    }
    setTaskModalOpen(false);
    setEditingTask(null);
  };

  const handleToggleComplete = (task: Task) => {
    const now = new Date().toISOString();
    const nextStatus: TaskStatus = task.status === 'completed' ? 'todo' : 'completed';
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: nextStatus,
              updatedAt: now,
              completedAt: nextStatus === 'completed' ? now : undefined,
            }
          : t,
      ),
    }));
  };

  const overdueCount = tasks.filter((t) => isTaskOverdue(t.dueDate, t.status)).length;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            TF
          </div>
          <div>
            <div className="brand-title">TaskFlow</div>
            <div className="brand-sub">Project Workspace</div>
          </div>
        </div>

        <nav className="nav-list">
          <button
            type="button"
            className={`nav-btn ${view === 'dashboard' ? 'active' : ''}`}
            aria-current={view === 'dashboard' ? 'page' : undefined}
            onClick={() => {
              setView('dashboard');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-btn-left">
              <LayoutDashboard size={17} /> Dashboard
            </span>
          </button>

          <button
            type="button"
            className={`nav-btn ${view === 'projects' ? 'active' : ''}`}
            aria-current={view === 'projects' ? 'page' : undefined}
            onClick={() => {
              setView('projects');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-btn-left">
              <FolderKanban size={17} /> Projects
            </span>
            <span className="nav-pill">{projects.length}</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${view === 'tasks' ? 'active' : ''}`}
            aria-current={view === 'tasks' ? 'page' : undefined}
            onClick={() => {
              setView('tasks');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-btn-left">
              <CheckSquare size={17} /> Tasks
            </span>
            <span className="nav-pill">{overdueCount > 0 ? `${overdueCount} late` : tasks.length}</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={() => setPendingReset(true)}
          >
            <RotateCcw size={14} /> Reset Sample Data
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle navigation menu"
              onClick={() => setSidebarOpen((o) => !o)}
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <h1 className="topbar-title">
              {view === 'dashboard' && 'Dashboard'}
              {view === 'projects' && 'Projects'}
              {view === 'tasks' && 'Tasks'}
            </h1>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setEditingProject(null);
                setProjectModalOpen(true);
              }}
            >
              <Plus size={16} /> New Project
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            >
              <Plus size={16} /> New Task
            </button>
          </div>
        </header>

        <main className="content">
          {storageBanner && (
            <div className="alert-banner" role="alert">
              <span>{storageBanner}</span>
              <button
                type="button"
                className="btn-icon"
                aria-label="Dismiss warning"
                onClick={() => setWorkspace((prev) => ({ ...prev, storageBanner: null }))}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {view === 'dashboard' && (
            <DashboardView
              projects={projects}
              tasks={tasks}
              onNavigateProjects={() => setView('projects')}
              onNavigateTasks={(overdueOnly) => {
                setFilters({ ...INITIAL_FILTERS, overdueOnly: Boolean(overdueOnly) });
                setView('tasks');
              }}
            />
          )}

          {view === 'projects' && (
            <ProjectsView
              projects={projects}
              tasks={tasks}
              onCreateProject={() => {
                setEditingProject(null);
                setProjectModalOpen(true);
              }}
              onEditProject={(project) => {
                setEditingProject(project);
                setProjectModalOpen(true);
              }}
              onDeleteProject={(project) => setPendingDeleteProject(project)}
              onFilterByProject={(projectId) => {
                setFilters({ ...INITIAL_FILTERS, projectId });
                setView('tasks');
              }}
            />
          )}

          {view === 'tasks' && (
            <TasksView
              tasks={filteredAndSortedTasks}
              allTaskCount={tasks.length}
              projects={projects}
              filters={filters}
              sortField={sortField}
              sortDir={sortDir}
              onFiltersChange={setFilters}
              onSortChange={(field, dir) => {
                setSortField(field);
                setSortDir(dir);
              }}
              onCreateTask={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              onDeleteTask={(task) => setPendingDeleteTask(task)}
              onToggleComplete={handleToggleComplete}
            />
          )}
        </main>
      </div>

      <ProjectModal
        open={projectModalOpen}
        initialProject={editingProject}
        onSave={handleSaveProject}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
      />

      <TaskModal
        open={taskModalOpen}
        initialTask={editingTask}
        projects={projects}
        defaultProjectId={filters.projectId !== 'all' ? filters.projectId : undefined}
        onSave={handleSaveTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteProject)}
        title="Delete Project"
        message={
          pendingDeleteProject
            ? `Delete "${pendingDeleteProject.name}" and its ${tasks.filter((t) => t.projectId === pendingDeleteProject.id).length} assigned task(s)? This cannot be undone.`
            : ''
        }
        onCancel={() => setPendingDeleteProject(null)}
        onConfirm={() => {
          if (pendingDeleteProject) {
            setWorkspace((prev) => ({
              ...prev,
              projects: prev.projects.filter((p) => p.id !== pendingDeleteProject.id),
              tasks: prev.tasks.filter((t) => t.projectId !== pendingDeleteProject.id),
            }));
          }
          setPendingDeleteProject(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteTask)}
        title="Delete Task"
        message={
          pendingDeleteTask ? `Delete task "${pendingDeleteTask.title}"? This cannot be undone.` : ''
        }
        onCancel={() => setPendingDeleteTask(null)}
        onConfirm={() => {
          if (pendingDeleteTask) {
            setWorkspace((prev) => ({
              ...prev,
              tasks: prev.tasks.filter((t) => t.id !== pendingDeleteTask.id),
            }));
          }
          setPendingDeleteTask(null);
        }}
      />

      <ConfirmDialog
        open={pendingReset}
        title="Reset Sample Data"
        message="Restore default TaskFlow sample projects and tasks? Any custom changes will be replaced."
        confirmLabel="Reset Data"
        danger={false}
        onCancel={() => setPendingReset(false)}
        onConfirm={() => {
          const fresh = createDefaultState();
          setWorkspace({ projects: fresh.projects, tasks: fresh.tasks, storageBanner: null });
          setFilters(INITIAL_FILTERS);
          setPendingReset(false);
        }}
      />
    </div>
  );
}

export default App;
