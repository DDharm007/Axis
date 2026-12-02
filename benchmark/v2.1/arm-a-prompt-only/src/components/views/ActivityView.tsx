import { useMemo, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { ActivityCategory } from '../../types/orbit';
import { formatRelativeTime } from '../../utils/calculations';
import { MemberAvatar } from '../ui/Badges';
import { EmptyState } from '../ui/EmptyState';

interface ActivityViewProps {
  onOpenTaskDetail: (taskId: string) => void;
  onSelectProject: (projectId: string) => void;
}

const CATEGORY_LABELS: Record<'all' | ActivityCategory, string> = {
  all: 'All Events',
  status_changed: 'Status Changes',
  task_created: 'Tasks Created',
  task_updated: 'Tasks Updated',
  task_deleted: 'Tasks Deleted',
  priority_changed: 'Priority Changes',
  comment_added: 'Comments',
  project_created: 'Projects Created',
  project_updated: 'Projects Updated',
  milestone_completed: 'Milestones',
  deployment: 'Deployments',
};

export function ActivityView({ onOpenTaskDetail, onSelectProject }: ActivityViewProps) {
  const { state, activeWorkspace, workspaceActivities, workspaceMembers } = useOrbit();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ActivityCategory>('all');
  const [actorFilter, setActorFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspaceActivities.filter((ev) => {
      if (category !== 'all' && ev.category !== category) return false;
      if (actorFilter !== 'all' && ev.actorId !== actorFilter) return false;
      if (q) {
        const hit =
          ev.summary.toLowerCase().includes(q) ||
          (ev.detail && ev.detail.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [workspaceActivities, category, actorFilter, query]);

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Activity &amp; Audit Feed
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Chronological engineering audit trail for {activeWorkspace.name} ({filtered.length} events).
        </p>
      </div>

      {/* Filters */}
      <div
        role="search"
        aria-label="Filter activity events"
        className="flex flex-wrap items-center gap-2.5 rounded-xl border p-3"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search activity summary or details..."
            aria-label="Search activity feed"
            className="w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          />
        </div>

        <select
          aria-label="Filter by event category"
          value={category}
          onChange={(e) => setCategory(e.target.value as 'all' | ActivityCategory)}
          className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by team member"
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <option value="all">All Engineers</option>
          {workspaceMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No matching activity events"
          description="Try clearing your filters or perform a task or project action to generate live audit events."
          actionLabel="Clear Filters"
          onAction={() => {
            setQuery('');
            setCategory('all');
            setActorFilter('all');
          }}
        />
      ) : (
        <section
          aria-label="Activity timeline"
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <ol className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {filtered.map((ev) => {
              const actor = state.members.find((m) => m.id === ev.actorId);
              const taskExists =
                ev.entityType === 'task' && state.tasks.some((t) => t.id === ev.entityId);
              const projExists =
                ev.entityType === 'project' && state.projects.some((p) => p.id === ev.entityId);

              return (
                <li
                  key={ev.id}
                  className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <MemberAvatar member={actor} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {actor?.name ?? 'System'}
                        </span>{' '}
                        {ev.summary}
                      </p>
                      {ev.detail && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">{ev.detail}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 pl-10 sm:pl-0">
                    <span className="rounded-md px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                      {CATEGORY_LABELS[ev.category]}
                    </span>
                    {taskExists && (
                      <button
                        type="button"
                        onClick={() => onOpenTaskDetail(ev.entityId)}
                        className="text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        Inspect Task
                      </button>
                    )}
                    {projExists && (
                      <button
                        type="button"
                        onClick={() => onSelectProject(ev.entityId)}
                        className="text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        Open Project
                      </button>
                    )}
                    <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                      {formatRelativeTime(ev.createdAt)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
