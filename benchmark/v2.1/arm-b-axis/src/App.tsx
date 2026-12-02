import React from 'react';
import { OrbitProvider, useOrbit } from './store/OrbitContext';
import { AppShell } from './components/layout/AppShell';
import { CommandCenterPage } from './pages/CommandCenterPage';
import {
  ProjectDetailPage,
  ProjectsPage,
  WorkspacesPage,
} from './pages/WorkspacesAndProjectsPages';
import { BoardAndTablePages } from './pages/BoardAndTablePages';
import { RoadmapPage, TeamWorkloadPage } from './pages/RoadmapAndTeamPages';
import { AnalyticsPage, SettingsPage } from './pages/AnalyticsAndSettingsPages';
import { CommandPalette } from './components/modals/CommandPalette';
import { CreateTaskModal } from './components/modals/CreateTaskModal';
import { CreateProjectModal } from './components/modals/CreateProjectModal';
import { TaskDetailDrawer } from './components/drawers/TaskDetailDrawer';

const OrbitRouter: React.FC = () => {
  const { route } = useOrbit();

  const view = (() => {
    switch (route) {
      case '/':
        return <CommandCenterPage />;
      case '/workspaces':
        return <WorkspacesPage />;
      case '/projects':
        return <ProjectsPage />;
      case '/projects/:id':
        return <ProjectDetailPage />;
      case '/board':
        return <BoardAndTablePages mode="board" />;
      case '/tasks':
        return <BoardAndTablePages mode="tasks" />;
      case '/roadmap':
        return <RoadmapPage />;
      case '/team':
        return <TeamWorkloadPage />;
      case '/analytics':
        return <AnalyticsPage />;
      case '/settings':
        return <SettingsPage />;
    }
  })();

  return (
    <AppShell>
      {view}
      <CommandPalette />
      <CreateTaskModal />
      <CreateProjectModal />
      <TaskDetailDrawer />
    </AppShell>
  );
};

export function App() {
  return (
    <OrbitProvider>
      <OrbitRouter />
    </OrbitProvider>
  );
}

export default App;
