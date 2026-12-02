import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  CalendarRange,
  CheckSquare,
  Columns3,
  Filter,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { EngineeringTask, TaskPriority, TaskStatus, TaskType, TaskViewMode } from '../../types/orbit';
import { formatShortDate, PRIORITY_META, STATUS_META } from '../../utils/calculations';
import { MemberAvatar, PriorityBadge, TypeBadge } from '../ui/Badges';
import { EmptyState } from '../ui/EmptyState';

interface TasksViewProps {
  viewMode: TaskViewMode;
  onChangeViewMode: (mode: TaskViewMode) => void;
  onOpenCreateTask: (status?: TaskStatus) => void;
  onOpenTaskDetail: (taskId: string) => void;
}

type SortField = 'priority' | 'dueDate' | 'status' | 'estimatePoints' | 'key';

const BOARD_COLUMNS: TaskStatus[] = [
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'blocked',
  'done',
];

export function TasksView({
  viewMode,
  onChangeViewMode,
  onOpenCreateTask,
  onOpenTaskDetail,
}: TasksViewProps) {
  const {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceMilestones,
    workspaceTasks,
    workspaceMembers,
    updateTask,
    bulkUpdateTasks,
    bulkDeleteTasks,
  } = useOrbit();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | TaskType>('all');
  const [sortField, setSortField] = useState<SortField>('priority');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workspaceTasks
      .filter((t) => {
        if (q) {
          const hit =
            t.key.toLowerCase().includes(q) ||
            t.title.toLowerCase().includes(q) ||
            t.labels.some((l) => l.toLowerCase().includes(q));
          if (!hit) return false;
        }
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;
        if (assigneeFilter === 'unassigned' && t.assigneeId) return false;
        if (
          assigneeFilter !== 'all' &&
          assigneeFilter !== 'unassigned' &&
          t.assigneeId !== assigneeFilter
        ) {
          return false;
        }
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        return true;
      })
      .slice()
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'priority') {
          cmp = PRIORITY_META[a.priority].weight - PRIORITY_META[b.priority].weight;
        } else if (sortField === 'status') {
          cmp = STATUS_META[a.status].order - STATUS_META[b.status].order;
        } else if (sortField === 'estimatePoints') {
          cmp = a.estimatePoints - b.estimatePoints;
        } else if (sortField === 'dueDate') {
          cmp = a.dueDate.localeCompare(b.dueDate);
        } else {
          cmp = a.key.localeCompare(b.key);
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [
    workspaceTasks,
    searchQuery,
    statusFilter,
    priorityFilter,
    projectFilter,
    assigneeFilter,
    typeFilter,
    sortField,
    sortDir,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    projectFilter !== 'all' ||
    assigneeFilter !== 'all' ||
    typeFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setProjectFilter('all');
    setAssigneeFilter('all');
    setTypeFilter('all');
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredTasks.length && filteredTasks.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTasks.map((t) => t.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSortHeader = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'dueDate' || field === 'key' ? 'asc' : 'desc');
    }
  };

  // Drag & Drop handlers for Kanban
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnColumn = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    setDragOverStatus(null);
    if (taskId) {
      updateTask(taskId, { status: targetStatus });
    }
  };

  // Roadmap date window calculation (35-day horizon centered around Dec 2026)
  const roadmapStart = new Date('2026-11-16T00:00:00Z');
  const roadmapDays = 42;
  const roadmapEnd = new Date(roadmapStart.getTime() + roadmapDays * 86400000);
  const todayOffsetPct =
    ((new Date('2026-12-02T00:00:00Z').getTime() - roadmapStart.getTime()) /
      (roadmapEnd.getTime() - roadmapStart.getTime())) *
    100;

  const computeBarStyle = (startStr: string, endStr: string) => {
    const startMs = Math.max(
      roadmapStart.getTime(),
      new Date(`${startStr}T00:00:00Z`).getTime(),
    );
    const endMs = Math.min(
      roadmapEnd.getTime(),
      Math.max(startMs + 86400000, new Date(`${endStr}T00:00:00Z`).getTime()),
    );
    const totalMs = roadmapEnd.getTime() - roadmapStart.getTime();
    const leftPct = Math.max(0, Math.min(96, ((startMs - roadmapStart.getTime()) / totalMs) * 100));
    const widthPct = Math.max(4, Math.min(100 - leftPct, ((endMs - startMs) / totalMs) * 100));
    return { left: `${leftPct}%`, width: `${widthPct}%` };
  };

  const roadmapWeeks = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(roadmapStart.getTime() + i * 7 * 86400000);
    return d.toISOString().slice(0, 10);
  });

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Header + View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Engineering Tasks
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {filteredTasks.length} of {workspaceTasks.length} issues shown in {activeWorkspace.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Task view mode"
            className="inline-flex rounded-xl border p-1"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            {(
              [
                { id: 'board', label: 'Board', icon: Columns3 },
                { id: 'table', label: 'Table', icon: Table2 },
                { id: 'roadmap', label: 'Roadmap', icon: CalendarRange },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeViewMode(tab.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--bg-active)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenCreateTask('todo')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Task
          </button>
        </div>
      </div>

      {/* Shared Search & Filter Bar */}
      <div
        role="search"
        aria-label="Filter engineering tasks"
        className="rounded-xl border p-3"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by key (EGW-141), title, or label..."
              aria-label="Search tasks"
              className="w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="all">All Projects</option>
            {workspaceProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TaskStatus)}
            className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="all">All Statuses</option>
            {BOARD_COLUMNS.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="all">All Priorities</option>
            <option value="urgent">P0 · Urgent</option>
            <option value="high">P1 · High</option>
            <option value="medium">P2 · Medium</option>
            <option value="low">P3 · Low</option>
          </select>

          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {workspaceMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by issue type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TaskType)}
            className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="all">All Types</option>
            <option value="feature">Feature</option>
            <option value="bug">Bug</option>
            <option value="chore">Chore</option>
            <option value="incident">Incident</option>
          </select>

          <select
            aria-label="Sort tasks"
            value={`${sortField}:${sortDir}`}
            onChange={(e) => {
              const [f, d] = e.target.value.split(':') as [SortField, 'asc' | 'desc'];
              setSortField(f);
              setSortDir(d);
            }}
            className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <option value="priority:desc">Sort: Highest Priority</option>
            <option value="dueDate:asc">Sort: Earliest Due</option>
            <option value="estimatePoints:desc">Sort: Most Points</option>
            <option value="key:asc">Sort: Key (A-Z)</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Bulk Action Bar (Table View) */}
      {viewMode === 'table' && selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk task actions"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5"
          style={{
            backgroundColor: 'var(--bg-active)',
            borderColor: 'var(--accent)',
          }}
        >
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {selectedIds.length} task{selectedIds.length === 1 ? '' : 's'} selected
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Bulk change status"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                bulkUpdateTasks(selectedIds, { status: e.target.value as TaskStatus });
                setSelectedIds([]);
                e.target.value = '';
              }}
              className="rounded-lg border px-2.5 py-1 text-xs text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            >
              <option value="" disabled>
                Move to status...
              </option>
              {BOARD_COLUMNS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>

            <select
              aria-label="Bulk change priority"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                bulkUpdateTasks(selectedIds, { priority: e.target.value as TaskPriority });
                setSelectedIds([]);
                e.target.value = '';
              }}
              className="rounded-lg border px-2.5 py-1 text-xs text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            >
              <option value="" disabled>
                Set priority...
              </option>
              <option value="urgent">P0 · Urgent</option>
              <option value="high">P1 · High</option>
              <option value="medium">P2 · Medium</option>
              <option value="low">P3 · Low</option>
            </select>

            {!confirmBulkDelete ? (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    bulkDeleteTasks(selectedIds);
                    setSelectedIds([]);
                    setConfirmBulkDelete(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Confirm Delete ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="rounded-lg border px-2 py-1 text-xs text-[var(--text-primary)]"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setConfirmBulkDelete(false);
              }}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Empty Filter State */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={Filter}
          title="No matching engineering tasks"
          description="Adjust your search query or filters, or create a new task in this workspace."
          actionLabel={hasActiveFilters ? 'Clear All Filters' : 'Create Task'}
          onAction={hasActiveFilters ? clearFilters : () => onOpenCreateTask('todo')}
        />
      ) : viewMode === 'board' ? (
        /* KANBAN BOARD */
        <section
          aria-label="Kanban workflow board"
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3"
        >
          {BOARD_COLUMNS.map((colStatus) => {
            const colTasks = filteredTasks.filter((t) => t.status === colStatus);
            const colPoints = colTasks.reduce((s, t) => s + t.estimatePoints, 0);
            const meta = STATUS_META[colStatus];
            const isOver = dragOverStatus === colStatus;

            return (
              <div
                key={colStatus}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStatus(colStatus);
                }}
                onDragLeave={() => setDragOverStatus(null)}
                onDrop={(e) => handleDropOnColumn(e, colStatus)}
                className="flex min-h-[420px] w-[290px] shrink-0 snap-start flex-col rounded-2xl border p-3 transition-colors"
                style={{
                  backgroundColor: isOver ? 'var(--bg-active)' : 'var(--bg-surface)',
                  borderColor: isOver ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              >
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                      {meta.label}
                    </h2>
                    <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                      {colPoints}p
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenCreateTask(colStatus)}
                      aria-label={`Add task to ${meta.label}`}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2.5">
                  {colTasks.map((task) => (
                    <KanbanCard
                      key={task.id}
                      task={task}
                      project={workspaceProjects.find((p) => p.id === task.projectId)}
                      assignee={state.members.find((m) => m.id === task.assigneeId)}
                      onDragStart={handleDragStart}
                      onOpenDetail={onOpenTaskDetail}
                      onChangeStatus={(next) => updateTask(task.id, { status: next })}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      ) : viewMode === 'table' ? (
        /* ENGINEERING TABLE */
        <section
          aria-label="Engineering tasks table"
          className="rounded-2xl border"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div tabIndex={0} role="region" aria-label="Tasks data grid" className="orbit-table-region p-2 sm:p-4">
            <table className="orbit-responsive-table w-full border-collapse text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs uppercase tracking-wider text-[var(--text-muted)]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <th scope="col" className="w-10 py-2.5 pl-2">
                    <input
                      type="checkbox"
                      aria-label="Select all visible tasks"
                      checked={
                        filteredTasks.length > 0 && selectedIds.length === filteredTasks.length
                      }
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded"
                    />
                  </th>
                  <th scope="col" className="py-2.5 px-2 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSortHeader('key')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      Key
                      <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-2 font-medium">Title &amp; Labels</th>
                  <th scope="col" className="py-2.5 px-2 font-medium">Project</th>
                  <th scope="col" className="py-2.5 px-2 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSortHeader('status')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      Status
                      <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-2 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSortHeader('priority')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      Priority
                      <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-2 font-medium">Assignee</th>
                  <th scope="col" className="py-2.5 px-2 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSortHeader('estimatePoints')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      Pts
                      <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-2 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSortHeader('dueDate')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      Due
                      <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {filteredTasks.map((task) => {
                  const proj = workspaceProjects.find((p) => p.id === task.projectId);
                  const assignee = state.members.find((m) => m.id === task.assigneeId);
                  const checked = selectedIds.includes(task.id);
                  return (
                    <tr
                      key={task.id}
                      className="transition-colors hover:bg-[var(--bg-hover)]"
                      style={{ backgroundColor: checked ? 'var(--bg-active)' : undefined }}
                    >
                      <td data-label="Select" className="py-2.5 pl-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${task.key}`}
                          checked={checked}
                          onChange={() => toggleSelectOne(task.id)}
                          className="h-4 w-4 rounded"
                        />
                      </td>
                      <td data-label="Key" className="py-2.5 px-2 font-mono-tech text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => onOpenTaskDetail(task.id)}
                          className="text-[var(--accent)] hover:underline"
                        >
                          {task.key}
                        </button>
                      </td>
                      <td data-label="Title" className="max-w-[320px] py-2.5 px-2">
                        <button
                          type="button"
                          onClick={() => onOpenTaskDetail(task.id)}
                          className="block truncate text-left text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                        >
                          {task.title}
                        </button>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <TypeBadge type={task.type} />
                          {task.labels.slice(0, 2).map((lbl) => (
                            <span
                              key={lbl}
                              className="rounded px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
                              style={{ backgroundColor: 'var(--bg-elevated)' }}
                            >
                              {lbl}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td data-label="Project" className="py-2.5 px-2 text-xs text-[var(--text-secondary)]">
                        {proj ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: proj.color }}
                              aria-hidden="true"
                            />
                            {proj.key}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td data-label="Status" className="py-2.5 px-2">
                        <select
                          aria-label={`Status for ${task.key}`}
                          value={task.status}
                          onChange={(e) =>
                            updateTask(task.id, { status: e.target.value as TaskStatus })
                          }
                          className="rounded-md border px-2 py-1 text-xs font-medium text-[var(--text-primary)]"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          {BOARD_COLUMNS.map((s) => (
                            <option key={s} value={s}>
                              {STATUS_META[s].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Priority" className="py-2.5 px-2">
                        <select
                          aria-label={`Priority for ${task.key}`}
                          value={task.priority}
                          onChange={(e) =>
                            updateTask(task.id, { priority: e.target.value as TaskPriority })
                          }
                          className="rounded-md border px-2 py-1 text-xs font-medium text-[var(--text-primary)]"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <option value="urgent">P0 · Urgent</option>
                          <option value="high">P1 · High</option>
                          <option value="medium">P2 · Medium</option>
                          <option value="low">P3 · Low</option>
                        </select>
                      </td>
                      <td data-label="Assignee" className="py-2.5 px-2">
                        <div className="flex items-center gap-2">
                          <MemberAvatar member={assignee} size="xs" />
                          <span className="truncate text-xs text-[var(--text-secondary)]">
                            {assignee?.name.split(' ')[0] ?? 'Unassigned'}
                          </span>
                        </div>
                      </td>
                      <td data-label="Points" className="py-2.5 px-2 font-mono-tech text-xs text-[var(--text-primary)]">
                        {task.estimatePoints}
                      </td>
                      <td data-label="Due" className="py-2.5 px-2 font-mono-tech text-xs text-[var(--text-secondary)]">
                        {formatShortDate(task.dueDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        /* ROADMAP / TIMELINE VIEW */
        <section
          aria-label="Engineering roadmap timeline"
          className="overflow-x-auto rounded-2xl border p-4 sm:p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="min-w-[760px]">
            {/* Timeline Header */}
            <div className="mb-3 grid grid-cols-12 items-center border-b pb-2 text-xs text-[var(--text-muted)]" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="col-span-4 font-semibold uppercase tracking-wider">
                Project / Initiative &amp; Tasks
              </div>
              <div className="col-span-8 grid grid-cols-6 font-mono-tech text-[11px]">
                {roadmapWeeks.map((wk) => (
                  <div key={wk} className="border-l pl-2" style={{ borderColor: 'var(--border-subtle)' }}>
                    {formatShortDate(wk)}
                  </div>
                ))}
              </div>
            </div>

            {/* Grouped by Project */}
            <div className="space-y-4">
              {workspaceProjects.map((proj) => {
                const projTasks = filteredTasks.filter((t) => t.projectId === proj.id);
                const projMilestones = workspaceMilestones.filter((m) => m.projectId === proj.id);
                if (projTasks.length === 0 && projectFilter !== 'all' && projectFilter !== proj.id) {
                  return null;
                }
                const projBar = computeBarStyle(proj.startDate, proj.targetDate);
                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border p-3"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {/* Project Header Track */}
                    <div className="grid grid-cols-12 items-center gap-2 pb-2">
                      <div className="col-span-4 flex items-center gap-2 pr-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-sm"
                          style={{ backgroundColor: proj.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                          {proj.key} · {proj.name}
                        </span>
                      </div>
                      <div className="relative col-span-8 h-6 rounded-md bg-[var(--bg-surface)]">
                        {/* Today marker */}
                        <div
                          className="absolute inset-y-0 z-10 w-0.5 bg-cyan-400"
                          style={{ left: `${todayOffsetPct}%` }}
                          title="Today (Dec 2)"
                        />
                        {/* Project span bar */}
                        <div
                          className="absolute top-1 h-4 rounded-md opacity-80"
                          style={{
                            ...projBar,
                            backgroundColor: proj.color,
                          }}
                          title={`${proj.name}: ${proj.startDate} → ${proj.targetDate}`}
                        />
                        {/* Milestone diamonds */}
                        {projMilestones.map((ms) => {
                          const msPos = computeBarStyle(ms.dueDate, ms.dueDate);
                          return (
                            <span
                              key={ms.id}
                              title={`Milestone: ${ms.title} (${ms.dueDate})`}
                              className="absolute top-1.5 z-20 h-3 w-3 rotate-45 border border-white"
                              style={{
                                left: msPos.left,
                                backgroundColor:
                                  ms.status === 'completed' ? '#10B981' : '#F59E0B',
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Linked Tasks Tracks */}
                    <div className="space-y-1.5 border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                      {projTasks.length === 0 ? (
                        <div className="text-xs text-[var(--text-muted)]">
                          No filtered tasks in this project.
                        </div>
                      ) : (
                        projTasks.map((task) => {
                          const bar = computeBarStyle(task.startDate, task.dueDate);
                          const statusColor = STATUS_META[task.status].color;
                          return (
                            <div key={task.id} className="grid grid-cols-12 items-center gap-2">
                              <div className="col-span-4 flex min-w-0 items-center gap-2 pr-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenTaskDetail(task.id)}
                                  className="shrink-0 font-mono-tech text-[11px] font-semibold text-[var(--accent)] hover:underline"
                                >
                                  {task.key}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenTaskDetail(task.id)}
                                  className="truncate text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                  {task.title}
                                </button>
                              </div>
                              <div className="relative col-span-8 h-5 rounded bg-[var(--bg-surface)]">
                                <div
                                  className="absolute inset-y-0 z-10 w-px bg-cyan-400/50"
                                  style={{ left: `${todayOffsetPct}%` }}
                                />
                                <button
                                  type="button"
                                  onClick={() => onOpenTaskDetail(task.id)}
                                  title={`${task.key}: ${task.startDate} → ${task.dueDate}`}
                                  className="absolute top-0.5 flex h-4 items-center overflow-hidden rounded px-1.5 text-[10px] font-medium text-slate-950 transition-opacity hover:opacity-90"
                                  style={{
                                    ...bar,
                                    backgroundColor: statusColor,
                                  }}
                                >
                                  <span className="truncate font-mono-tech font-semibold">
                                    {task.key}
                                  </span>
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function KanbanCard({
  task,
  project,
  assignee,
  onDragStart,
  onOpenDetail,
  onChangeStatus,
}: {
  task: EngineeringTask;
  project?: { key: string; name: string; color: string };
  assignee?: ReturnType<typeof useOrbit>['workspaceMembers'][number];
  onDragStart: (e: React.DragEvent, id: string) => void;
  onOpenDetail: (id: string) => void;
  onChangeStatus: (status: TaskStatus) => void;
}) {
  const checklistDone = task.checklist.filter((c) => c.done).length;

  return (
    <article
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      className="group cursor-grab rounded-xl border p-3 shadow-xs transition-all hover:border-[var(--border-strong)] active:cursor-grabbing"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenDetail(task.id)}
          className="font-mono-tech text-[11px] font-semibold text-[var(--accent)] hover:underline"
        >
          {task.key}
        </button>
        <PriorityBadge priority={task.priority} />
      </div>

      <button
        type="button"
        onClick={() => onOpenDetail(task.id)}
        className="mt-2 block text-left text-sm font-medium leading-snug text-[var(--text-primary)] hover:text-[var(--accent)]"
      >
        {task.title}
      </button>

      {task.labels.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {task.labels.slice(0, 3).map((lbl) => (
            <span
              key={lbl}
              className="rounded px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              {lbl}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <MemberAvatar member={assignee} size="xs" showPresence />
          {project && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono-tech text-[var(--text-muted)]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: project.color }}
                aria-hidden="true"
              />
              {project.key}
            </span>
          )}
          {task.checklist.length > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tech text-[var(--text-muted)]">
              <CheckSquare className="h-3 w-3" aria-hidden="true" />
              {checklistDone}/{task.checklist.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="rounded px-1.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]" style={{ backgroundColor: 'var(--bg-surface)' }}>
            {task.estimatePoints}p
          </span>
          <select
            aria-label={`Move ${task.key} to column`}
            value={task.status}
            onChange={(e) => onChangeStatus(e.target.value as TaskStatus)}
            className="w-16 rounded border px-1 py-0.5 text-[10px] text-[var(--text-secondary)]"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            {BOARD_COLUMNS.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].shortLabel}
              </option>
            ))}
          </select>
        </div>
      </div>
    </article>
  );
}
