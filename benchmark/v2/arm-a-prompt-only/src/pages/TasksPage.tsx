import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  GanttChart,
  Kanban,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Table2,
} from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import { TaskPriority, TaskStatus } from '../types/orbit';
import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
  exportTasksToCSV,
} from '../utils/calculations';
import { KanbanBoard } from '../components/tasks/KanbanBoard';
import { TaskTable } from '../components/tasks/TaskTable';
import { TaskRoadmap } from '../components/tasks/TaskRoadmap';
import { Button, EmptyState } from '../components/ui/Primitives';

export const TasksPage: React.FC = () => {
  const {
    activeWorkspace,
    workspaceTasks,
    workspaceProjects,
    workspaceMembers,
    taskViewMode,
    setTaskViewMode,
    taskFilterPreset,
    setTaskFilterPreset,
    openNewTaskModal,
    pushToast,
  } = useOrbit();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  useEffect(() => {
    if (!taskFilterPreset) return;
    if (taskFilterPreset.status) setStatusFilter(taskFilterPreset.status);
    if (taskFilterPreset.projectId) setProjectFilter(taskFilterPreset.projectId);
    if (taskFilterPreset.assigneeId) setAssigneeFilter(taskFilterPreset.assigneeId);
    if (taskFilterPreset.search !== undefined) setSearch(taskFilterPreset.search);
    setTaskFilterPreset(null);
  }, [taskFilterPreset, setTaskFilterPreset]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaceTasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;
      if (assigneeFilter === 'unassigned' && t.assigneeId !== null) return false;
      if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter) {
        return false;
      }
      if (q) {
        const hay = `${t.id} ${t.title} ${t.description} ${t.labels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workspaceTasks, search, statusFilter, priorityFilter, projectFilter, assigneeFilter]);

  const hasActiveFilters =
    search !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    projectFilter !== 'all' ||
    assigneeFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setProjectFilter('all');
    setAssigneeFilter('all');
  };

  const handleExportCSV = () => {
    const csv = exportTasksToCSV(filteredTasks, workspaceMembers, workspaceProjects);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeWorkspace.key.toLowerCase()}-tasks.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: `Exported ${filteredTasks.length} tasks to CSV`, tone: 'success' });
  };

  return (
    <div className="space-y-4">
      {/* Header & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold orbit-text-primary">
            Engineering Tasks{' '}
            <span className="font-mono text-sm font-normal orbit-text-muted">
              ({filteredTasks.length}/{workspaceTasks.length})
            </span>
          </h2>
          <p className="text-xs orbit-text-secondary">
            Track sprint execution across Kanban, sortable Table, and Timeline views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="orbit-elevated rounded-xl p-1 border orbit-border inline-flex items-center gap-1"
            role="tablist"
            aria-label="Task view mode"
          >
            {[
              { id: 'kanban', label: 'Board', icon: Kanban },
              { id: 'table', label: 'Table', icon: Table2 },
              { id: 'roadmap', label: 'Roadmap', icon: GanttChart },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = taskViewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTaskViewMode(tab.id as typeof taskViewMode)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'orbit-text-secondary hover:orbit-text-primary'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Button variant="secondary" size="sm" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={handleExportCSV}>
            Export
          </Button>
          <Button variant="primary" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => openNewTaskModal()}>
            New Task
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="orbit-surface rounded-2xl p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-3.5 w-3.5 orbit-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by ID, title, or #label..."
            className="w-full h-8 rounded-lg orbit-elevated border orbit-border pl-8 pr-3 text-xs orbit-text-primary focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
          className="h-8 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
        >
          <option value="all">All Statuses</option>
          {TASK_STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {TASK_STATUS_META[s].label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
          className="h-8 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
        >
          <option value="all">All Priorities</option>
          {Object.entries(TASK_PRIORITY_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-8 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary max-w-[170px]"
        >
          <option value="all">All Projects</option>
          {workspaceProjects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by assignee"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="h-8 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary max-w-[160px]"
        >
          <option value="all">All Engineers</option>
          <option value="unassigned">Unassigned</option>
          {workspaceMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <Button variant="ghost" size="xs" leftIcon={<RotateCcw className="h-3 w-3" />} onClick={resetFilters}>
            Reset
          </Button>
        )}
      </div>

      {/* Active View */}
      {filteredTasks.length === 0 && taskViewMode !== 'kanban' ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No matching engineering tasks"
          description="Try clearing one or more filters, or create a new task in this workspace."
          action={
            <div className="flex gap-2">
              {hasActiveFilters && (
                <Button variant="secondary" onClick={resetFilters}>
                  Reset Filters
                </Button>
              )}
              <Button variant="primary" onClick={() => openNewTaskModal()}>
                Create Task
              </Button>
            </div>
          }
        />
      ) : taskViewMode === 'kanban' ? (
        <KanbanBoard tasks={filteredTasks} />
      ) : taskViewMode === 'table' ? (
        <TaskTable tasks={filteredTasks} />
      ) : (
        <TaskRoadmap tasks={filteredTasks} />
      )}
    </div>
  );
};
