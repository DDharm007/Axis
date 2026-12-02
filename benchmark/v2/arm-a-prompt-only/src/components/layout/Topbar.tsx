import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Command,
  HelpCircle,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { ViewId } from '../../types/orbit';
import { formatRelativeTime } from '../../utils/calculations';
import { Avatar, Button } from '../ui/Primitives';

const VIEW_TITLES: Record<ViewId, string> = {
  'command-center': 'Command Center',
  tasks: 'Engineering Tasks',
  projects: 'Projects & Milestones',
  roadmap: 'Delivery Roadmap',
  workload: 'Team Workload',
  analytics: 'Engineering Analytics',
  activity: 'Activity & Inbox',
  settings: 'Workspace Settings',
};

export const Topbar: React.FC<{ onOpenMobileNav: () => void }> = ({ onOpenMobileNav }) => {
  const {
    activeWorkspace,
    activeView,
    setActiveView,
    currentUser,
    state,
    unreadNotificationsCount,
    workspaceNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    openTask,
    openProject,
    openNewTaskModal,
    setCommandPaletteOpen,
    setShortcutsOpen,
    updateSettings,
  } = useOrbit();

  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="h-14 sticky top-0 z-30 orbit-surface border-b orbit-border px-3 sm:px-5 flex items-center justify-between gap-3">
      {/* Left: Mobile trigger + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="md:hidden h-8 w-8 rounded-lg inline-flex items-center justify-center orbit-elevated orbit-text-primary cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="hidden sm:inline font-mono text-[11px] orbit-text-muted px-1.5 py-0.5 rounded orbit-elevated">
            {activeWorkspace.key}
          </span>
          <span className="hidden sm:inline orbit-text-muted">/</span>
          <h1 className="text-sm font-semibold orbit-text-primary truncate">
            {VIEW_TITLES[activeView]}
          </h1>
        </div>
      </div>

      {/* Center: Global Search / Command Palette Trigger */}
      <button
        type="button"
        onClick={() => setCommandPaletteOpen(true)}
        className="hidden sm:flex items-center justify-between gap-3 h-8 w-full max-w-xs lg:max-w-sm rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-muted hover:orbit-border-strong transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Search tasks, projects, engineers...</span>
        </span>
        <kbd className="inline-flex items-center gap-0.5 rounded border orbit-border px-1.5 py-0.5 text-[10px] font-mono orbit-text-secondary shrink-0">
          <Command className="h-2.5 w-2.5" />K
        </kbd>
      </button>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Global search"
          className="sm:hidden h-8 w-8 rounded-lg inline-flex items-center justify-center orbit-elevated orbit-text-secondary cursor-pointer"
        >
          <Search className="h-4 w-4" />
        </button>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={() => openNewTaskModal()}
        >
          <span className="hidden sm:inline">New Task</span>
          <span className="sm:hidden">Task</span>
        </Button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="relative h-8 w-8 rounded-lg inline-flex items-center justify-center orbit-text-secondary hover:orbit-text-primary orbit-hover cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[var(--bg-surface)]" />
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
              <div className="orbit-float absolute right-0 top-[calc(100%+6px)] z-40 w-80 sm:w-96 rounded-xl border orbit-border-strong overflow-hidden">
                <div className="px-3.5 py-2.5 border-b orbit-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold orbit-text-primary">Notifications</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full orbit-elevated orbit-text-secondary">
                      {unreadNotificationsCount} unread
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y orbit-border">
                  {workspaceNotifications.length === 0 ? (
                    <div className="p-6 text-center text-xs orbit-text-muted">
                      All caught up in {activeWorkspace.name}.
                    </div>
                  ) : (
                    workspaceNotifications.slice(0, 8).map((n) => {
                      const dotColor =
                        n.severity === 'critical'
                          ? 'bg-rose-500'
                          : n.severity === 'warning'
                            ? 'bg-amber-400'
                            : n.severity === 'success'
                              ? 'bg-emerald-400'
                              : 'bg-indigo-400';
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.entityType === 'task' && n.entityId) {
                              openTask(n.entityId);
                            } else if (n.entityType === 'project' && n.entityId) {
                              setActiveView('projects');
                              openProject(n.entityId);
                            }
                          }}
                          className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 orbit-hover cursor-pointer ${
                            !n.read ? 'bg-indigo-500/[0.04]' : ''
                          }`}
                        >
                          <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium orbit-text-primary truncate">{n.title}</span>
                              <span className="text-[10px] font-mono orbit-text-muted shrink-0">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-[11px] orbit-text-secondary line-clamp-2 mt-0.5">{n.message}</p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="px-3.5 py-2 border-t orbit-border flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setActiveView('activity');
                    }}
                    className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    Open full Activity & Inbox →
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={() =>
            updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' })
          }
          aria-label="Toggle color theme"
          title="Toggle Dark / Light theme"
          className="h-8 w-8 rounded-lg inline-flex items-center justify-center orbit-text-secondary hover:orbit-text-primary orbit-hover cursor-pointer"
        >
          {state.settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Keyboard shortcuts help */}
        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          className="hidden sm:inline-flex h-8 w-8 rounded-lg items-center justify-center orbit-text-secondary hover:orbit-text-primary orbit-hover cursor-pointer"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Current User Avatar */}
        <button
          type="button"
          onClick={() => setActiveView('settings')}
          title={`${currentUser.name} · ${currentUser.role}`}
          className="ml-0.5 rounded-full cursor-pointer"
        >
          <Avatar member={currentUser} size="sm" showAvailability />
        </button>
      </div>
    </header>
  );
};
