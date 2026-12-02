import { useState } from 'react';
import { AlertTriangle, Columns3, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { isOverdue } from '../domain';
import type {
  EngineeringTask,
  Project,
  TaskFilters,
  TaskPriority,
  TaskSortMode,
  TaskStatus,
  TeamMember,
} from '../types';

const STATUS_COLUMNS: Array<{ key: TaskStatus; label: string }> = [
  { key: 'backlog', label: 'Backlog' },
  { key: 'todo', label: 'Todo' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'in_review', label: 'In Review' },
  { key: 'done', label: 'Done' },
];

const PRIO_BADGE: Record<TaskPriority, string> = {
  urgent: 'badge-err',
  high: 'badge-warn',
  medium: 'badge-info',
  low: 'badge-neutral',
};

export function BoardAndTablePage({
  mode,
  onSwitchMode,
  tasks,
  totalWorkspaceTasks,
  projects,
  members,
  filters,
  onFiltersChange,
  onCreateTask,
  onOpenTask,
  onEditTask,
  onDeleteTask,
  onUpdateTask,
}: {
  mode: 'board' | 'tasks';
  onSwitchMode: (m: 'board' | 'tasks') => void;
  tasks: EngineeringTask[];
  totalWorkspaceTasks: number;
  projects: Project[];
  members: TeamMember[];
  filters: TaskFilters;
  onFiltersChange: (next: TaskFilters) => void;
  onCreateTask: () => void;
  onOpenTask: (t: EngineeringTask) => void;
  onEditTask: (t: EngineeringTask) => void;
  onDeleteTask: (t: EngineeringTask) => void;
  onUpdateTask: (taskId: string, patch: Partial<EngineeringTask>) => void;
}) {
  const [groupByPriority, setGroupByPriority] = useState(false);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const memberMap = new Map(members.map((m) => [m.id, m]));

  const hasFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.projectId !== 'all' ||
    filters.assigneeId !== 'all' ||
    filters.overdueOnly;

  return (
    <>
      <div className="orb-toolbar" role="region" aria-label="Task search and filters">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 200 }}>
          <Search size={16} style={{ color: 'var(--text-soft)' }} />
          <input
            type="search"
            className="orb-input"
            style={{ width: '100%' }}
            aria-label="Search engineering tasks"
            placeholder="Search by key, title, description, or label..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          />
        </div>

        <select
          className="orb-select"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => onFiltersChange({ ...filters, status: e.target.value as TaskStatus | 'all' })}
        >
          <option value="all">All Statuses</option>
          {STATUS_COLUMNS.map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
        </select>

        <select
          className="orb-select"
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(e) => onFiltersChange({ ...filters, priority: e.target.value as TaskPriority | 'all' })}
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          className="orb-select"
          aria-label="Filter by project"
          value={filters.projectId}
          onChange={(e) => onFiltersChange({ ...filters, projectId: e.target.value })}
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        <select
          className="orb-select"
          aria-label="Filter by assignee"
          value={filters.assigneeId}
          onChange={(e) => onFiltersChange({ ...filters, assigneeId: e.target.value })}
        >
          <option value="all">All Engineers</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>

        <select
          className="orb-select"
          aria-label="Sort tasks by"
          value={filters.sort}
          onChange={(e) => onFiltersChange({ ...filters, sort: e.target.value as TaskSortMode })}
        >
          <option value="due_asc">Due Date (Earliest)</option>
          <option value="due_desc">Due Date (Latest)</option>
          <option value="priority_desc">Priority (Urgent First)</option>
          <option value="priority_asc">Priority (Low First)</option>
          <option value="updated_desc">Recently Updated</option>
        </select>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
          <input
            type="checkbox"
            checked={filters.overdueOnly}
            onChange={(e) => onFiltersChange({ ...filters, overdueOnly: e.target.checked })}
          />
          Overdue only
        </label>

        {mode === 'board' && (
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
            <input
              type="checkbox"
              checked={groupByPriority}
              onChange={(e) => setGroupByPriority(e.target.checked)}
            />
            Group by priority
          </label>
        )}

        <div style={{ display: 'inline-flex', gap: 4 }}>
          <button
            type="button"
            className={`btn ${mode === 'board' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '6px 10px' }}
            onClick={() => onSwitchMode('board')}
          >
            <Columns3 size={14} /> Board
          </button>
          <button
            type="button"
            className={`btn ${mode === 'tasks' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '6px 10px' }}
            onClick={() => onSwitchMode('tasks')}
          >
            <List size={14} /> Table
          </button>
        </div>

        {hasFilters && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              onFiltersChange({
                search: '',
                status: 'all',
                priority: 'all',
                projectId: 'all',
                assigneeId: 'all',
                overdueOnly: false,
                sort: filters.sort,
              })
            }
          >
            Reset
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="orb-empty">
          <strong>{totalWorkspaceTasks === 0 ? 'No tasks in workspace yet' : 'No matching tasks found'}</strong>
          <span style={{ fontSize: '0.85rem' }}>
            {totalWorkspaceTasks === 0
              ? 'Create an engineering task to initialize this workflow.'
              : 'Adjust or reset your search/filter parameters.'}
          </span>
          <button type="button" className="btn btn-primary" onClick={onCreateTask}>
            <Plus size={15} /> Create Task
          </button>
        </div>
      ) : mode === 'board' ? (
        groupByPriority ? (
          <div className="orb-board" role="region" aria-label="Kanban Board grouped by Priority">
            {(['urgent', 'high', 'medium', 'low'] as TaskPriority[]).map((prio) => {
              const colTasks = tasks.filter((t) => t.priority === prio);
              return (
                <section
                  key={prio}
                  className="orb-board-col"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragTaskId) onUpdateTask(dragTaskId, { priority: prio });
                    setDragTaskId(null);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, fontSize: '0.84rem', textTransform: 'capitalize' }}>
                    <span>{prio} Priority</span>
                    <span className="orb-pill">{colTasks.length}</span>
                  </div>
                  {colTasks.length === 0 ? (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', padding: 10 }}>Empty column</div>
                  ) : (
                    colTasks.map((t) => (
                      <article
                        key={t.id}
                        draggable
                        onDragStart={() => setDragTaskId(t.id)}
                        className={`orb-board-card ${isOverdue(t) ? 'overdue' : ''}`}
                        data-testid={`board-card-${t.id}`}
                        onClick={() => onOpenTask(t)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>{t.key}</span>
                          <span className="badge badge-neutral">{t.status.replace('_', ' ')}</span>
                        </div>
                        <strong style={{ fontSize: '0.86rem' }}>{t.title}</strong>
                      </article>
                    ))
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <div className="orb-board" role="region" aria-label="Kanban Board grouped by Status">
            {STATUS_COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.key);
              return (
                <section
                  key={col.key}
                  className="orb-board-col"
                  aria-label={`Column ${col.label}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragTaskId) onUpdateTask(dragTaskId, { status: col.key });
                    setDragTaskId(null);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, fontSize: '0.84rem' }}>
                    <span>{col.label}</span>
                    <span className="orb-pill">{colTasks.length}</span>
                  </div>
                  {colTasks.length === 0 ? (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', padding: 10 }}>No {col.label.toLowerCase()} tasks</div>
                  ) : (
                    colTasks.map((t) => {
                      const proj = projectMap.get(t.projectId);
                      const assignee = memberMap.get(t.assigneeId);
                      const overdue = isOverdue(t);
                      return (
                        <article
                          key={t.id}
                          draggable
                          onDragStart={() => setDragTaskId(t.id)}
                          className={`orb-board-card ${overdue ? 'overdue' : ''}`}
                          data-testid={`board-card-${t.id}`}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>{t.key}</span>
                            <span className={`badge ${PRIO_BADGE[t.priority]}`}>{t.priority}</span>
                          </div>
                          <button
                            type="button"
                            style={{ background: 'transparent', border: 'none', textAlign: 'left', padding: 0, cursor: 'pointer', fontWeight: 600, fontSize: '0.86rem' }}
                            onClick={() => onOpenTask(t)}
                          >
                            {t.title}
                          </button>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
                            {proj?.name} · {assignee?.name.split(' ')[0] ?? 'Unassigned'}
                          </div>
                          {overdue && (
                            <span className="badge badge-err" style={{ width: 'fit-content' }}>
                              <AlertTriangle size={11} /> Overdue ({t.dueDate})
                            </span>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 2 }}>
                            <select
                              className="orb-select"
                              style={{ padding: '3px 6px', fontSize: '0.76rem', flex: 1 }}
                              aria-label={`Change status for ${t.key}`}
                              value={t.status}
                              onChange={(e) => onUpdateTask(t.id, { status: e.target.value as TaskStatus })}
                            >
                              {STATUS_COLUMNS.map((opt) => (
                                <option key={opt.key} value={opt.key}>{opt.label}</option>
                              ))}
                            </select>
                            <button type="button" className="btn-icon" aria-label={`Edit task ${t.key}`} onClick={() => onEditTask(t)}>
                              <Pencil size={13} />
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </section>
              );
            })}
          </div>
        )
      ) : (
        <div className="orb-table-wrap">
          <table className="orb-table" aria-label="Engineering tasks table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Task Title</th>
                <th>Project</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const proj = projectMap.get(t.projectId);
                const overdue = isOverdue(t);
                return (
                  <tr key={t.id} data-testid={`task-row-${t.id}`}>
                    <td className="mono" style={{ whiteSpace: 'nowrap', color: 'var(--text-soft)' }}>{t.key}</td>
                    <td>
                      <button
                        type="button"
                        style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', fontWeight: 600 }}
                        onClick={() => onOpenTask(t)}
                      >
                        {t.title}
                      </button>
                    </td>
                    <td>{proj?.name ?? '-'}</td>
                    <td>
                      <select
                        className="orb-select"
                        style={{ padding: '4px 6px', fontSize: '0.8rem' }}
                        aria-label={`Row status for ${t.title}`}
                        value={t.status}
                        onChange={(e) => onUpdateTask(t.id, { status: e.target.value as TaskStatus })}
                      >
                        {STATUS_COLUMNS.map((c) => (
                          <option key={c.key} value={c.key}>{c.label}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="orb-select"
                        style={{ padding: '4px 6px', fontSize: '0.8rem' }}
                        aria-label={`Row priority for ${t.title}`}
                        value={t.priority}
                        onChange={(e) => onUpdateTask(t.id, { priority: e.target.value as TaskPriority })}
                      >
                        <option value="urgent">Urgent</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="orb-select"
                        style={{ padding: '4px 6px', fontSize: '0.8rem' }}
                        aria-label={`Row assignee for ${t.title}`}
                        value={t.assigneeId}
                        onChange={(e) => onUpdateTask(t.id, { assigneeId: e.target.value })}
                      >
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="mono" style={{ color: overdue ? 'var(--err)' : 'inherit', fontWeight: overdue ? 700 : 400 }}>
                      {t.dueDate || '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button type="button" className="btn-icon" aria-label={`Edit task ${t.title}`} onClick={() => onEditTask(t)}>
                          <Pencil size={14} />
                        </button>
                        <button type="button" className="btn-icon danger" aria-label={`Delete task ${t.title}`} onClick={() => onDeleteTask(t)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
