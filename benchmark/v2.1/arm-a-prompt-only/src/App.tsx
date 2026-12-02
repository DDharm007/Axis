import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { CommandPaletteModal } from './components/modals/CommandPaletteModal';
import { CreateProjectModal } from './components/modals/CreateProjectModal';
import { CreateTaskModal } from './components/modals/CreateTaskModal';
import { TaskDetailModal } from './components/modals/TaskDetailModal';
import { ActivityView } from './components/views/ActivityView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { CommandCenterView } from './components/views/CommandCenterView';
import { ProjectsView } from './components/views/ProjectsView';
import { SettingsView } from './components/views/SettingsView';
import { TasksView } from './components/views/TasksView';
import { WorkloadView } from './components/views/WorkloadView';
import { OrbitProvider, useOrbit } from './store/OrbitContext';
import type { NavRoute, Project, TaskStatus, TaskViewMode } from './types/orbit';

const ROUTE_TITLES: Record<NavRoute, string> = {
  'command-center': 'Command Center',
  tasks: 'Engineering Tasks',
  projects: 'Projects & Milestones',
  workload: 'Team Workload',
  analytics: 'Analytics',
  activity: 'Activity Feed',
  settings: 'Settings',
};

function OrbitAppContent() {
  const { activeWorkspace } = useOrbit();

  const [route, setRoute] = useState<NavRoute>('command-center');
  const [taskViewMode, setTaskViewMode] = useState<TaskViewMode>('board');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [commandOpen, setCommandOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskDefaults, setCreateTaskDefaults] = useState<{
    status?: TaskStatus;
    projectId?: string;
  }>({});
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  // Sync document title
  useEffect(() => {
    document.title = `${ROUTE_TITLES[route]} · ${activeWorkspace.key} | ORBIT`;
  }, [route, activeWorkspace.key]);

  // Clear project detail selection when switching workspaces if project isn't in new workspace
  useEffect(() => {
    setSelectedProjectId(null);
  }, [activeWorkspace.id]);

  // Global keyboard shortcuts (Cmd/Ctrl+K, /, C)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping || commandOpen || createTaskOpen || createProjectOpen || detailTaskId) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setCommandOpen(true);
      } else if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setCreateTaskDefaults({ status: 'todo' });
        setCreateTaskOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandOpen, createTaskOpen, createProjectOpen, detailTaskId]);

  const handleNavigate = useCallback((nextRoute: NavRoute, nextTaskMode?: TaskViewMode) => {
    setRoute(nextRoute);
    if (nextRoute !== 'projects') {
      setSelectedProjectId(null);
    }
    if (nextTaskMode) {
      setTaskViewMode(nextTaskMode);
    }
  }, []);

  const handleOpenCreateTask = useCallback((status?: TaskStatus, projectId?: string) => {
    setCreateTaskDefaults({ status, projectId });
    setCreateTaskOpen(true);
  }, []);

  const handleSelectProject = useCallback((projectId: string | null) => {
    setSelectedProjectId(projectId);
    setRoute('projects');
  }, []);

  return (
    <>
      <AppShell
        activeRoute={route}
        onNavigate={(r) => handleNavigate(r)}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onOpenCreateTask={() => handleOpenCreateTask('todo')}
        onOpenTaskDetail={(id) => setDetailTaskId(id)}
        onSelectProject={(id) => handleSelectProject(id)}
      >
        {route === 'command-center' && (
          <CommandCenterView
            onNavigate={handleNavigate}
            onOpenCreateTask={(s) => handleOpenCreateTask(s)}
            onOpenTaskDetail={(id) => setDetailTaskId(id)}
            onSelectProject={(id) => handleSelectProject(id)}
          />
        )}

        {route === 'tasks' && (
          <TasksView
            viewMode={taskViewMode}
            onChangeViewMode={setTaskViewMode}
            onOpenCreateTask={(s) => handleOpenCreateTask(s)}
            onOpenTaskDetail={(id) => setDetailTaskId(id)}
          />
        )}

        {route === 'projects' && (
          <ProjectsView
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
            onOpenCreateProject={() => {
              setEditingProject(null);
              setCreateProjectOpen(true);
            }}
            onOpenEditProject={(proj) => {
              setEditingProject(proj);
              setCreateProjectOpen(true);
            }}
            onOpenCreateTask={(s, pid) => handleOpenCreateTask(s, pid)}
            onOpenTaskDetail={(id) => setDetailTaskId(id)}
          />
        )}

        {route === 'workload' && (
          <WorkloadView onOpenTaskDetail={(id) => setDetailTaskId(id)} />
        )}

        {route === 'analytics' && <AnalyticsView />}

        {route === 'activity' && (
          <ActivityView
            onOpenTaskDetail={(id) => setDetailTaskId(id)}
            onSelectProject={(id) => handleSelectProject(id)}
          />
        )}

        {route === 'settings' && <SettingsView />}
      </AppShell>

      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigate={handleNavigate}
        onOpenCreateTask={() => handleOpenCreateTask('todo')}
        onOpenCreateProject={() => {
          setEditingProject(null);
          setCreateProjectOpen(true);
        }}
        onOpenTaskDetail={(id) => setDetailTaskId(id)}
        onSelectProject={(id) => handleSelectProject(id)}
      />

      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        defaultStatus={createTaskDefaults.status}
        defaultProjectId={createTaskDefaults.projectId}
      />

      <CreateProjectModal
        open={createProjectOpen}
        onClose={() => {
          setCreateProjectOpen(false);
          setEditingProject(null);
        }}
        editingProject={editingProject}
      />

      <TaskDetailModal
        taskId={detailTaskId}
        onClose={() => setDetailTaskId(null)}
      />
    </>
  );
}

export function App() {
  return (
    <OrbitProvider>
      <OrbitAppContent />
    </OrbitProvider>
  );
}

export default App;
