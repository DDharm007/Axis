import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckSquare,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { NavRoute, TaskViewMode } from '../../types/orbit';
import { PriorityBadge, StatusBadge } from '../ui/Badges';

interface CommandItem {
  id: string;
  group: 'Actions' | 'Navigate' | 'Tasks' | 'Projects' | 'Workspaces';
  title: string;
  subtitle?: string;
  shortcut?: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: NavRoute, taskMode?: TaskViewMode) => void;
  onOpenCreateTask: () => void;
  onOpenCreateProject: () => void;
  onOpenTaskDetail: (taskId: string) => void;
  onSelectProject: (projectId: string) => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  onNavigate,
  onOpenCreateTask,
  onOpenCreateProject,
  onOpenTaskDetail,
  onSelectProject,
}: CommandPaletteModalProps) {
  const {
    state,
    workspaceTasks,
    workspaceProjects,
    switchWorkspace,
    setTheme,
  } = useOrbit();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery('');
      setActiveIndex(0);
      dialog.showModal();
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const actions: CommandItem[] = [
      {
        id: 'act-new-task',
        group: 'Actions',
        title: 'Create New Engineering Task',
        subtitle: 'Open task creation dialog',
        shortcut: 'C',
        icon: <Plus className="h-4 w-4 text-indigo-400" aria-hidden="true" />,
        onSelect: () => {
          onClose();
          onOpenCreateTask();
        },
      },
      {
        id: 'act-new-proj',
        group: 'Actions',
        title: 'Create New Project',
        subtitle: 'Initialize a tracked engineering initiative',
        icon: <FolderKanban className="h-4 w-4 text-cyan-400" aria-hidden="true" />,
        onSelect: () => {
          onClose();
          onOpenCreateProject();
        },
      },
      {
        id: 'act-toggle-theme',
        group: 'Actions',
        title: `Switch to ${state.preferences.theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        subtitle: 'Update interface color scheme',
        icon:
          state.preferences.theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          ),
        onSelect: () => {
          setTheme(state.preferences.theme === 'dark' ? 'light' : 'dark');
          onClose();
        },
      },
    ];

    const navItems: CommandItem[] = [
      {
        id: 'nav-cmd',
        group: 'Navigate',
        title: 'Command Center',
        subtitle: 'Operational overview & sprint telemetry',
        shortcut: 'G 1',
        icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('command-center');
          onClose();
        },
      },
      {
        id: 'nav-board',
        group: 'Navigate',
        title: 'Engineering Tasks — Kanban Board',
        subtitle: 'Drag & triage tasks across workflow columns',
        shortcut: 'G 2',
        icon: <CheckSquare className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('tasks', 'board');
          onClose();
        },
      },
      {
        id: 'nav-table',
        group: 'Navigate',
        title: 'Engineering Tasks — Table View',
        subtitle: 'Sortable grid with bulk operations',
        icon: <CheckSquare className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('tasks', 'table');
          onClose();
        },
      },
      {
        id: 'nav-roadmap',
        group: 'Navigate',
        title: 'Engineering Tasks — Roadmap Timeline',
        subtitle: 'Schedule & milestone timeline',
        icon: <CheckSquare className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('tasks', 'roadmap');
          onClose();
        },
      },
      {
        id: 'nav-projects',
        group: 'Navigate',
        title: 'Projects & Milestones',
        subtitle: 'Initiative portfolio and milestone tracking',
        shortcut: 'G 3',
        icon: <FolderKanban className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('projects');
          onClose();
        },
      },
      {
        id: 'nav-workload',
        group: 'Navigate',
        title: 'Team Workload & Capacity',
        subtitle: 'Engineer utilization and rebalancing',
        shortcut: 'G 4',
        icon: <Users className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('workload');
          onClose();
        },
      },
      {
        id: 'nav-analytics',
        group: 'Navigate',
        title: 'Engineering Analytics',
        subtitle: 'Throughput, cycle time & delivery metrics',
        shortcut: 'G 5',
        icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('analytics');
          onClose();
        },
      },
      {
        id: 'nav-activity',
        group: 'Navigate',
        title: 'Activity & Audit Feed',
        subtitle: 'Workspace events and deployment log',
        shortcut: 'G 6',
        icon: <Activity className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('activity');
          onClose();
        },
      },
      {
        id: 'nav-settings',
        group: 'Navigate',
        title: 'Workspace Settings',
        subtitle: 'Workflow rules, integrations & preferences',
        shortcut: 'G 7',
        icon: <Settings className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          onNavigate('settings');
          onClose();
        },
      },
    ];

    const projectItems: CommandItem[] = workspaceProjects.map((p) => ({
      id: `proj-${p.id}`,
      group: 'Projects',
      title: `${p.key} · ${p.name}`,
      subtitle: p.description,
      icon: (
        <span
          className="h-3 w-3 rounded-sm"
          style={{ backgroundColor: p.color }}
          aria-hidden="true"
        />
      ),
      onSelect: () => {
        onSelectProject(p.id);
        onClose();
      },
    }));

    const taskItems: CommandItem[] = workspaceTasks.map((t) => ({
      id: `task-${t.id}`,
      group: 'Tasks',
      title: `${t.key} · ${t.title}`,
      subtitle: t.labels.join(', '),
      icon: <CheckSquare className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />,
      badge: (
        <div className="flex items-center gap-1.5">
          <PriorityBadge priority={t.priority} />
          <StatusBadge status={t.status} compact />
        </div>
      ),
      onSelect: () => {
        onClose();
        onOpenTaskDetail(t.id);
      },
    }));

    const wsItems: CommandItem[] = state.workspaces.map((w) => ({
      id: `ws-${w.id}`,
      group: 'Workspaces',
      title: `Switch Workspace: ${w.name} (${w.key})`,
      subtitle: w.sprintName,
      icon: <Layers className="h-4 w-4" style={{ color: w.accentColor }} aria-hidden="true" />,
      onSelect: () => {
        switchWorkspace(w.id);
        onClose();
      },
    }));

    return [...actions, ...navItems, ...projectItems, ...taskItems, ...wsItems];
  }, [
    state.preferences.theme,
    state.workspaces,
    workspaceProjects,
    workspaceTasks,
    onClose,
    onNavigate,
    onOpenCreateProject,
    onOpenCreateTask,
    onOpenTaskDetail,
    onSelectProject,
    setTheme,
    switchWorkspace,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems.slice(0, 14);
    }
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
          item.group.toLowerCase().includes(q),
      )
      .slice(0, 16);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0,
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].onSelect();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Global Command Palette"
      className="orbit-dialog w-full overflow-hidden"
      onClose={() => onClose()}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="flex flex-col" onKeyDown={handleKeyDown}>
        <div
          className="flex items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, keys (EGW-141), projects, commands..."
            aria-label="Search commands and workspace items"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="rounded border px-1.5 py-0.5 text-[10px] font-mono-tech text-[var(--text-muted)]" style={{ borderColor: 'var(--border-strong)' }}>
            ESC
          </kbd>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2" role="listbox" aria-label="Command results">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">
              No matching commands, tasks, or projects for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, index) => {
              const isSelected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={item.onSelect}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors"
                  style={{
                    backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
                  }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="truncate text-xs text-[var(--text-muted)]">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.badge}
                    {item.shortcut && (
                      <kbd
                        className="hidden rounded border px-1.5 py-0.5 text-[10px] font-mono-tech text-[var(--text-muted)] sm:inline-block"
                        style={{ borderColor: 'var(--border-strong)' }}
                      >
                        {item.shortcut}
                      </kbd>
                    )}
                    <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {item.group}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-2 text-[11px] text-[var(--text-muted)]"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <span>Use ↑ ↓ to navigate, Enter to execute</span>
          <span className="font-mono-tech">ORBIT Command</span>
        </div>
      </div>
    </dialog>
  );
}
