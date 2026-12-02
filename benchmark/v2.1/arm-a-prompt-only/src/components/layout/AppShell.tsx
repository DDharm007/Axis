import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Moon,
  Orbit,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { NavRoute } from '../../types/orbit';
import { formatRelativeTime } from '../../utils/calculations';

interface AppShellProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onOpenCommandPalette: () => void;
  onOpenCreateTask: () => void;
  onOpenTaskDetail: (taskId: string) => void;
  onSelectProject: (projectId: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavRoute;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'command-center', label: 'Command Center', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'tasks', label: 'Engineering Tasks', shortLabel: 'Tasks', icon: CheckSquare },
  { id: 'projects', label: 'Projects & Milestones', shortLabel: 'Projects', icon: FolderKanban },
  { id: 'workload', label: 'Team Workload', shortLabel: 'Workload', icon: Users },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Metrics', icon: BarChart3 },
  { id: 'activity', label: 'Activity Feed', shortLabel: 'Activity', icon: Activity },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export function AppShell({
  activeRoute,
  onNavigate,
  onOpenCommandPalette,
  onOpenCreateTask,
  onOpenTaskDetail,
  onSelectProject,
  children,
}: AppShellProps) {
  const {
    state,
    activeWorkspace,
    workspaceTasks,
    workspaceNotifications,
    unreadNotificationsCount,
    toasts,
    dismissToast,
    switchWorkspace,
    markNotificationRead,
    markAllNotificationsRead,
    setTheme,
    updatePreferences,
  } = useOrbit();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const wsRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const openTaskCount = workspaceTasks.filter((t) => t.status !== 'done').length;
  const collapsed = state.preferences.sidebarCollapsed;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) {
        setWsMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWsMenuOpen(false);
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const cycleTheme = () => {
    const next = state.preferences.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div
        className="flex h-14 items-center justify-between border-b px-3.5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={() => {
            onNavigate('command-center');
            if (isMobile) setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
            style={{
              background: 'linear-gradient(135deg, #6366F1 0%, #06B6D4 100%)',
            }}
          >
            <Orbit className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          {(!collapsed || isMobile) && (
            <div>
              <span className="font-display text-sm font-bold tracking-wider text-[var(--text-primary)]">
                ORBIT
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-[var(--text-muted)]">
                Eng Ops
              </span>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => updatePreferences({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Workspace Selector */}
      <div className="relative p-3" ref={isMobile ? undefined : wsRef}>
        <button
          type="button"
          onClick={() => setWsMenuOpen((prev) => !prev)}
          aria-expanded={wsMenuOpen}
          aria-haspopup="listbox"
          className="flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors hover:bg-[var(--bg-hover)]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white font-mono-tech"
              style={{ backgroundColor: activeWorkspace.accentColor }}
            >
              {activeWorkspace.key.slice(0, 2)}
            </span>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {activeWorkspace.name}
                </div>
                <div className="truncate text-[11px] text-[var(--text-muted)]">
                  {activeWorkspace.sprintName}
                </div>
              </div>
            )}
          </div>
          {(!collapsed || isMobile) && (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          )}
        </button>

        {wsMenuOpen && (
          <div
            role="listbox"
            aria-label="Switch workspace"
            className="absolute left-3 right-3 top-full z-40 mt-1.5 rounded-xl border p-1.5 shadow-xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Workspaces
            </div>
            {state.workspaces.map((ws) => {
              const isSelected = ws.id === activeWorkspace.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setWsMenuOpen(false);
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-xs transition-colors hover:bg-[var(--bg-hover)]"
                  style={{
                    backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: ws.accentColor }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[var(--text-primary)]">
                        {ws.name}
                      </div>
                      <div className="truncate text-[10px] text-[var(--text-muted)] font-mono-tech">
                        {ws.key}
                      </div>
                    </div>
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav aria-label={isMobile ? 'Mobile navigation' : 'Primary'} className="flex-1 space-y-1 px-2.5 py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                if (isMobile) setMobileMenuOpen(false);
              }}
              aria-current={active ? 'page' : undefined}
              title={collapsed && !isMobile ? item.label : undefined}
              className="group flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-active)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className="h-4 w-4 shrink-0"
                  style={{ color: active ? 'var(--accent)' : 'currentColor' }}
                  aria-hidden="true"
                />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </span>
              {(!collapsed || isMobile) && item.id === 'tasks' && (
                <span
                  className="rounded-md px-1.5 py-0.5 text-[11px] font-mono-tech"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {openTaskCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Cycle Status Card */}
      {(!collapsed || isMobile) && (
        <div className="p-3">
          <div
            className="rounded-xl border p-3"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)]">
              <span>Active Cycle</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Live
              </span>
            </div>
            <div className="mt-1 truncate text-xs font-semibold text-[var(--text-primary)]">
              {activeWorkspace.sprintName}
            </div>
            <div className="mt-1 text-[11px] text-[var(--text-muted)] font-mono-tech">
              Ends {activeWorkspace.sprintEndDate}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a href="#orbit-main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Left Sidebar Rail */}
      <aside
        className={`hidden shrink-0 border-r transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="sticky top-0 h-dvh overflow-y-auto">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 h-full w-72 max-w-[85vw] border-r shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Sticky Command Header */}
        <header
          className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 backdrop-blur-md lg:px-6"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-surface) 86%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            <div className="hidden items-center gap-2 text-xs text-[var(--text-muted)] sm:flex">
              <span className="font-mono-tech font-semibold text-[var(--text-secondary)]">
                {activeWorkspace.key}
              </span>
              <span>/</span>
              <span className="font-medium text-[var(--text-primary)]">
                {NAV_ITEMS.find((n) => n.id === activeRoute)?.label}
              </span>
            </div>
          </div>

          {/* Search Trigger + Global Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Open global command palette"
              className="flex items-center gap-2.5 rounded-lg border px-3 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:w-64 md:w-72"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
              <span className="hidden truncate sm:inline">Search or jump to...</span>
              <span className="sm:hidden">Search</span>
              <kbd
                className="ml-auto hidden rounded border px-1.5 py-0.5 text-[10px] font-mono-tech text-[var(--text-muted)] sm:inline-block"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onOpenCreateTask}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New Task</span>
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-expanded={notifOpen}
                aria-label={`Notifications (${unreadNotificationsCount} unread)`}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="region"
                  aria-label="Notifications panel"
                  className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[90vw] rounded-xl border shadow-2xl sm:w-96"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div
                    className="flex items-center justify-between border-b px-4 py-2.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Notifications ({unreadNotificationsCount} unread)
                    </span>
                    {unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y overflow-y-auto" style={{ borderColor: 'var(--border-subtle)' }}>
                    {workspaceNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                        All clear — no notifications for {activeWorkspace.name}.
                      </div>
                    ) : (
                      workspaceNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.entityType === 'task' && n.entityId) {
                              onOpenTaskDetail(n.entityId);
                              setNotifOpen(false);
                            } else if (n.entityType === 'project' && n.entityId) {
                              onSelectProject(n.entityId);
                              setNotifOpen(false);
                            }
                          }}
                          className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-hover)]"
                          style={{
                            backgroundColor: n.read ? 'transparent' : 'var(--bg-active)',
                          }}
                        >
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                n.severity === 'critical'
                                  ? '#EF4444'
                                  : n.severity === 'warning'
                                    ? '#F59E0B'
                                    : n.severity === 'success'
                                      ? '#10B981'
                                      : '#6366F1',
                            }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {n.title}
                              </span>
                              <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              {n.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Switch to ${state.preferences.theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {state.preferences.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Main View */}
        <main id="orbit-main-content" className="flex-1 px-4 py-5 pb-20 lg:px-7 lg:py-6 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Quick Nav */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t px-1 py-1.5 backdrop-blur-md lg:hidden"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[11px] font-medium"
              style={{ color: active ? 'var(--accent)' : 'var(--text-secondary)' }}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Live Region Toasts */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-16 right-4 z-50 flex flex-col gap-2 lg:bottom-5"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border px-3.5 py-2.5 shadow-xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              minWidth: '240px',
              maxWidth: '340px',
            }}
          >
            <span
              className="mt-1 h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor:
                  toast.tone === 'success'
                    ? '#10B981'
                    : toast.tone === 'warning'
                      ? '#F59E0B'
                      : toast.tone === 'danger'
                        ? '#EF4444'
                        : '#6366F1',
              }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[var(--text-primary)]">{toast.title}</div>
              {toast.description && (
                <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                  {toast.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
