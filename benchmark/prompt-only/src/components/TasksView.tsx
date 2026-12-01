import { AlertTriangle, Calendar, ListChecks, Pencil, Search, Trash2 } from 'lucide-react';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type Project,
  type SortDirection,
  type Task,
  type TaskFilters,
  type TaskPriority,
  type TaskSortField,
  type TaskStatus,
} from '../types';
import { formatDueDate, isTaskOverdue } from '../utils/date';

interface TasksViewProps {
  tasks: Task[];
  allTaskCount: number;
  projects: Project[];
  filters: TaskFilters;
  sortField: TaskSortField;
  sortDir: SortDirection;
  onFiltersChange: (next: TaskFilters) => void;
  onSortChange: (field: TaskSortField, dir: SortDirection) => void;
  onCreateTask: () => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
}

export function TasksView({
  tasks,
  allTaskCount,
  projects,
  filters,
  sortField,
  sortDir,
  onFiltersChange,
  onSortChange,
  onCreateTask,
  onEditTask,
  onDeleteTask,
  onToggleComplete,
}: TasksViewProps) {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const hasFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.projectId !== 'all' ||
    filters.overdueOnly;

  return (
    <>
      <div className="toolbar" role="region" aria-label="Task search and filters">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks by title or description..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          />
        </div>

        <select
          aria-label="Filter by status"
          className="filter-select"
          value={filters.status}
          onChange={(e) =>
            onFiltersChange({ ...filters, status: e.target.value as TaskStatus | 'all' })
          }
        >
          <option value="all">All Statuses</option>
          <option value="todo">Todo</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <select
          aria-label="Filter by priority"
          className="filter-select"
          value={filters.priority}
          onChange={(e) =>
            onFiltersChange({ ...filters, priority: e.target.value as TaskPriority | 'all' })
          }
        >
          <option value="all">All Priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Filter by project"
          className="filter-select"
          value={filters.projectId}
          onChange={(e) => onFiltersChange({ ...filters, projectId: e.target.value })}
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
          <input
            type="checkbox"
            checked={filters.overdueOnly}
            onChange={(e) => onFiltersChange({ ...filters, overdueOnly: e.target.checked })}
          />
          Overdue only
        </label>

        <select
          aria-label="Sort tasks by"
          className="filter-select"
          value={`${sortField}:${sortDir}`}
          onChange={(e) => {
            const [field, dir] = e.target.value.split(':') as [TaskSortField, SortDirection];
            onSortChange(field, dir);
          }}
        >
          <option value="dueDate:asc">Due Date (Earliest)</option>
          <option value="dueDate:desc">Due Date (Latest)</option>
          <option value="priority:desc">Priority (High to Low)</option>
          <option value="priority:asc">Priority (Low to High)</option>
        </select>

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
                overdueOnly: false,
              })
            }
          >
            Reset
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <ListChecks size={32} />
          <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text)' }}>
            {allTaskCount === 0 ? 'No tasks created yet' : 'No matching tasks'}
          </h2>
          <p style={{ margin: 0 }}>
            {allTaskCount === 0
              ? 'Add your first task to start tracking work.'
              : 'Try adjusting your search query or active filters.'}
          </p>
          {allTaskCount === 0 && (
            <button type="button" className="btn btn-primary" onClick={onCreateTask}>
              New Task
            </button>
          )}
        </div>
      ) : (
        <div className="task-list">
          {tasks.map((task) => {
            const overdue = isTaskOverdue(task.dueDate, task.status);
            const project = projectMap.get(task.projectId);
            return (
              <article
                key={task.id}
                className={`task-row ${overdue ? 'overdue-row' : ''}`}
                data-testid={`task-row-${task.id}`}
              >
                <div className="task-row-main">
                  <input
                    type="checkbox"
                    className="task-check"
                    checked={task.status === 'completed'}
                    aria-label={`Mark ${task.title} as completed`}
                    onChange={() => onToggleComplete(task)}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className={`task-title ${task.status === 'completed' ? 'done' : ''}`}>
                      {task.title}
                    </h3>
                    {task.description && (
                      <p
                        style={{
                          margin: '4px 0 0',
                          fontSize: '0.86rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {task.description}
                      </p>
                    )}
                    <div className="task-meta">
                      <span className={`badge badge-${task.status}`}>
                        {STATUS_LABELS[task.status]}
                      </span>
                      <span className={`badge badge-${task.priority}`}>
                        {PRIORITY_LABELS[task.priority]}
                      </span>
                      {project && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontWeight: 500,
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 999,
                              backgroundColor: project.color,
                            }}
                          />
                          {project.name}
                        </span>
                      )}
                      {task.dueDate && (
                        <span className={`badge ${overdue ? 'badge-overdue' : 'badge-todo'}`}>
                          {overdue ? <AlertTriangle size={12} /> : <Calendar size={12} />}
                          {overdue ? `Overdue (${formatDueDate(task.dueDate)})` : formatDueDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label={`Edit task ${task.title}`}
                    onClick={() => onEditTask(task)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-icon danger"
                    aria-label={`Delete task ${task.title}`}
                    onClick={() => onDeleteTask(task)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
