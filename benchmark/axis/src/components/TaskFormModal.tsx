import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Priority, Project, TaskItem, TaskStatus } from '../types';

interface TaskFormModalProps {
  open: boolean;
  task: TaskItem | null;
  projects: Project[];
  onSave: (payload: {
    title: string;
    description: string;
    projectId: string;
    priority: Priority;
    status: TaskStatus;
    dueDate: string;
  }) => void;
  onClose: () => void;
}

function TaskFormBody({ task, projects, onSave, onClose }: Omit<TaskFormModalProps, 'open'>) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [projectId, setProjectId] = useState(task?.projectId ?? projects[0]?.id ?? '');
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium');
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo');
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Task title is required.');
      return;
    }
    if (!projectId) {
      setError('Please select a project.');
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
    <div className="tf-backdrop" role="presentation" onClick={onClose}>
      <div
        className="tf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tf-task-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h2 id="tf-task-modal-title" style={{ margin: 0, fontSize: '1.15rem' }}>
            {task ? 'Edit Task' : 'New Task'}
          </h2>
          <button type="button" className="btn-icon" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
          <div>
            <label className="tf-field-label" htmlFor="axis-task-title">
              Task Title
            </label>
            <input
              id="axis-task-title"
              className="tf-input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Add webhook signature check"
              autoFocus
            />
            {error && <div className="tf-error">{error}</div>}
          </div>

          <div>
            <label className="tf-field-label" htmlFor="axis-task-desc">
              Description
            </label>
            <textarea
              id="axis-task-desc"
              className="tf-textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="tf-row-2">
            <div>
              <label className="tf-field-label" htmlFor="axis-task-proj">
                Project
              </label>
              <select
                id="axis-task-proj"
                className="tf-select"
                style={{ width: '100%' }}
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
              <label className="tf-field-label" htmlFor="axis-task-due">
                Due Date
              </label>
              <input
                id="axis-task-due"
                type="date"
                className="tf-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="tf-row-2">
            <div>
              <label className="tf-field-label" htmlFor="axis-task-prio">
                Priority
              </label>
              <select
                id="axis-task-prio"
                className="tf-select"
                style={{ width: '100%' }}
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="tf-field-label" htmlFor="axis-task-status">
                Status
              </label>
              <select
                id="axis-task-status"
                className="tf-select"
                style={{ width: '100%' }}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={projects.length === 0}>
              {task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TaskFormModal(props: TaskFormModalProps) {
  if (!props.open) return null;
  return (
    <TaskFormBody
      key={props.task?.id ?? 'new-task'}
      task={props.task}
      projects={props.projects}
      onSave={props.onSave}
      onClose={props.onClose}
    />
  );
}
