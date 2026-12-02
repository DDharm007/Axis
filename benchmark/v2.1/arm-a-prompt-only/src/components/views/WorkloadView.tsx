import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, Gauge, UserCheck, Users } from 'lucide-react';
import { useOrbit, type MemberPresence } from '../../store/OrbitContext';
import { computeMemberWorkloads, STATUS_META } from '../../utils/calculations';
import { MemberAvatar, PriorityBadge, StatusBadge } from '../ui/Badges';

export function WorkloadView({ onOpenTaskDetail }: { onOpenTaskDetail: (taskId: string) => void }) {
  const {
    state,
    activeWorkspace,
    workspaceTasks,
    workspaceMembers,
    updateTask,
    updateMember,
    pushToast,
  } = useOrbit();

  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(
    workspaceMembers[0]?.id ?? null,
  );

  const workloads = useMemo(
    () => computeMemberWorkloads(activeWorkspace, state.members, state.tasks),
    [activeWorkspace, state.members, state.tasks],
  );

  const unassignedTasks = useMemo(
    () => workspaceTasks.filter((t) => !t.assigneeId && t.status !== 'done'),
    [workspaceTasks],
  );

  const totalCapacity = workloads.reduce((s, w) => s + w.member.capacityPoints, 0);
  const totalAssigned = workloads.reduce((s, w) => s + w.assignedPoints, 0);
  const overallUtilPct = totalCapacity > 0 ? Math.round((totalAssigned / totalCapacity) * 100) : 0;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Team Workload &amp; Capacity
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Balance story point load, monitor WIP limits ({activeWorkspace.wipLimitPerMember} active items/engineer), and triage unassigned work.
        </p>
      </div>

      {/* Summary Strip */}
      <section aria-label="Capacity summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Workspace Load</span>
            <Gauge className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {overallUtilPct}%
            </span>
            <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
              {totalAssigned}/{totalCapacity} pts allocated
            </span>
          </div>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Active Engineers</span>
            <Users className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {workloads.filter((w) => w.member.presence !== 'ooo').length}/{workloads.length}
            </span>
            <span className="text-xs text-[var(--text-muted)]">available this cycle</span>
          </div>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Unassigned Queue</span>
            <UserCheck className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
              {unassignedTasks.length}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              tasks awaiting owner
            </span>
          </div>
        </div>
      </section>

      {/* Main Split: Engineer Capacity List + Unassigned Queue */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section
          aria-label="Engineer workload breakdown"
          className="space-y-3 xl:col-span-2"
        >
          {workloads.map((w) => {
            const expanded = expandedMemberId === w.member.id;
            const barColor =
              w.utilizationPct > 100
                ? '#EF4444'
                : w.utilizationPct > 85
                  ? '#F59E0B'
                  : '#6366F1';

            return (
              <div
                key={w.member.id}
                className="rounded-2xl border p-4 transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor:
                    w.overloaded || w.overWipLimit
                      ? 'rgba(245, 158, 11, 0.45)'
                      : 'var(--border-subtle)',
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMemberId(expanded ? null : w.member.id)
                      }
                      aria-expanded={expanded}
                      aria-label={`Toggle tasks for ${w.member.name}`}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    >
                      {expanded ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    <MemberAvatar member={w.member} size="md" showPresence />

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {w.member.name}
                        </span>
                        <span className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                          {w.member.squad}
                        </span>
                        {(w.overloaded || w.overWipLimit) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            {w.overloaded ? 'Over Capacity' : 'Over WIP'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {w.member.role} · {w.member.timezone}
                      </div>
                    </div>
                  </div>

                  {/* Presence & Capacity Controls */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label={`Availability for ${w.member.name}`}
                      value={w.member.presence}
                      onChange={(e) =>
                        updateMember(w.member.id, {
                          presence: e.target.value as MemberPresence,
                        })
                      }
                      className="rounded-lg border px-2 py-1 text-xs text-[var(--text-primary)]"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <option value="online">Online</option>
                      <option value="focus">Deep Focus</option>
                      <option value="ooo">OOO</option>
                    </select>

                    <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span>Cap</span>
                      <input
                        type="number"
                        min={4}
                        max={40}
                        aria-label={`Capacity points for ${w.member.name}`}
                        value={w.member.capacityPoints}
                        onChange={(e) =>
                          updateMember(w.member.id, {
                            capacityPoints: Math.max(4, Math.min(40, Number(e.target.value) || 4)),
                          })
                        }
                        className="w-14 rounded-lg border px-2 py-1 font-mono-tech text-xs text-[var(--text-primary)]"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* Utilization Bar */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {w.activeTasks.length} active tasks · {w.wipCount} in progress/review ·{' '}
                      {w.completedPoints} pts shipped
                    </span>
                    <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                      {w.assignedPoints}/{w.member.capacityPoints} pts ({w.utilizationPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, w.utilizationPct)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>

                {/* Expanded Task List with Live Reassignment */}
                {expanded && (
                  <div className="mt-4 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    {w.activeTasks.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        No open tasks currently assigned.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {w.activeTasks.map((task) => (
                          <li
                            key={task.id}
                            className="flex flex-col gap-2 rounded-xl border px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenTaskDetail(task.id)}
                                  className="font-mono-tech text-xs font-semibold text-[var(--accent)] hover:underline"
                                >
                                  {task.key}
                                </button>
                                <StatusBadge status={task.status} compact />
                                <PriorityBadge priority={task.priority} />
                                <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                                  {task.estimatePoints}p
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenTaskDetail(task.id)}
                                className="mt-0.5 block truncate text-left text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                              >
                                {task.title}
                              </button>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <select
                                aria-label={`Reassign ${task.key}`}
                                value={task.assigneeId ?? ''}
                                onChange={(e) => {
                                  const nextId = e.target.value || undefined;
                                  updateTask(task.id, { assigneeId: nextId });
                                  const nextMem = workspaceMembers.find((m) => m.id === nextId);
                                  pushToast({
                                    title: `Reassigned ${task.key}`,
                                    description: nextMem ? `Assigned to ${nextMem.name}` : 'Moved to Unassigned',
                                    tone: 'info',
                                  });
                                }}
                                className="rounded-lg border px-2 py-1 text-xs text-[var(--text-primary)]"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-subtle)',
                                }}
                              >
                                <option value="">Unassigned</option>
                                {workspaceMembers.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Unassigned Tasks Triage Panel */}
        <section
          aria-label="Unassigned tasks queue"
          className="h-fit rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Unassigned Triage ({unassignedTasks.length})
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Assign open backlog or incoming tasks to rebalance squad load.
          </p>

          <ul className="mt-4 space-y-2.5">
            {unassignedTasks.length === 0 ? (
              <li
                className="rounded-xl border border-dashed p-6 text-center text-xs text-[var(--text-muted)]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                All open tasks in {activeWorkspace.name} have an assigned owner.
              </li>
            ) : (
              unassignedTasks.map((task) => (
                <li
                  key={task.id}
                  className="space-y-2 rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTaskDetail(task.id)}
                      className="font-mono-tech text-xs font-semibold text-[var(--accent)] hover:underline"
                    >
                      {task.key}
                    </button>
                    <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                      {task.estimatePoints} pts · {STATUS_META[task.status].shortLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTaskDetail(task.id)}
                    className="block text-left text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                  >
                    {task.title}
                  </button>
                  <select
                    aria-label={`Assign owner for ${task.key}`}
                    defaultValue=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      updateTask(task.id, { assigneeId: e.target.value });
                      const mem = workspaceMembers.find((m) => m.id === e.target.value);
                      pushToast({
                        title: `Assigned ${task.key}`,
                        description: mem ? `Owned by ${mem.name}` : undefined,
                        tone: 'success',
                      });
                    }}
                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <option value="" disabled>
                      Assign to engineer...
                    </option>
                    {workspaceMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.squad})
                      </option>
                    ))}
                  </select>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
