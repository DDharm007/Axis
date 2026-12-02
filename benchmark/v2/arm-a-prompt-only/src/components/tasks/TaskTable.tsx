import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Trash2 } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { Task, TaskPriority, TaskStatus } from '../../types/orbit';
import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
  formatShortDate,
  isTaskOverdue,
} from '../../utils/calculations';
import { Avatar, Button, ConfirmDialog, TypeBadge } from '../ui/Primitives';

type SortKey = 'id' | 'title' | 'status' | 'priority' | 'storyPoints' | 'dueDate';

export const TaskTable: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const {
    state,
    workspaceMembers,
    updateTask,
    bulkUpdateTasks,
    bulkDeleteTasks,
    openTask,
  } = useOrbit();

  const [sortKey, setSortKey] = useState<SortKey>('priority');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const projectMap = new Map(state.projects.map((p) => [p.id, p]));
  const memberMap = new Map(state.members.map((m) => [m.id, m]));

  const sortedTasks = useMemo(() => {
    const arr = [...tasks];
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'id') cmp = a.id.localeCompare(b.id);
      else if (sortKey === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortKey === 'status') {
        cmp = TASK_STATUS_ORDER.indexOf(a.status) - TASK_STATUS_ORDER.indexOf(b.status);
      } else if (sortKey === 'priority') {
        cmp = TASK_PRIORITY_META[a.priority].rank - TASK_PRIORITY_META[b.priority].rank;
      } else if (sortKey === 'storyPoints') cmp = a.storyPoints - b.storyPoints;
      else if (sortKey === 'dueDate') cmp = (a.dueDate || '').localeCompare(b.dueDate || '');
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [tasks, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const allSelected = sortedTasks.length > 0 && sortedTasks.every((t) => selectedIds.includes(t.id));

  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(sortedTasks.map((t) => t.id));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const SortIcon: React.FC<{ col: SortKey }> = ({ col }) => {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-indigo-400" />
    ) : (
      <ArrowDown className="h-3 w-3 text-indigo-400" />
    );
  };

  return (
    <div className="space-y-3">
      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="orbit-elevated rounded-xl border border-indigo-500/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono font-semibold text-indigo-400">{selectedIds.length}</span>
            <span className="orbit-text-primary">selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-[11px] orbit-text-muted hover:orbit-text-primary underline ml-1 cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Bulk set status"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                bulkUpdateTasks(selectedIds, { status: e.target.value as TaskStatus });
                setSelectedIds([]);
                e.target.value = '';
              }}
              className="h-7 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
            >
              <option value="" disabled>
                Set Status...
              </option>
              {TASK_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_META[s].label}
                </option>
              ))}
            </select>

            <select
              aria-label="Bulk set priority"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                bulkUpdateTasks(selectedIds, { priority: e.target.value as TaskPriority });
                setSelectedIds([]);
                e.target.value = '';
              }}
              className="h-7 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
            >
              <option value="" disabled>
                Set Priority...
              </option>
              {Object.entries(TASK_PRIORITY_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Bulk assign"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value === '') return;
                bulkUpdateTasks(selectedIds, {
                  assigneeId: e.target.value === '__none__' ? null : e.target.value,
                });
                setSelectedIds([]);
                e.target.value = '';
              }}
              className="h-7 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
            >
              <option value="" disabled>
                Assign To...
              </option>
              <option value="__none__">Unassigned</option>
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <Button
              size="xs"
              variant="danger"
              leftIcon={<Trash2 className="h-3 w-3" />}
              onClick={() => setConfirmBulkDelete(true)}
            >
              Delete
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="orbit-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b orbit-border text-[11px] font-mono uppercase tracking-wider orbit-text-muted">
                <th className="py-2.5 pl-4 pr-2 w-9">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all tasks"
                    className="rounded accent-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-2 w-28">
                  <button
                    type="button"
                    onClick={() => toggleSort('id')}
                    className="inline-flex items-center gap-1 hover:orbit-text-primary cursor-pointer"
                  >
                    ID <SortIcon col="id" />
                  </button>
                </th>
                <th className="py-2.5 px-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('title')}
                    className="inline-flex items-center gap-1 hover:orbit-text-primary cursor-pointer"
                  >
                    Task <SortIcon col="title" />
                  </button>
                </th>
                <th className="py-2.5 px-2 w-32">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:orbit-text-primary cursor-pointer"
                  >
                    Status <SortIcon col="status" />
                  </button>
                </th>
                <th className="py-2.5 px-2 w-28">
                  <button
                    type="button"
                    onClick={() => toggleSort('priority')}
                    className="inline-flex items-center gap-1 hover:orbit-text-primary cursor-pointer"
                  >
                    Priority <SortIcon col="priority" />
                  </button>
                </th>
                <th className="py-2.5 px-2 w-24">Project</th>
                <th className="py-2.5 px-2 w-36">Assignee</th>
                <th className="py-2.5 px-2 w-16 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('storyPoints')}
                    className="inline-flex items-center gap-1 hover:orbit-text-primary cursor-pointer"
                  >
                    Pts <SortIcon col="storyPoints" />
                  </button>
                </th>
                <th className="py-2.5 pl-2 pr-4 w-24 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('dueDate')}
                    className="inline-flex items-center gap-1 hover:orbit-text-primary cursor-pointer"
                  >
                    Due <SortIcon col="dueDate" />
                  </button>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y orbit-border text-xs">
              {sortedTasks.map((t) => {
                const proj = projectMap.get(t.projectId);
                const assignee = t.assigneeId ? memberMap.get(t.assigneeId) : null;
                const overdue = isTaskOverdue(t);
                const checked = selectedIds.includes(t.id);

                return (
                  <tr
                    key={t.id}
                    className={`orbit-hover transition-colors ${checked ? 'bg-indigo-500/[0.06]' : ''}`}
                  >
                    <td className="py-2.5 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(t.id)}
                        aria-label={`Select ${t.id}`}
                        className="rounded accent-indigo-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11px] orbit-text-muted whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openTask(t.id)}
                        className="hover:text-indigo-400 cursor-pointer"
                      >
                        {t.id}
                      </button>
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <TypeBadge type={t.type} />
                        <button
                          type="button"
                          onClick={() => openTask(t.id)}
                          className="font-medium orbit-text-primary hover:text-indigo-400 truncate text-left cursor-pointer"
                        >
                          {t.title}
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-2">
                      <select
                        aria-label={`Status for ${t.id}`}
                        value={t.status}
                        onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                        className="h-7 rounded-md orbit-elevated border orbit-border px-1.5 text-[11px] orbit-text-primary cursor-pointer"
                      >
                        {TASK_STATUS_ORDER.map((s) => (
                          <option key={s} value={s}>
                            {TASK_STATUS_META[s].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-2">
                      <select
                        aria-label={`Priority for ${t.id}`}
                        value={t.priority}
                        onChange={(e) => updateTask(t.id, { priority: e.target.value as TaskPriority })}
                        className="h-7 rounded-md orbit-elevated border orbit-border px-1.5 text-[11px] orbit-text-primary cursor-pointer"
                      >
                        {Object.entries(TASK_PRIORITY_META).map(([k, m]) => (
                          <option key={k} value={k}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11px] orbit-text-secondary">
                      {proj?.code ?? '—'}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <Avatar member={assignee} size="xs" />
                        <span className="truncate orbit-text-secondary max-w-[100px]">
                          {assignee?.name.split(' ')[0] ?? 'Unassigned'}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono orbit-text-secondary">
                      {t.storyPoints}
                    </td>
                    <td
                      className={`py-2.5 pl-2 pr-4 text-right font-mono whitespace-nowrap ${
                        overdue ? 'text-rose-400 font-semibold' : 'orbit-text-muted'
                      }`}
                    >
                      {formatShortDate(t.dueDate)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={() => {
          bulkDeleteTasks(selectedIds);
          setSelectedIds([]);
        }}
        title={`Delete ${selectedIds.length} tasks?`}
        description="Selected tasks and their comments and subtasks will be permanently removed."
        confirmLabel="Delete Selected"
      />
    </div>
  );
};
