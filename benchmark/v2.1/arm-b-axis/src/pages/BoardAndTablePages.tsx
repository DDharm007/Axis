import React, { useMemo, useState } from 'react';
import { Columns3, List, Plus, RotateCcw, Search } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import type { TaskPriority, TaskSortMode, TaskStatus } from '../types/orbit';
import {
  STATUS_META,
  STATUS_ORDER,
  filterAndSortTasks,
  formatShortDate,
  isTaskOverdue,
} from '../utils/calculations';
import { Avatar, Button, EmptyState, PriorityBadge, StatusBadge } from '../components/ui/Primitives';

export const BoardAndTablePages: React.FC<{ mode: 'board' | 'tasks' }> = ({ mode }) => {
  const {
    workspaceTasks,
    workspaceProjects,
    workspaceMembers,
    taskFilters,
    setTaskFilters,
    navigate,
    openTaskDrawer,
    openNewTaskModal,
    updateTask,
  } = useOrbit();

  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dropCol, setDropCol] = useState<TaskStatus | null>(null);

  const visibleTasks = useMemo(
    () => filterAndSortTasks(workspaceTasks, taskFilters),
    [workspaceTasks, taskFilters],
  );

  const projectMap = new Map(workspaceProjects.map((p) => [p.id, p]));
  const memberMap = new Map(workspaceMembers.map((m) => [m.id, m]));

  const hasFilters =
    taskFilters.search !== '' ||
    taskFilters.status !== 'all' ||
    taskFilters.priority !== 'all' ||
    taskFilters.projectId !== 'all' ||
    taskFilters.assigneeId !== 'all' ||
    taskFilters.overdueOnly;

  const resetFilters = () =>
    setTaskFilters({
      search: '',
      status: 'all',
      priority: 'all',
      projectId: 'all',
      assigneeId: 'all',
      overdueOnly: false,
      sort: 'due_asc',
    });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="orb-page-title">{mode === 'board' ? 'Kanban Board' : 'Engineering Tasks'}</h1>
          <p className="orb-subtitle">
            {mode === 'board'
              ? 'Drag tasks across workflow lanes or click any card to open the full engineering drawer.'
              : 'Search, multi-filter, sort, and execute status updates across all workspace tasks.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Button
            variant={mode === 'board' ? 'secondary' : 'ghost'}
            leftIcon={<Columns3 size={15} />}
            onClick={() => navigate('/board')}
          >
            Board
          </Button>
          <Button
            variant={mode === 'tasks' ? 'secondary' : 'ghost'}
            leftIcon={<List size={15} />}
            onClick={() => navigate('/tasks')}
          >
            Table
          </Button>
          <Button variant="primary" leftIcon={<Plus size={15} />} onClick={() => openNewTaskModal()}>
            New Task
          </Button>
        </div>
      </div>

      {/* Unified Filter & Search Toolbar */}
      <div className="orb-toolbar" role="region" aria-label="Task search and filters">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 200 }}>
          <Search size={15} style={{ color: 'var(--text-muted)' }} />
          <input
            type="search"
            className="orb-input"
            style={{ width: '100%' }}
            aria-label="Search engineering tasks"
            placeholder="Filter by key, title, description, or label..."
            value={taskFilters.search}
            onChange={(e) => setTaskFilters((prev) => ({ ...prev, search: e.target.value }))}
          />
        </div>

        <select
          aria-label="Filter by project"
          className="orb-select"
          value={taskFilters.projectId}
          onChange={(e) => setTaskFilters((prev) => ({ ...prev, projectId: e.target.value }))}
        >
          <option value="all">All Projects</option>
          {workspaceProjects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          className="orb-select"
          value={taskFilters.status}
          onChange={(e) =>
            setTaskFilters((prev) => ({ ...prev, status: e.target.value as TaskStatus | 'all' }))
          }
        >
          <option value="all">All Statuses</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          className="orb-select"
          value={taskFilters.priority}
          onChange={(e) =>
            setTaskFilters((prev) => ({ ...prev, priority: e.target.value as TaskPriority | 'all' }))
          }
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Sort tasks"
          className="orb-select"
          value={taskFilters.sort}
          onChange={(e) => setTaskFilters((prev) => ({ ...prev, sort: e.target.value as TaskSortMode }))}
        >
          <option value="due_asc">Due Date (Earliest)</option>
          <option value="due_desc">Due Date (Latest)</option>
          <option value="priority_desc">Priority (Urgent First)</option>
          <option value="priority_asc">Priority (Low First)</option>
          <option value="updated_desc">Recently Updated</option>
        </select>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.84rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={taskFilters.overdueOnly}
            onChange={(e) => setTaskFilters((prev) => ({ ...prev, overdueOnly: e.target.checked }))}
          />
          Overdue only
        </label>

        {hasFilters && (
          <Button variant="ghost" leftIcon={<RotateCcw size={14} />} onClick={resetFilters}>
            Reset
          </Button>
        )}
      </div>

      {visibleTasks.length === 0 ? (
        <EmptyState
          title="No matching engineering tasks"
          description={
            hasFilters
              ? 'No tasks match your current filters. Clear filters to view all items.'
              : 'Create your first engineering task to initialize workflow tracking.'
          }
          actionLabel={hasFilters ? 'Reset Filters' : 'Create Task'}
          onAction={hasFilters ? resetFilters : () => openNewTaskModal()}
        />
      ) : mode === 'board' ? (
        <div className="orb-kanban" role="region" aria-label="Kanban workflow columns">
          {STATUS_ORDER.map((status) => {
            const meta = STATUS_META[status];
            const colTasks = visibleTasks.filter((t) => t.status === status);
            const colPoints = colTasks.reduce((s, t) => s + t.storyPoints, 0);

            return (
              <section
                key={status}
                aria-label={`${meta.label} column`}
                className={`orb-kanban-col ${dropCol === status ? 'drop-active' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dropCol !== status) setDropCol(status);
                }}
                onDragLeave={() => {
                  if (dropCol === status) setDropCol(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || dragTaskId;
                  setDropCol(null);
                  setDragTaskId(null);
                  if (id) updateTask(id, { status }, `Moved task to ${meta.label}`);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 99, background: meta.color }} />
                    <strong style={{ fontSize: '0.86rem' }}>{meta.label}</strong>
                    <span className="orb-badge orb-badge-neutral tabular">{colTasks.length}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {colPoints}p
                    </span>
                    <button
                      type="button"
                      className="orb-btn orb-btn-ghost"
                      style={{ minHeight: 26, padding: '0 6px' }}
                      aria-label={`Add task in ${meta.label}`}
                      onClick={() => openNewTaskModal(status)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                {colTasks.length === 0 ? (
                  <div style={{ padding: '14px 8px', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                    Drop card here
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const proj = projectMap.get(task.projectId);
                    const assignee = memberMap.get(task.assigneeId);
                    const overdue = isTaskOverdue(task);
                    const doneSub = task.subtasks.filter((s) => s.done).length;

                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDragTaskId(task.id);
                          e.dataTransfer.setData('text/plain', task.id);
                        }}
                      >
                        <button
                          type="button"
                          className="orb-task-card"
                          onClick={() => openTaskDrawer(task.id)}
                          data-testid={`kanban-card-${task.key}`}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 6 }}>
                            <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {task.key} · {proj?.code ?? 'ORB'}
                            </span>
                            <PriorityBadge priority={task.priority} />
                          </div>

                          <strong style={{ fontSize: '0.88rem', lineHeight: 1.35 }}>{task.title}</strong>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {overdue && <span className="orb-badge orb-badge-err">Overdue</span>}
                            {task.labels.slice(0, 2).map((lbl) => (
                              <span key={lbl} className="orb-badge orb-badge-neutral">
                                {lbl}
                              </span>
                            ))}
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              width: '100%',
                              paddingTop: 6,
                              borderTop: '1px solid var(--border-subtle)',
                              fontSize: '0.76rem',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              {assignee ? (
                                <Avatar name={assignee.name} color={assignee.avatarColor} size={20} />
                              ) : (
                                <span className="orb-badge orb-badge-warn">Unassigned</span>
                              )}
                              <span className="mono">{task.storyPoints}pt</span>
                              {task.subtasks.length > 0 && (
                                <span className="mono">
                                  {doneSub}/{task.subtasks.length}
                                </span>
                              )}
                            </div>
                            <span className="tabular">{formatShortDate(task.dueDate)}</span>
                          </div>
                        </button>
                      </article>
                    );
                  })
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="orb-table-wrap">
          <table className="orb-table" aria-label="Engineering task table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Task Title</th>
                <th>Project</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Scope</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {visibleTasks.map((task) => {
                const proj = projectMap.get(task.projectId);
                const assignee = memberMap.get(task.assigneeId);
                const overdue = isTaskOverdue(task);
                return (
                  <tr key={task.id}>
                    <td className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {task.key}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => openTaskDrawer(task.id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-primary)',
                          fontWeight: 600,
                          fontSize: '0.88rem',
                          textAlign: 'left',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        {task.title}
                      </button>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {proj?.name ?? '—'}
                    </td>
                    <td>
                      <StatusBadge status={task.status} />
                    </td>
                    <td>
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td>
                      {assignee ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <Avatar name={assignee.name} color={assignee.avatarColor} size={22} />
                          <span style={{ fontSize: '0.83rem' }}>{assignee.name}</span>
                        </div>
                      ) : (
                        <span className="orb-badge orb-badge-warn">Unassigned</span>
                      )}
                    </td>
                    <td className="mono" style={{ fontSize: '0.8rem' }}>
                      {task.storyPoints}p / {task.estimateHours}h
                    </td>
                    <td>
                      <span
                        className={`tabular ${overdue ? 'orb-badge orb-badge-err' : ''}`}
                        style={{ fontSize: '0.82rem' }}
                      >
                        {formatShortDate(task.dueDate)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
