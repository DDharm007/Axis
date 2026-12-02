import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  FolderKanban,
  Layers,
  Moon,
  Plus,
  Search,
  Sun,
  Users,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { Avatar, PriorityBadge, StatusBadge } from '../ui/Primitives';

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  icon?: React.ReactNode;
  onSelect: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    state,
    activeWorkspace,
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setActiveView,
    setTaskViewMode,
    switchWorkspace,
    openTask,
    openProject,
    openNewTaskModal,
    setProjectModalOpen,
    updateSettings,
  } = useOrbit();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isCommandPaletteOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    // Actions
    const actions: CommandItem[] = [
      {
        id: 'act-new-task',
        group: 'Actions',
        title: 'Create New Engineering Task',
        subtitle: `Add issue to ${activeWorkspace.name} (${activeWorkspace.key})`,
        icon: <Plus className="h-4 w-4 text-indigo-400" />,
        onSelect: () => openNewTaskModal(),
      },
      {
        id: 'act-new-proj',
        group: 'Actions',
        title: 'Create New Project',
        subtitle: `Initialize project in ${activeWorkspace.name}`,
        icon: <FolderKanban className="h-4 w-4 text-cyan-400" />,
        onSelect: () => setProjectModalOpen(true),
      },
      {
        id: 'act-kanban',
        group: 'Navigation',
        title: 'Go to Kanban Board',
        subtitle: 'Tasks · Board view',
        icon: <Layers className="h-4 w-4 orbit-text-secondary" />,
        onSelect: () => {
          setActiveView('tasks');
          setTaskViewMode('kanban');
        },
      },
      {
        id: 'act-table',
        group: 'Navigation',
        title: 'Go to Engineering Table',
        subtitle: 'Tasks · Sortable table view',
        icon: <Layers className="h-4 w-4 orbit-text-secondary" />,
        onSelect: () => {
          setActiveView('tasks');
          setTaskViewMode('table');
        },
      },
      {
        id: 'act-cmd',
        group: 'Navigation',
        title: 'Go to Command Center',
        subtitle: 'Overview & operational telemetry',
        icon: <Compass className="h-4 w-4 orbit-text-secondary" />,
        onSelect: () => setActiveView('command-center'),
      },
      {
        id: 'act-workload',
        group: 'Navigation',
        title: 'Go to Team Workload',
        subtitle: 'Sprint capacity & allocation',
        icon: <Users className="h-4 w-4 orbit-text-secondary" />,
        onSelect: () => setActiveView('workload'),
      },
      {
        id: 'act-theme',
        group: 'Preferences',
        title: `Switch to ${state.settings.theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        subtitle: 'Toggle interface appearance',
        icon:
          state.settings.theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-400" />
          ),
        onSelect: () =>
          updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' }),
      },
    ];

    // Workspaces
    const wsItems: CommandItem[] = state.workspaces.map((ws) => ({
      id: `ws-${ws.id}`,
      group: 'Workspaces',
      title: `Switch to ${ws.name}`,
      subtitle: `${ws.key} · ${ws.description}`,
      icon: (
        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded orbit-elevated">
          {ws.key}
        </span>
      ),
      onSelect: () => switchWorkspace(ws.id),
    }));

    // Tasks across all workspaces
    const taskItems: CommandItem[] = state.tasks.map((t) => ({
      id: `task-${t.id}`,
      group: 'Tasks',
      title: `${t.id} · ${t.title}`,
      subtitle: t.labels.map((l) => `#${l}`).join(' '),
      meta: (
        <div className="flex items-center gap-1.5">
          <PriorityBadge priority={t.priority} showLabel={false} />
          <StatusBadge status={t.status} compact />
        </div>
      ),
      onSelect: () => {
        if (t.workspaceId !== activeWorkspace.id) switchWorkspace(t.workspaceId);
        openTask(t.id);
      },
    }));

    // Projects
    const projectItems: CommandItem[] = state.projects.map((p) => ({
      id: `proj-${p.id}`,
      group: 'Projects',
      title: p.name,
      subtitle: `${p.code} · Target ${p.targetDate}`,
      icon: <FolderKanban className="h-4 w-4 text-indigo-400" />,
      onSelect: () => {
        if (p.workspaceId !== activeWorkspace.id) switchWorkspace(p.workspaceId);
        setActiveView('projects');
        openProject(p.id);
      },
    }));

    // Members
    const memberItems: CommandItem[] = state.members.map((m) => ({
      id: `mem-${m.id}`,
      group: 'Engineers',
      title: m.name,
      subtitle: `${m.role} · ${m.squad}`,
      icon: <Avatar member={m} size="xs" />,
      onSelect: () => setActiveView('workload'),
    }));

    const all = [...actions, ...wsItems, ...projectItems, ...taskItems, ...memberItems];
    if (!q) {
      return [...actions, ...taskItems.slice(0, 5), ...projectItems.slice(0, 3)];
    }
    for (const item of all) {
      const hay = `${item.group} ${item.title} ${item.subtitle ?? ''}`.toLowerCase();
      if (hay.includes(q)) list.push(item);
    }
    return list.slice(0, 18);
  }, [
    query,
    state.workspaces,
    state.tasks,
    state.projects,
    state.members,
    state.settings.theme,
    activeWorkspace.id,
    activeWorkspace.name,
    activeWorkspace.key,
    openNewTaskModal,
    setProjectModalOpen,
    setActiveView,
    setTaskViewMode,
    switchWorkspace,
    openTask,
    openProject,
    updateSettings,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isCommandPaletteOpen) return null;

  const runItem = (item: CommandItem | undefined) => {
    if (!item) return;
    setCommandPaletteOpen(false);
    item.onSelect();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCommandPaletteOpen(false);
      }}
    >
      <div className="orbit-float w-full max-w-2xl rounded-2xl border orbit-border-strong overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b orbit-border">
          <Search className="h-4 w-4 orbit-text-muted shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setCommandPaletteOpen(false);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runItem(items[activeIndex]);
              }
            }}
            placeholder="Type a command, task ID (CORE-101), project, or engineer..."
            className="w-full bg-transparent text-sm orbit-text-primary placeholder:orbit-text-muted focus:outline-none"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border orbit-border orbit-text-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs orbit-text-muted">
              No matching tasks, projects, or commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            items.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => runItem(item)}
                  className={`w-full rounded-xl px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    selected ? 'bg-indigo-500/18 orbit-text-primary' : 'orbit-text-secondary'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0 w-5 flex justify-center">
                      {item.icon ?? <ArrowRight className="h-3.5 w-3.5 orbit-text-muted" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium orbit-text-primary truncate">{item.title}</div>
                      {item.subtitle && (
                        <div className="text-[11px] orbit-text-muted truncate">{item.subtitle}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.meta}
                    <span className="text-[10px] font-mono uppercase orbit-text-muted px-1.5 py-0.5 rounded orbit-elevated">
                      {item.group}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t orbit-border flex items-center justify-between text-[11px] orbit-text-muted">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <span className="font-mono">{items.length} results</span>
        </div>
      </div>
    </div>
  );
};
