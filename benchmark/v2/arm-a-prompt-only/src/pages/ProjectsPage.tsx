import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, FolderKanban, LayoutGrid, List, Plus, Search } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import { ProjectHealth, ProjectStatus } from '../types/orbit';
import {
  PROJECT_HEALTH_META,
  PROJECT_STATUS_META,
  computeProjectMetrics,
  formatShortDate,
} from '../utils/calculations';
import { Avatar, Button, EmptyState, LabelPill, ProgressBar } from '../components/ui/Primitives';

export const ProjectsPage: React.FC = () => {
  const {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceLabels,
    openProject,
    setProjectModalOpen,
  } = useOrbit();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [healthFilter, setHealthFilter] = useState<ProjectHealth | 'all'>('all');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  const labelColorMap = new Map(workspaceLabels.map((l) => [l.name, l.color]));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaceProjects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (healthFilter !== 'all' && p.health !== healthFilter) return false;
      if (q) {
        const hay = `${p.code} ${p.name} ${p.description} ${p.labels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workspaceProjects, search, statusFilter, healthFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold orbit-text-primary">
            Projects &amp; Milestones{' '}
            <span className="font-mono text-sm font-normal orbit-text-muted">({filtered.length})</span>
          </h2>
          <p className="text-xs orbit-text-secondary">
            Track engineering initiatives, delivery health, and milestone completion in {activeWorkspace.name}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="orbit-elevated rounded-xl p-1 border orbit-border inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid layout"
              className={`h-7 w-7 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                layout === 'grid' ? 'bg-indigo-600 text-white' : 'orbit-text-secondary'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List layout"
              className={`h-7 w-7 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                layout === 'list' ? 'bg-indigo-600 text-white' : 'orbit-text-secondary'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => setProjectModalOpen(true)}
          >
            New Project
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="orbit-surface rounded-2xl p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-3.5 w-3.5 orbit-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name, code, or domain..."
            className="w-full h-8 rounded-lg orbit-elevated border orbit-border pl-8 pr-3 text-xs orbit-text-primary focus:outline-none focus:border-indigo-500"
          />
        </div>
        <select
          aria-label="Filter by project status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | 'all')}
          className="h-8 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
        >
          <option value="all">All Statuses</option>
          {Object.entries(PROJECT_STATUS_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by project health"
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value as ProjectHealth | 'all')}
          className="h-8 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
        >
          <option value="all">All Health</option>
          {Object.entries(PROJECT_HEALTH_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects match your filters"
          description="Create a new engineering initiative or adjust your search criteria."
          action={
            <Button variant="primary" onClick={() => setProjectModalOpen(true)}>
              New Project
            </Button>
          }
        />
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((proj) => {
            const metrics = computeProjectMetrics(proj, state.tasks, state.milestones);
            const hm = PROJECT_HEALTH_META[proj.health];
            const lead = state.members.find((m) => m.id === proj.leadId);
            const projMilestones = state.milestones.filter((ms) => ms.projectId === proj.id);

            return (
              <article
                key={proj.id}
                onClick={() => openProject(proj.id)}
                className="orbit-surface rounded-2xl p-5 space-y-4 hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded orbit-elevated text-cyan-400">
                        {proj.code}
                      </span>
                      <span className="text-[11px] font-mono orbit-text-muted capitalize">
                        {PROJECT_STATUS_META[proj.status].label}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${hm.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${hm.dotClass}`} />
                      {hm.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold orbit-text-primary">{proj.name}</h3>
                    <p className="text-xs orbit-text-secondary mt-1 line-clamp-2 leading-relaxed">
                      {proj.description}
                    </p>
                  </div>

                  {proj.labels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {proj.labels.map((l) => (
                        <LabelPill key={l} name={l} color={labelColorMap.get(l) ?? 'slate'} />
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t orbit-border">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="orbit-text-secondary">
                        {metrics.doneTasks}/{metrics.totalTasks} tasks · {metrics.donePoints}/{metrics.totalPoints} pts
                      </span>
                      <span className="font-mono font-semibold orbit-text-primary">{metrics.progressPct}%</span>
                    </div>
                    <ProgressBar
                      value={metrics.progressPct}
                      tone={proj.health === 'at_risk' ? 'amber' : proj.health === 'off_track' ? 'rose' : 'indigo'}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] orbit-text-muted">
                    <div className="flex items-center gap-2">
                      <Avatar member={lead} size="xs" />
                      <span className="orbit-text-secondary">{lead?.name.split(' ')[0]}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        {metrics.completedMilestones}/{projMilestones.length}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatShortDate(proj.targetDate)}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="orbit-surface rounded-2xl overflow-hidden divide-y orbit-border">
          {filtered.map((proj) => {
            const metrics = computeProjectMetrics(proj, state.tasks, state.milestones);
            const hm = PROJECT_HEALTH_META[proj.health];
            const lead = state.members.find((m) => m.id === proj.leadId);
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => openProject(proj.id)}
                className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-left orbit-hover cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-[240px] flex-1">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded orbit-elevated text-cyan-400">
                    {proj.code}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold orbit-text-primary truncate">{proj.name}</div>
                    <div className="text-xs orbit-text-muted truncate">{proj.description}</div>
                  </div>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${hm.badgeClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${hm.dotClass}`} />
                    {hm.label}
                  </span>
                  <div className="w-32 space-y-1">
                    <div className="flex justify-between text-[10.5px] font-mono orbit-text-muted">
                      <span>{metrics.doneTasks}/{metrics.totalTasks} tasks</span>
                      <span>{metrics.progressPct}%</span>
                    </div>
                    <ProgressBar value={metrics.progressPct} />
                  </div>
                  <Avatar member={lead} size="sm" />
                  <span className="font-mono text-xs orbit-text-muted w-16 text-right">
                    {formatShortDate(proj.targetDate)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
