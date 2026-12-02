import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Check,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  FolderKanban,
  GanttChart,
  Layers,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { ViewId } from '../../types/orbit';
import { OrbitLogo, ProgressBar } from '../ui/Primitives';

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: React.FC<{ className?: string }>; shortcut: string }> = [
  { id: 'command-center', label: 'Command Center', icon: Compass, shortcut: '1' },
  { id: 'tasks', label: 'Engineering Tasks', icon: Layers, shortcut: '2' },
  { id: 'projects', label: 'Projects & Milestones', icon: FolderKanban, shortcut: '3' },
  { id: 'roadmap', label: 'Roadmap', icon: GanttChart, shortcut: '4' },
  { id: 'workload', label: 'Team Workload', icon: Users, shortcut: '5' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, shortcut: '6' },
  { id: 'activity', label: 'Activity & Inbox', icon: Activity, shortcut: '7' },
  { id: 'settings', label: 'Settings', icon: Settings, shortcut: '8' },
];

const ACCENT_BADGE: Record<string, string> = {
  indigo: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
  cyan: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  emerald: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  amber: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  violet: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
};

export const Sidebar: React.FC<{
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}> = ({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) => {
  const {
    state,
    activeWorkspace,
    workspaceTasks,
    workspaceCycles,
    unreadNotificationsCount,
    activeView,
    setActiveView,
    switchWorkspace,
    setWorkspaceModalOpen,
  } = useOrbit();

  const [wsOpen, setWsOpen] = useState(false);

  const activeCycle = workspaceCycles.find((c) => c.status === 'active') ?? workspaceCycles[0];
  const cycleTasks = activeCycle ? workspaceTasks.filter((t) => t.cycleId === activeCycle.id) : workspaceTasks;
  const donePts = cycleTasks.filter((t) => t.status === 'done').reduce((s, t) => s + t.storyPoints, 0);
  const totalPts = Math.max(1, cycleTasks.reduce((s, t) => s + t.storyPoints, 0));
  const cyclePct = Math.round((donePts / totalPts) * 100);

  const renderContent = (isMobile: boolean) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full orbit-surface border-r orbit-border select-none">
        {/* Brand Header */}
        <div className={`h-14 flex items-center border-b orbit-border px-3.5 ${isCompact ? 'justify-center' : 'justify-between'}`}>
          <button
            type="button"
            onClick={() => {
              setActiveView('command-center');
              if (isMobile) onCloseMobile();
            }}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <OrbitLogo size={28} />
            {!isCompact && (
              <div className="text-left leading-none">
                <span className="text-sm font-bold tracking-tight orbit-text-primary">ORBIT</span>
                <span className="block text-[10px] font-mono uppercase tracking-widest orbit-text-muted mt-0.5">
                  EngOps OS
                </span>
              </div>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="h-7 w-7 rounded-lg inline-flex items-center justify-center orbit-text-secondary orbit-hover cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="h-7 w-7 rounded-lg inline-flex items-center justify-center orbit-text-muted hover:orbit-text-primary orbit-hover cursor-pointer"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Workspace Switcher */}
        <div className="p-2.5 relative">
          <button
            type="button"
            onClick={() => setWsOpen((v) => !v)}
            aria-expanded={wsOpen}
            className={`w-full rounded-xl orbit-elevated border orbit-border px-2.5 py-2 flex items-center gap-2.5 transition-colors hover:brightness-110 cursor-pointer ${
              isCompact ? 'justify-center px-1.5' : 'justify-between'
            }`}
            title={activeWorkspace.name}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`h-6 w-6 rounded-md border text-[10px] font-mono font-bold inline-flex items-center justify-center shrink-0 ${
                  ACCENT_BADGE[activeWorkspace.accent] ?? ACCENT_BADGE.indigo
                }`}
              >
                {activeWorkspace.key.slice(0, 3)}
              </span>
              {!isCompact && (
                <div className="min-w-0 text-left">
                  <div className="text-xs font-semibold orbit-text-primary truncate">{activeWorkspace.name}</div>
                  <div className="text-[10px] font-mono orbit-text-muted">{activeWorkspace.key} · {workspaceTasks.length} issues</div>
                </div>
              )}
            </div>
            {!isCompact && <ChevronDown className="h-3.5 w-3.5 orbit-text-muted shrink-0" />}
          </button>

          {wsOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setWsOpen(false)} />
              <div className="orbit-float absolute left-2.5 right-2.5 top-[calc(100%-2px)] z-40 rounded-xl border orbit-border-strong p-1.5 min-w-[220px]">
                <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider orbit-text-muted">
                  Workspaces
                </div>
                <div className="space-y-0.5 max-h-56 overflow-y-auto">
                  {state.workspaces.map((ws) => {
                    const selected = ws.id === activeWorkspace.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          switchWorkspace(ws.id);
                          setWsOpen(false);
                        }}
                        className={`w-full rounded-lg px-2 py-1.5 flex items-center justify-between gap-2 text-left text-xs cursor-pointer transition-colors ${
                          selected ? 'bg-indigo-500/15 orbit-text-primary' : 'orbit-text-secondary orbit-hover'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`h-5 w-5 rounded border text-[9px] font-mono font-bold inline-flex items-center justify-center shrink-0 ${
                              ACCENT_BADGE[ws.accent] ?? ACCENT_BADGE.indigo
                            }`}
                          >
                            {ws.key.slice(0, 2)}
                          </span>
                          <span className="truncate font-medium">{ws.name}</span>
                        </div>
                        {selected && <Check className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1 pt-1 border-t orbit-border">
                  <button
                    type="button"
                    onClick={() => {
                      setWsOpen(false);
                      setWorkspaceModalOpen(true);
                    }}
                    className="w-full rounded-lg px-2 py-1.5 flex items-center gap-2 text-xs font-medium text-indigo-400 orbit-hover cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Workspace
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-1 space-y-0.5" aria-label="Primary navigation">
          {!isCompact && (
            <div className="px-2 pb-1 pt-1 text-[10px] font-mono uppercase tracking-wider orbit-text-muted">
              Operations
            </div>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const showUnread = item.id === 'activity' && unreadNotificationsCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  if (isMobile) onCloseMobile();
                }}
                title={isCompact ? item.label : undefined}
                className={`w-full rounded-lg px-2.5 py-2 flex items-center gap-2.5 text-xs font-medium transition-all cursor-pointer ${
                  isCompact ? 'justify-center px-0' : 'justify-between'
                } ${
                  isActive
                    ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25'
                    : 'orbit-text-secondary hover:orbit-text-primary orbit-hover border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-400' : ''}`} />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </div>
                {!isCompact && showUnread && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-400 font-mono text-[10px] font-semibold">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Cycle Telemetry Card */}
        {!isCompact && activeCycle && (
          <div className="p-2.5 border-t orbit-border">
            <div className="orbit-elevated rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                  Active Cycle
                </span>
                <span className="text-[10px] font-mono orbit-text-muted">{cyclePct}%</span>
              </div>
              <div className="text-xs font-medium orbit-text-primary truncate" title={activeCycle.name}>
                {activeCycle.name}
              </div>
              <ProgressBar value={cyclePct} tone="cyan" />
              <div className="flex items-center justify-between text-[10px] font-mono orbit-text-muted">
                <span>{donePts}/{totalPts} pts shipped</span>
                <span>{activeCycle.endDate.slice(5)}</span>
              </div>
            </div>
          </div>
        )}

        {isCompact && !isMobile && (
          <div className="p-2.5 border-t orbit-border flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="h-8 w-8 rounded-lg inline-flex items-center justify-center orbit-text-muted hover:orbit-text-primary orbit-hover cursor-pointer"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Tablet permanent rail */}
      <aside
        className={`hidden md:block shrink-0 h-screen sticky top-0 transition-all duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-black/60 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="w-[264px] h-full">{renderContent(true)}</aside>
        </div>
      )}
    </>
  );
};
