import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CheckSquare,
  Download,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Plus,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { Dashboard } from './components/Dashboard';
import { ProjectFormModal } from './components/ProjectFormModal';
import { ProjectsPage } from './components/ProjectsPage';
import { TaskFormModal } from './components/TaskFormModal';
import { TasksPage } from './components/TasksPage';
import {
  createSampleWorkspace,
  isOverdueTask,
  makeId,
  readWorkspace,
  writeWorkspace,
  type WorkspacePayload,
} from './storage';
import {
  exportWorkspaceJSON,
  filterAndSortTasks,
  parseWorkspacePayload,
} from './workspace';
import type {
  ActiveTab,
  Project,
  TaskFilterState,
  TaskItem,
  TaskStatus,
} from './types';

const DEFAULT_FILTERS: TaskFilterState = {
  search: '',
  status: 'all',
  priority: 'all',
  projectId: 'all',
  overdueOnly: false,
  sort: 'due_asc',
};

export function App() {
  const [workspace, setWorkspace] = useState<{ data: WorkspacePayload; warning: string | null }>(() =>
    readWorkspace(),
  );
  const [tab, setTab] = useState<ActiveTab>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [filters, setFilters] = useState<TaskFilterState>(DEFAULT_FILTERS);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const [deleteProjectTarget, setDeleteProjectTarget] = useState<Project | null>(null);
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<TaskItem | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === 'Escape') {
        setProjectModalOpen(false);
        setEditingProject(null);
        setTaskModalOpen(false);
        setEditingTask(null);
        setDeleteProjectTarget(null);
        setDeleteTaskTarget(null);
        setResetOpen(false);
        return;
      }

      if (inInput || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        setTab('tasks');
        window.setTimeout(() => {
          const searchEl = document.querySelector<HTMLInputElement>(
            'input[aria-label="Search tasks"]',
          );
          searchEl?.focus();
        }, 0);
      } else if (e.key === 'n') {
        e.preventDefault();
        setEditingTask(null);
        setTaskModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleExportWorkspace = () => {
    const json = exportWorkspaceJSON(workspace.data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportWorkspace = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseWorkspacePayload(text);
    if (!parsed.ok) {
      setWorkspace((prev) => ({
        ...prev,
        warning: `Import failed: ${parsed.error}`,
      }));
      return;
    }
    const err = writeWorkspace(parsed.data);
    setWorkspace({
      data: parsed.data,
      warning:
        err ??
        (parsed.droppedInvalid > 0
          ? `Imported backup (${parsed.droppedInvalid} invalid record(s) skipped).`
          : null),
    });
    setFilters(DEFAULT_FILTERS);
  };

  const updateData = (updater: (prev: WorkspacePayload) => WorkspacePayload) => {
    setWorkspace((prev) => {
      const next = updater(prev.data);
      const err = writeWorkspace(next);
      return { data: next, warning: err };
    });
  };

  const { projects, tasks } = workspace.data;

  const visibleTasks = useMemo(() => filterAndSortTasks(tasks, filters), [tasks, filters]);

  const overdueCount = tasks.filter(isOverdueTask).length;

  return (
    <div className="tf-layout">
      <aside className={`tf-sidebar ${menuOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="tf-logo">
          <div className="tf-logo-mark" aria-hidden="true">
            TF
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>TaskFlow</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--soft)' }}>Project Workspace</div>
          </div>
        </div>

        <nav className="tf-nav">
          <button
            type="button"
            className={`tf-nav-item ${tab === 'dashboard' ? 'active' : ''}`}
            aria-current={tab === 'dashboard' ? 'page' : undefined}
            onClick={() => {
              setTab('dashboard');
              setMenuOpen(false);
            }}
          >
            <span className="tf-nav-left">
              <LayoutDashboard size={17} /> Dashboard
            </span>
          </button>
          <button
            type="button"
            className={`tf-nav-item ${tab === 'projects' ? 'active' : ''}`}
            aria-current={tab === 'projects' ? 'page' : undefined}
            onClick={() => {
              setTab('projects');
              setMenuOpen(false);
            }}
          >
            <span className="tf-nav-left">
              <FolderKanban size={17} /> Projects
            </span>
            <span className="tf-pill">{projects.length}</span>
          </button>
          <button
            type="button"
            className={`tf-nav-item ${tab === 'tasks' ? 'active' : ''}`}
            aria-current={tab === 'tasks' ? 'page' : undefined}
            onClick={() => {
              setTab('tasks');
              setMenuOpen(false);
            }}
          >
            <span className="tf-nav-left">
              <CheckSquare size={17} /> Tasks
            </span>
            <span className="tf-pill">{overdueCount > 0 ? `${overdueCount} late` : tasks.length}</span>
          </button>
        </nav>

        <div
          style={{
            marginTop: 'auto',
            paddingTop: 12,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '7px 8px', fontSize: '0.8rem' }}
              onClick={handleExportWorkspace}
              aria-label="Export workspace JSON backup"
            >
              <Download size={13} /> Export
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '7px 8px', fontSize: '0.8rem' }}
              onClick={() => importInputRef.current?.click()}
              aria-label="Import workspace JSON backup"
            >
              <Upload size={13} /> Import
            </button>
          </div>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            aria-label="Import workspace JSON file"
            onChange={handleImportWorkspace}
          />
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw size={14} /> Reset Sample Data
          </button>
          <div style={{ fontSize: '0.72rem', color: 'var(--soft)', textAlign: 'center' }}>
            Shortcuts: <code>/</code> search · <code>n</code> new task
          </div>
        </div>
      </aside>

      <div className="tf-main">
        <header className="tf-header">
          <div className="tf-header-left">
            <button
              type="button"
              className="tf-menu-btn"
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <h1 className="tf-header-title">
              {tab === 'dashboard' && 'Dashboard'}
              {tab === 'projects' && 'Projects'}
              {tab === 'tasks' && 'Tasks'}
            </h1>
          </div>

          <div className="tf-header-actions">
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

        <main className="tf-content">
          {workspace.warning && (
            <div
              role="alert"
              style={{
                padding: '12px 16px',
                borderRadius: 8,
                background: 'var(--warn-soft)',
                border: '1px solid #fde68a',
                color: '#92400e',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{workspace.warning}</span>
              <button
                type="button"
                className="btn-icon"
                aria-label="Dismiss warning"
                onClick={() => setWorkspace((prev) => ({ ...prev, warning: null }))}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {tab === 'dashboard' && (
            <Dashboard
              projects={projects}
              tasks={tasks}
              onGoProjects={() => setTab('projects')}
              onGoTasks={(overdueOnly) => {
                setFilters({ ...DEFAULT_FILTERS, overdueOnly });
                setTab('tasks');
              }}
            />
          )}

          {tab === 'projects' && (
            <ProjectsPage
              projects={projects}
              tasks={tasks}
              onCreate={() => {
                setEditingProject(null);
                setProjectModalOpen(true);
              }}
              onEdit={(p) => {
                setEditingProject(p);
                setProjectModalOpen(true);
              }}
              onDelete={(p) => setDeleteProjectTarget(p)}
              onOpenTasks={(projectId) => {
                setFilters({ ...DEFAULT_FILTERS, projectId });
                setTab('tasks');
              }}
            />
          )}

          {tab === 'tasks' && (
            <TasksPage
              tasks={visibleTasks}
              totalTaskCount={tasks.length}
              projects={projects}
              filters={filters}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onFiltersChange={setFilters}
              onCreate={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              onEdit={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onDelete={(t) => setDeleteTaskTarget(t)}
              onToggleComplete={(task) => {
                const now = new Date().toISOString();
                const nextStatus: TaskStatus = task.status === 'completed' ? 'todo' : 'completed';
                updateData((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === task.id ? { ...t, status: nextStatus, updatedAt: now } : t,
                  ),
                }));
              }}
              onStatusChange={(task, nextStatus) => {
                const now = new Date().toISOString();
                updateData((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === task.id ? { ...t, status: nextStatus, updatedAt: now } : t,
                  ),
                }));
              }}
            />
          )}
        </main>
      </div>

      <ProjectFormModal
        open={projectModalOpen}
        project={editingProject}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
        onSave={(payload) => {
          const now = new Date().toISOString();
          if (editingProject) {
            updateData((prev) => ({
              ...prev,
              projects: prev.projects.map((p) =>
                p.id === editingProject.id ? { ...p, ...payload, updatedAt: now } : p,
              ),
            }));
          } else {
            const created: Project = { id: makeId('proj'), ...payload, updatedAt: now };
            updateData((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
          }
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
      />

      <TaskFormModal
        open={taskModalOpen}
        task={editingTask}
        projects={projects}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={(payload) => {
          const now = new Date().toISOString();
          if (editingTask) {
            updateData((prev) => ({
              projects: prev.projects.map((p) =>
                p.id === payload.projectId ? { ...p, updatedAt: now } : p,
              ),
              tasks: prev.tasks.map((t) =>
                t.id === editingTask.id ? { ...t, ...payload, updatedAt: now } : t,
              ),
            }));
          } else {
            const created: TaskItem = { id: makeId('task'), ...payload, updatedAt: now };
            updateData((prev) => ({
              projects: prev.projects.map((p) =>
                p.id === payload.projectId ? { ...p, updatedAt: now } : p,
              ),
              tasks: [created, ...prev.tasks],
            }));
          }
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deleteProjectTarget)}
        title="Delete Project"
        body={
          deleteProjectTarget
            ? `Delete "${deleteProjectTarget.name}" and its ${tasks.filter((t) => t.projectId === deleteProjectTarget.id).length} assigned task(s)?`
            : ''
        }
        onCancel={() => setDeleteProjectTarget(null)}
        onConfirm={() => {
          if (deleteProjectTarget) {
            updateData((prev) => ({
              projects: prev.projects.filter((p) => p.id !== deleteProjectTarget.id),
              tasks: prev.tasks.filter((t) => t.projectId !== deleteProjectTarget.id),
            }));
          }
          setDeleteProjectTarget(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTaskTarget)}
        title="Delete Task"
        body={deleteTaskTarget ? `Delete "${deleteTaskTarget.title}"?` : ''}
        onCancel={() => setDeleteTaskTarget(null)}
        onConfirm={() => {
          if (deleteTaskTarget) {
            updateData((prev) => ({
              ...prev,
              tasks: prev.tasks.filter((t) => t.id !== deleteTaskTarget.id),
            }));
          }
          setDeleteTaskTarget(null);
        }}
      />

      <ConfirmModal
        open={resetOpen}
        title="Reset Sample Data"
        body="Restore the default TaskFlow sample projects and tasks?"
        confirmText="Reset"
        danger={false}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          const fresh = createSampleWorkspace();
          writeWorkspace(fresh);
          setWorkspace({ data: fresh, warning: null });
          setFilters(DEFAULT_FILTERS);
          setResetOpen(false);
        }}
      />
    </div>
  );
}

export default App;
