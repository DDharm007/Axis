import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Project, Task, TaskPriority, TaskStatus } from '../types';

interface TaskModalProps {
  open: boolean;
  initialTask: Task | null;
  projects: Project[];
  defaultProjectId?: string;
  onSave: (data: {
    title: string;
    description: string;
    projectId: string;
    priority: TaskPriority;
    status: TaskStatus;
    dueDate: string;
  }) => void;
  onClose: () => void;
}

export function TaskModal({
  open,
  initialTask,
  projects,
  defaultProjectId,
  onSave,
  onClose,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(initialTask?.title ?? '');
    setDescription(initialTask?.description ?? '');
    setProjectId(initialTask?.projectId ?? defaultProjectId ?? projects[0]?.id ?? '');
    setPriority(initialTask?.priority ?? 'medium');
    setStatus(initialTask?.status ?? 'todo');
    setDueDate(initialTask?.dueDate ?? '');
    setError('');
  }, [open, initialTask, projects, defaultProjectId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Task title is required.');
      return;
    }
    if (!projectId) {
      setError('Please create and select a project first.');
      return;
    }
    onSave({
      title: trimmed,
      description: description.trim(),
      projectId,
      priority,
      status,
      dueDate,
    });
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="task-modal-title" className="modal-title">
            {initialTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button type="button" className="btn-icon" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div>
              <label className="field-label" htmlFor="task-title">
                Task Title
              </label>
              <input
                id="task-title"
                className="field-input"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Implement OAuth token refresh"
                autoFocus
              />
              {error && <div className="field-error">{error}</div>}
            </div>

            <div>
              <label className="field-label" htmlFor="task-desc">
                Description
              </label>
              <textarea
                id="task-desc"
                className="field-textarea"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Implementation details or acceptance notes"
              />
            </div>

            <div className="form-row-2">
              <div>
                <label className="field-label" htmlFor="task-project">
                  Project
                </label>
                <select
                  id="task-project"
                  className="field-select"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  {projects.length === 0 ? (
                    <option value="">No projects available</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="task-due">
                  Due Date
                </label>
                <input
                  id="task-due"
                  type="date"
                  className="field-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div>
                <label className="field-label" htmlFor="task-priority">
                  Priority
                </label>
                <select
                  id="task-priority"
                  className="field-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="task-status">
                  Status
                </label>
                <select
                  id="task-status"
                  className="field-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                >
                  <option value="todo">Todo</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={projects.length === 0}>
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
