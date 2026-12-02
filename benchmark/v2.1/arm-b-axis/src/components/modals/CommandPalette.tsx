import React, { useMemo, useState } from 'react';
import { FolderKanban, Layers, Plus, Search, SunMoon } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { NavRoute } from '../../types/orbit';
import { PRIORITY_META, STATUS_META } from '../../utils/calculations';
import { Modal } from '../ui/Primitives';

interface PaletteAction {
  id: string;
  group: string;
  label: string;
  sublabel: string;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    state,
    workspaceProjects,
    workspaceTasks,
    commandPaletteOpen,
    setCommandPaletteOpen,
    navigate,
    openTaskDrawer,
    openNewTaskModal,
    setNewProjectModalOpen,
    setActiveWorkspace,
    updateSettings,
  } = useOrbit();

  const [query, setQuery] = useState('');

  const actions = useMemo<PaletteAction[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      setCommandPaletteOpen(false);
      setQuery('');
      fn();
    };

    const routeItems: Array<{ label: string; route: NavRoute }> = [
      { label: 'Go to Command Center', route: '/' },
      { label: 'Go to Workspaces', route: '/workspaces' },
      { label: 'Go to Projects', route: '/projects' },
      { label: 'Go to Kanban Board', route: '/board' },
      { label: 'Go to Task Table', route: '/tasks' },
      { label: 'Go to Roadmap', route: '/roadmap' },
      { label: 'Go to Team Workload', route: '/team' },
      { label: 'Go to Analytics', route: '/analytics' },
      { label: 'Go to Settings', route: '/settings' },
    ];

    const list: PaletteAction[] = [
      {
        id: 'act-new-task',
        group: 'Quick Actions',
        label: 'Create New Engineering Task',
        sublabel: 'Open task creation dialog',
        run: closeAnd(() => openNewTaskModal()),
      },
      {
        id: 'act-new-proj',
        group: 'Quick Actions',
        label: 'Create New Project',
        sublabel: 'Launch engineering initiative in current workspace',
        run: closeAnd(() => setNewProjectModalOpen(true)),
      },
      {
        id: 'act-theme',
        group: 'Quick Actions',
        label: `Switch Theme to ${state.settings.theme === 'dark' ? 'Light' : 'Dark'}`,
        sublabel: 'Toggle color scheme',
        run: closeAnd(() =>
          updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' }),
        ),
      },
      ...routeItems.map((r) => ({
        id: `nav-${r.route}`,
        group: 'Navigation',
        label: r.label,
        sublabel: r.route,
        run: closeAnd(() => navigate(r.route)),
      })),
      ...state.workspaces.map((w) => ({
        id: `ws-${w.id}`,
        group: 'Workspaces',
        label: `Switch Workspace: ${w.name}`,
        sublabel: w.cycleName,
        run: closeAnd(() => setActiveWorkspace(w.id)),
      })),
      ...workspaceProjects.map((p) => ({
        id: `proj-${p.id}`,
        group: 'Projects',
        label: `${p.code} · ${p.name}`,
        sublabel: p.summary,
        run: closeAnd(() => navigate('/projects/:id', p.id)),
      })),
      ...workspaceTasks.map((t) => ({
        id: `task-${t.id}`,
        group: 'Tasks',
        label: `${t.key} · ${t.title}`,
        sublabel: `${STATUS_META[t.status].label} · ${PRIORITY_META[t.priority].label}`,
        run: closeAnd(() => openTaskDrawer(t.id)),
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return list.slice(0, 14);
    return list
      .filter((item) => `${item.group} ${item.label} ${item.sublabel}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [
    query,
    state.settings.theme,
    state.workspaces,
    workspaceProjects,
    workspaceTasks,
    navigate,
    openNewTaskModal,
    openTaskDrawer,
    setActiveWorkspace,
    setCommandPaletteOpen,
    setNewProjectModalOpen,
    updateSettings,
  ]);

  return (
    <Modal
      open={commandPaletteOpen}
      title="ORBIT Command Palette"
      onClose={() => setCommandPaletteOpen(false)}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Search size={16} style={{ color: 'var(--text-muted)' }} />
        <input
          type="search"
          autoFocus
          className="orb-input"
          style={{ width: '100%' }}
          aria-label="Search tasks, projects, workspaces, or commands"
          placeholder="Search ORB-101, projects, views, or quick actions..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 360, overflowY: 'auto' }}>
        {actions.length === 0 ? (
          <p style={{ margin: '12px 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            No matching commands, projects, or tasks found.
          </p>
        ) : (
          actions.map((item) => (
            <button
              key={item.id}
              type="button"
              className="orb-card"
              onClick={item.run}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                textAlign: 'left',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.label}</div>
                <div
                  style={{
                    fontSize: '0.77rem',
                    color: 'var(--text-secondary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.sublabel}
                </div>
              </div>
              <span className="orb-badge orb-badge-neutral" style={{ flexShrink: 0 }}>
                {item.group === 'Projects' && <FolderKanban size={11} />}
                {item.group === 'Workspaces' && <Layers size={11} />}
                {item.group === 'Quick Actions' &&
                  (item.id.includes('theme') ? <SunMoon size={11} /> : <Plus size={11} />)}
                {item.group}
              </span>
            </button>
          ))
        )}
      </div>
    </Modal>
  );
};
