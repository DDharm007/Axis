import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Columns3,
  Command,
  FolderKanban,
  GanttChart,
  Layers,
  ListChecks,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { NavRoute } from '../../types/orbit';
import { Button } from '../ui/Primitives';

interface NavGroup {
  label: string;
  items: Array<{ route: NavRoute; label: string; icon: React.ReactNode; badge?: string | number }>;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceTasks,
    workspaceNotifications,
    route,
    navigate,
    setActiveWorkspace,
    setCommandPaletteOpen,
    openNewTaskModal,
    markNotificationRead,
    markAllNotificationsRead,
    updateSettings,
    corruptedRecoveryNotice,
    dismissRecoveryNotice,
  } = useOrbit();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = workspaceNotifications.filter((n) => !n.read).length;

  const navGroups: NavGroup[] = [
    {
      label: 'Core',
      items: [
        { route: '/', label: 'Command Center', icon: <Activity size={16} /> },
        { route: '/workspaces', label: 'Workspaces', icon: <Layers size={16} />, badge: state.workspaces.length },
      ],
    },
    {
      label: 'Delivery',
      items: [
        { route: '/projects', label: 'Projects', icon: <FolderKanban size={16} />, badge: workspaceProjects.length },
        { route: '/board', label: 'Kanban Board', icon: <Columns3 size={16} />, badge: workspaceTasks.length },
        { route: '/tasks', label: 'Task Table', icon: <ListChecks size={16} /> },
        { route: '/roadmap', label: 'Roadmap', icon: <GanttChart size={16} /> },
      ],
    },
    {
      label: 'Operations',
      items: [
        { route: '/team', label: 'Team Workload', icon: <Users size={16} /> },
        { route: '/analytics', label: 'Analytics', icon: <BarChart3 size={16} /> },
      ],
    },
    {
      label: 'System',
      items: [{ route: '/settings', label: 'Settings', icon: <Settings size={16} /> }],
    },
  ];

  const handleNav = (r: NavRoute) => {
    navigate(r);
    setMobileMenuOpen(false);
  };

  return (
    <div className="orb-shell">
      {mobileMenuOpen && (
        <div
          className="orb-backdrop"
          style={{ zIndex: 68 }}
          onClick={() => setMobileMenuOpen(false)}
          role="presentation"
        />
      )}

      <aside className={`orb-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`} aria-label="Primary sidebar">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.85rem',
              }}
            >
              O
            </span>
            <div>
              <div style={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: '0.98rem' }}>ORBIT</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Engineering Ops</div>
            </div>
          </div>
          <Button
            variant="ghost"
            className="orb-mobile-only"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </Button>
        </div>

        <div style={{ padding: '0 4px' }}>
          <label htmlFor="ws-switcher" className="orb-nav-group-label" style={{ display: 'block', paddingLeft: 2 }}>
            Active Workspace
          </label>
          <select
            id="ws-switcher"
            aria-label="Switch active workspace"
            className="orb-select"
            style={{ width: '100%' }}
            value={activeWorkspace.id}
            onChange={(e) => setActiveWorkspace(e.target.value)}
          >
            {state.workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <nav aria-label="Workspace sections" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {navGroups.map((group) => (
            <div key={group.label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div className="orb-nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const isActive =
                  route === item.route || (route === '/projects/:id' && item.route === '/projects');
                return (
                  <button
                    key={item.route}
                    type="button"
                    className={`orb-nav-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNav(item.route)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="orb-badge orb-badge-neutral tabular" style={{ fontSize: '0.7rem' }}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', padding: '10px 8px', borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{state.settings.profileName}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{state.settings.profileRole}</div>
        </div>
      </aside>

      <div className="orb-main-col">
        <header className="orb-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Button
              variant="ghost"
              className="orb-mobile-only"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </Button>
            <Button
              variant="secondary"
              leftIcon={<Search size={14} />}
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open global search and command palette"
            >
              <span>Search &amp; Commands</span>
              <span
                className="mono"
                style={{
                  fontSize: '0.7rem',
                  color: 'var(--text-muted)',
                  padding: '1px 5px',
                  borderRadius: 4,
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Command size={10} style={{ verticalAlign: 'middle' }} />K
              </span>
            </Button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
            <Button
              variant="ghost"
              aria-label={`Switch to ${state.settings.theme === 'dark' ? 'light' : 'dark'} theme`}
              onClick={() =>
                updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' })
              }
            >
              {state.settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>

            <Button
              variant="secondary"
              aria-label="Toggle notifications"
              onClick={() => setNotifOpen((v) => !v)}
              leftIcon={<Bell size={15} />}
            >
              <span className="tabular">{unreadCount}</span>
            </Button>

            <Button variant="primary" leftIcon={<Plus size={15} />} onClick={() => openNewTaskModal()}>
              New Task
            </Button>

            {notifOpen && (
              <div
                className="orb-surface"
                role="dialog"
                aria-label="Workspace Notifications"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: 340,
                  maxWidth: '90vw',
                  padding: 14,
                  zIndex: 55,
                  background: 'var(--bg-overlay)',
                  boxShadow: 'var(--shadow-overlay)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.92rem' }}>Notifications ({unreadCount} unread)</strong>
                  <Button variant="ghost" onClick={markAllNotificationsRead} style={{ minHeight: 28, fontSize: '0.78rem' }}>
                    Mark all read
                  </Button>
                </div>
                {workspaceNotifications.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    All caught up in {activeWorkspace.name}.
                  </p>
                ) : (
                  workspaceNotifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="orb-card"
                      style={{ textAlign: 'left', opacity: n.read ? 0.68 : 1 }}
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        navigate(n.targetRoute);
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: '0.84rem' }}>{n.title}</strong>
                        {!n.read && <span className="orb-badge orb-badge-info">New</span>}
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{n.detail}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </header>

        <main className="orb-content">
          {corruptedRecoveryNotice && (
            <div
              role="alert"
              className="orb-surface"
              style={{
                padding: '12px 16px',
                borderColor: 'var(--status-warn)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span style={{ fontSize: '0.88rem', color: 'var(--status-warn)', fontWeight: 600 }}>
                {corruptedRecoveryNotice}
              </span>
              <Button variant="secondary" onClick={dismissRecoveryNotice}>
                Dismiss
              </Button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
