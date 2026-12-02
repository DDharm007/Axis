import { useState, type FormEvent } from 'react';
import { Bell, CheckCheck, MessageSquare, Plus, Search, Trash2, X } from 'lucide-react';
import {
  COLOR_SWATCHES,
  type EngineeringTask,
  type NavPage,
  type NotificationItem,
  type Project,
  type ProjectHealth,
  type ProjectStatus,
  type TaskPriority,
  type TaskStatus,
  type TeamMember,
  type Workspace,
} from '../types';

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  danger = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="orb-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="orb-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="confirm-title" style={{ margin: 0, fontSize: '1.08rem' }}>
            {title}
          </h2>
          <button type="button" className="btn-icon" aria-label="Close confirmation" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{message}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (payload: Omit<Workspace, 'id' | 'createdAt'>) => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState(COLOR_SWATCHES[0]!.hex);
  const [error, setError] = useState('');

  if (!open) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Workspace name is required.');
      return;
    }
    const cleanSlug =
      slug.trim().toUpperCase().slice(0, 6) ||
      name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) ||
      'ORB';
    onSave({ name: name.trim(), slug: cleanSlug, description: description.trim(), accentColor });
    setName('');
    setSlug('');
    setDescription('');
    setError('');
  };

  return (
    <div className="orb-backdrop" role="presentation" onClick={onClose}>
      <div
        className="orb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ws-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 id="ws-modal-title" style={{ margin: 0, fontSize: '1.1rem' }}>
            Create Engineering Workspace
          </h2>
          <button type="button" className="btn-icon" aria-label="Close workspace dialog" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {error && <div role="alert" className="orb-alert">{error}</div>}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Workspace Name
            <input
              className="orb-input"
              aria-label="Workspace Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Data Platform"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Key Prefix
            <input
              className="orb-input mono"
              aria-label="Workspace Prefix"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="DATA"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Description
            <textarea
              className="orb-textarea"
              aria-label="Workspace Description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {COLOR_SWATCHES.map((s) => (
              <button
                key={s.hex}
                type="button"
                aria-label={`Color ${s.name}`}
                onClick={() => setAccentColor(s.hex)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  background: s.hex,
                  border: accentColor === s.hex ? '2px solid var(--text)' : '2px solid transparent',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Workspace
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProjectModal({
  open,
  editing,
  members,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Project | null;
  members: TeamMember[];
  onClose: () => void;
  onSave: (payload: Omit<Project, 'id' | 'workspaceId' | 'updatedAt'>) => void;
}) {
  const [name, setName] = useState(editing?.name ?? '');
  const [summary, setSummary] = useState(editing?.summary ?? '');
  const [status, setStatus] = useState<ProjectStatus>(editing?.status ?? 'active');
  const [health, setHealth] = useState<ProjectHealth>(editing?.health ?? 'on_track');
  const [leadId, setLeadId] = useState(editing?.leadId ?? members[0]?.id ?? 'm-1');
  const [color, setColor] = useState(editing?.color ?? COLOR_SWATCHES[0]!.hex);
  const [startDate, setStartDate] = useState(
    () => editing?.startDate ?? new Date().toISOString().slice(0, 10),
  );
  const [targetDate, setTargetDate] = useState(editing?.targetDate ?? '');
  const [error, setError] = useState('');

  if (!open) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    onSave({
      name: name.trim(),
      summary: summary.trim(),
      status,
      health,
      leadId,
      color,
      startDate,
      targetDate,
    });
  };

  return (
    <div className="orb-backdrop" role="presentation" onClick={onClose}>
      <div
        className="orb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="proj-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 id="proj-modal-title" style={{ margin: 0, fontSize: '1.1rem' }}>
            {editing ? 'Edit Project' : 'New Project'}
          </h2>
          <button type="button" className="btn-icon" aria-label="Close project dialog" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {error && <div role="alert" className="orb-alert">{error}</div>}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Project Name
            <input
              className="orb-input"
              aria-label="Project Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Distributed Cache v2"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Summary
            <textarea
              className="orb-textarea"
              aria-label="Project Summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </label>
          <div className="orb-grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Status
              <select className="orb-select" aria-label="Project Status" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="at_risk">At Risk</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Health
              <select className="orb-select" aria-label="Project Health" value={health} onChange={(e) => setHealth(e.target.value as ProjectHealth)}>
                <option value="on_track">On Track</option>
                <option value="at_risk">At Risk</option>
                <option value="off_track">Off Track</option>
              </select>
            </label>
          </div>
          <div className="orb-grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Target Date
              <input className="orb-input" type="date" aria-label="Project Target Date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Owner
              <select className="orb-select" aria-label="Project Owner" value={leadId} onChange={(e) => setLeadId(e.target.value)}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </label>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {COLOR_SWATCHES.map((s) => (
              <button
                key={s.hex}
                type="button"
                role="radio"
                aria-checked={color === s.hex}
                aria-label={`Project color ${s.name}`}
                onClick={() => setColor(s.hex)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  background: s.hex,
                  border: color === s.hex ? '2px solid var(--text)' : '2px solid transparent',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <input type="hidden" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TaskModal({
  open,
  editing,
  defaultProjectId,
  projects,
  members,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: EngineeringTask | null;
  defaultProjectId?: string;
  projects: Project[];
  members: TeamMember[];
  onClose: () => void;
  onSave: (payload: Omit<EngineeringTask, 'id' | 'key' | 'workspaceId' | 'comments' | 'updatedAt'>) => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [projectId, setProjectId] = useState(editing?.projectId ?? defaultProjectId ?? projects[0]?.id ?? '');
  const [status, setStatus] = useState<TaskStatus>(editing?.status ?? 'todo');
  const [priority, setPriority] = useState<TaskPriority>(editing?.priority ?? 'medium');
  const [assigneeId, setAssigneeId] = useState(editing?.assigneeId ?? members[0]?.id ?? '');
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? '');
  const [labelsRaw, setLabelsRaw] = useState(editing?.labels.join(', ') ?? 'engineering');
  const [estimateHours, setEstimateHours] = useState(String(editing?.estimateHours ?? 8));
  const [error, setError] = useState('');

  if (!open) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    if (!projectId) {
      setError('Select a target project.');
      return;
    }
    onSave({
      title: title.trim(),
      description: description.trim(),
      projectId,
      status,
      priority,
      assigneeId,
      dueDate,
      labels: labelsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      estimateHours: Math.max(1, Number(estimateHours) || 4),
    });
  };

  return (
    <div className="orb-backdrop" role="presentation" onClick={onClose}>
      <div
        className="orb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 id="task-modal-title" style={{ margin: 0, fontSize: '1.1rem' }}>
            {editing ? `Edit ${editing.key}` : 'Create Engineering Task'}
          </h2>
          <button type="button" className="btn-icon" aria-label="Close task dialog" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {error && <div role="alert" className="orb-alert">{error}</div>}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Task Title
            <input
              className="orb-input"
              aria-label="Task Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Add circuit breaker fallback telemetry"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Description
            <textarea
              className="orb-textarea"
              aria-label="Task Description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div className="orb-grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Project
              <select className="orb-select" aria-label="Task Project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Assignee
              <select className="orb-select" aria-label="Task Assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="orb-grid-3">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Status
              <select className="orb-select" aria-label="Task Status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                <option value="backlog">Backlog</option>
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Priority
              <select className="orb-select" aria-label="Task Priority" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Estimate (hrs)
              <input className="orb-input" type="number" min={1} max={120} aria-label="Estimate Hours" value={estimateHours} onChange={(e) => setEstimateHours(e.target.value)} />
            </label>
          </div>
          <div className="orb-grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Due Date
              <input className="orb-input" type="date" aria-label="Task Due Date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Labels (comma separated)
              <input className="orb-input" aria-label="Task Labels" value={labelsRaw} onChange={(e) => setLabelsRaw(e.target.value)} />
            </label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editing ? 'Save Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TaskDetailDrawer({
  task,
  projects,
  members,
  onClose,
  onUpdate,
  onAddComment,
  onDelete,
}: {
  task: EngineeringTask | null;
  projects: Project[];
  members: TeamMember[];
  onClose: () => void;
  onUpdate: (patch: Partial<EngineeringTask>) => void;
  onAddComment: (body: string) => void;
  onDelete: () => void;
}) {
  const [comment, setComment] = useState('');
  if (!task) return null;

  const proj = projects.find((p) => p.id === task.projectId);
  const memberMap = new Map(members.map((m) => [m.id, m]));

  return (
    <div className="orb-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="orb-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Task details for ${task.key}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="badge badge-accent mono">{task.key}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn-icon danger" aria-label="Delete open task" onClick={onDelete}>
              <Trash2 size={16} />
            </button>
            <button type="button" className="btn-icon" aria-label="Close task detail drawer" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{task.title}</h2>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          {task.description || 'No description provided.'}
        </p>

        <div className="orb-grid-2">
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
            Status
            <select
              className="orb-select"
              aria-label="Detail Status"
              value={task.status}
              onChange={(e) => onUpdate({ status: e.target.value as TaskStatus })}
            >
              <option value="backlog">Backlog</option>
              <option value="todo">Todo</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
            Priority
            <select
              className="orb-select"
              aria-label="Detail Priority"
              value={task.priority}
              onChange={(e) => onUpdate({ priority: e.target.value as TaskPriority })}
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
            Assignee
            <select
              className="orb-select"
              aria-label="Detail Assignee"
              value={task.assigneeId}
              onChange={(e) => onUpdate({ assigneeId: e.target.value })}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </label>
          <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <span style={{ color: 'var(--text-soft)', fontWeight: 600 }}>Project</span>
            <span>{proj?.name ?? 'Unknown'}</span>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageSquare size={15} /> Activity & Comments ({task.comments.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
            {task.comments.length === 0 ? (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>No engineering notes yet.</span>
            ) : (
              task.comments.map((c) => (
                <div key={c.id} className="orb-card" style={{ padding: 10 }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', marginBottom: 3 }}>
                    {memberMap.get(c.authorId)?.name ?? 'Team Member'} · {c.createdAt.slice(0, 10)}
                  </div>
                  <div style={{ fontSize: '0.85rem' }}>{c.body}</div>
                </div>
              ))
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!comment.trim()) return;
              onAddComment(comment.trim());
              setComment('');
            }}
            style={{ display: 'flex', gap: 6 }}
          >
            <input
              className="orb-input"
              style={{ flex: 1 }}
              aria-label="Add engineering note"
              placeholder="Write a comment or debug note..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Post
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}

export function NotificationDrawer({
  open,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}: {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: string, read: boolean) => void;
  onMarkAllRead: () => void;
  onNavigate: (page: NavPage) => void;
}) {
  if (!open) return null;
  return (
    <div className="orb-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="orb-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Notification Center"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} /> Notifications
          </h2>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onMarkAllRead}>
              <CheckCheck size={14} /> Mark all read
            </button>
            <button type="button" className="btn-icon" aria-label="Close notifications" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>
        {notifications.length === 0 ? (
          <div className="orb-empty">All caught up — zero notifications in this workspace.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                className="orb-card"
                style={{
                  padding: 12,
                  borderLeft: n.read ? '1px solid var(--border)' : '3px solid var(--accent)',
                  opacity: n.read ? 0.78 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: '0.88rem' }}>{n.title}</strong>
                  <button
                    type="button"
                    className="btn-icon"
                    style={{ fontSize: '0.75rem', padding: '2px 6px' }}
                    onClick={() => onMarkRead(n.id, !n.read)}
                  >
                    {n.read ? 'Mark unread' : 'Mark read'}
                  </button>
                </div>
                <p style={{ margin: '4px 0 8px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>{n.detail}</p>
                {n.targetPage && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                    onClick={() => {
                      onMarkRead(n.id, true);
                      onNavigate(n.targetPage!);
                      onClose();
                    }}
                  >
                    Open view →
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}

export function CommandPalette({
  open,
  projects,
  tasks,
  onClose,
  onNavigate,
  onQuickCreateTask,
  onOpenTask,
}: {
  open: boolean;
  projects: Project[];
  tasks: EngineeringTask[];
  onClose: () => void;
  onNavigate: (page: NavPage) => void;
  onQuickCreateTask: () => void;
  onOpenTask: (task: EngineeringTask) => void;
}) {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const q = query.trim().toLowerCase();
  const routes: Array<{ page: NavPage; label: string }> = [
    { page: 'command-center', label: 'Go to Command Center' },
    { page: 'workspaces', label: 'Go to Workspaces' },
    { page: 'projects', label: 'Go to Projects Portfolio' },
    { page: 'board', label: 'Go to Kanban Board' },
    { page: 'tasks', label: 'Go to Task Table' },
    { page: 'roadmap', label: 'Go to Roadmap Timeline' },
    { page: 'team', label: 'Go to Team Workload' },
    { page: 'analytics', label: 'Go to Engineering Analytics' },
    { page: 'settings', label: 'Go to Settings' },
  ];

  const matchingRoutes = routes.filter((r) => !q || r.label.toLowerCase().includes(q));
  const matchingTasks = tasks
    .filter((t) => !q || t.title.toLowerCase().includes(q) || t.key.toLowerCase().includes(q))
    .slice(0, 6);
  const matchingProjects = projects
    .filter((p) => !q || p.name.toLowerCase().includes(q))
    .slice(0, 4);

  return (
    <div className="orb-backdrop" role="presentation" onClick={onClose}>
      <div
        className="orb-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Global Search and Command Palette"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
          <Search size={17} style={{ color: 'var(--text-soft)' }} />
          <input
            autoFocus
            className="orb-input"
            style={{ border: 'none', flex: 1, padding: 4 }}
            aria-label="Command palette search"
            placeholder="Search tasks, projects, or jump to view..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn-icon" aria-label="Close command palette" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ justifyContent: 'flex-start' }}
            onClick={() => {
              onClose();
              onQuickCreateTask();
            }}
          >
            <Plus size={15} /> Quick Action: Create New Engineering Task
          </button>

          {matchingRoutes.length > 0 && (
            <div>
              <div className="orb-nav-group-label">Navigation</div>
              {matchingRoutes.slice(0, 5).map((r) => (
                <button
                  key={r.page}
                  type="button"
                  className="orb-nav-btn"
                  onClick={() => {
                    onNavigate(r.page);
                    onClose();
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}

          {matchingProjects.length > 0 && (
            <div>
              <div className="orb-nav-group-label">Projects</div>
              {matchingProjects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="orb-nav-btn"
                  onClick={() => {
                    onNavigate('projects');
                    onClose();
                  }}
                >
                  <span>{p.name}</span>
                  <span className="badge badge-neutral">{p.health.replace('_', ' ')}</span>
                </button>
              ))}
            </div>
          )}

          {matchingTasks.length > 0 && (
            <div>
              <div className="orb-nav-group-label">Engineering Tasks</div>
              {matchingTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="orb-nav-btn"
                  onClick={() => {
                    onOpenTask(t);
                    onClose();
                  }}
                >
                  <span>
                    <code className="mono" style={{ marginRight: 6 }}>{t.key}</code>
                    {t.title}
                  </span>
                  <span className="badge badge-neutral">{t.priority}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
