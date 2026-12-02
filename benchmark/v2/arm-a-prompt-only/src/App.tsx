import React, { useEffect, useState } from 'react';
import { OrbitProvider, useOrbit } from './store/OrbitContext';
import { ViewId } from './types/orbit';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { CommandPalette } from './components/layout/CommandPalette';
import { ShortcutsModal } from './components/layout/ShortcutsModal';
import { TaskDrawer } from './components/tasks/TaskDrawer';
import { TaskFormModal } from './components/tasks/TaskFormModal';
import { ProjectModal } from './components/projects/ProjectModal';
import { ProjectDetailDrawer } from './components/projects/ProjectDetailDrawer';
import { WorkspaceModal } from './components/workspaces/WorkspaceModal';
import { ToastContainer } from './components/ui/Primitives';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { TasksPage } from './pages/TasksPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { WorkloadPage } from './pages/WorkloadPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ActivityPage } from './pages/ActivityPage';
import { SettingsPage } from './pages/SettingsPage';

const VIEW_BY_KEY: Record<string, ViewId> = {
  '1': 'command-center',
  '2': 'tasks',
  '3': 'projects',
  '4': 'roadmap',
  '5': 'workload',
  '6': 'analytics',
  '7': 'activity',
  '8': 'settings',
};

const OrbitShell: React.FC = () => {
  const {
    state,
    activeView,
    setActiveView,
    setCommandPaletteOpen,
    setShortcutsOpen,
    openNewTaskModal,
    toasts,
    dismissToast,
  } = useOrbit();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!state.settings.enableKeyboardShortcuts) return;

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        openNewTaskModal();
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (VIEW_BY_KEY[e.key]) {
        e.preventDefault();
        setActiveView(VIEW_BY_KEY[e.key]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.settings.enableKeyboardShortcuts,
    setCommandPaletteOpen,
    openNewTaskModal,
    setShortcutsOpen,
    setActiveView,
  ]);

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onOpenMobileNav={() => setMobileNavOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {activeView === 'command-center' && <CommandCenterPage />}
          {activeView === 'tasks' && <TasksPage />}
          {activeView === 'projects' && <ProjectsPage />}
          {activeView === 'roadmap' && <RoadmapPage />}
          {activeView === 'workload' && <WorkloadPage />}
          {activeView === 'analytics' && <AnalyticsPage />}
          {activeView === 'activity' && <ActivityPage />}
          {activeView === 'settings' && <SettingsPage />}
        </main>
      </div>

      {/* Global Overlays */}
      <CommandPalette />
      <ShortcutsModal />
      <TaskDrawer />
      <TaskFormModal />
      <ProjectDetailDrawer />
      <ProjectModal />
      <WorkspaceModal />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export const App: React.FC = () => (
  <OrbitProvider>
    <OrbitShell />
  </OrbitProvider>
);

export default App;
