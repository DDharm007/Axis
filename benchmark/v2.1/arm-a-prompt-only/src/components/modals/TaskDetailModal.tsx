import React, { useEffect, useId, useState } from 'react';
import { CheckSquare, MessageSquare, Plus, Trash2, X } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { TaskPriority, TaskStatus, TaskType } from '../../types/orbit';
import { formatRelativeTime } from '../../utils/calculations';
import { MemberAvatar } from '../ui/Badges';
import { ModalDialog } from '../ui/ModalDialog';

export function TaskDetailModal({
  taskId,
  onClose,
}: {
  taskId: string | null;
  onClose: () => void;
}) {
  const {
    state,
    workspaceProjects,
    workspaceMilestones,
    workspaceMembers,
    updateTask,
    deleteTask,
    addTaskComment,
    toggleChecklistItem,
    addChecklistItem,
    deleteChecklistItem,
    pushToast,
  } = useOrbit();

  const task = state.tasks.find((t) => t.id === taskId) ?? null;
  const baseId = useId();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setNewCheckItem('');
      setNewLabel('');
      setCommentBody('');
      setConfirmDelete(false);
    }
  }, [task?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!task) return null;

  const project = workspaceProjects.find((p) => p.id === task.projectId);
  const projectMilestones = workspaceMilestones.filter((m) => m.projectId === task.projectId);

  const commitTitle = () => {
    const trimmed = title.trim();
    if (trimmed.length >= 3 && trimmed !== task.title) {
      updateTask(task.id, { title: trimmed });
      pushToast({ title: `${task.key} title updated`, tone: 'info' });
    } else {
      setTitle(task.title);
    }
  };

  const commitDescription = () => {
    if (description.trim() !== task.description) {
      updateTask(task.id, { description: description.trim() });
    }
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckItem.trim()) return;
    addChecklistItem(task.id, newCheckItem);
    setNewCheckItem('');
  };

  const handleAddLabel = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = newLabel.trim().toLowerCase();
    if (!tag) return;
    if (!task.labels.includes(tag)) {
      updateTask(task.id, { labels: [...task.labels, tag] });
    }
    setNewLabel('');
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    addTaskComment(task.id, commentBody, workspaceMembers[0]?.id);
    setCommentBody('');
  };

  const checklistDone = task.checklist.filter((c) => c.done).length;

  return (
    <ModalDialog
      open={Boolean(task)}
      onClose={onClose}
      wide
      title={`${task.key} · ${project?.name ?? 'Task Inspector'}`}
      subtitle={`Updated ${formatRelativeTime(task.updatedAt)} • ${task.estimatePoints} pts`}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-5 lg:col-span-2">
          <div>
            <label htmlFor={`${baseId}-title`} className="sr-only">
              Task title
            </label>
            <input
              id={`${baseId}-title`}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={commitTitle}
              className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1.5 font-display text-base font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-subtle)] focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)]"
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-desc`}
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]"
            >
              Description
            </label>
            <textarea
              id={`${baseId}-desc`}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={commitDescription}
              placeholder="Add technical details, links, or reproduction steps..."
              className="w-full rounded-lg border px-3 py-2 text-sm leading-relaxed text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          {/* Checklist */}
          <section aria-label="Subtasks checklist" className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Checklist ({checklistDone}/{task.checklist.length})
              </h2>
            </div>

            {task.checklist.length > 0 && (
              <ul className="space-y-1.5">
                {task.checklist.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                  >
                    <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleChecklistItem(task.id, item.id)}
                        className="h-4 w-4 rounded"
                      />
                      <span
                        className={
                          item.done
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }
                      >
                        {item.text}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteChecklistItem(task.id, item.id)}
                      aria-label={`Remove checklist item ${item.text}`}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddChecklist} className="flex gap-2">
              <input
                type="text"
                value={newCheckItem}
                onChange={(e) => setNewCheckItem(e.target.value)}
                placeholder="Add subtask or verification step..."
                aria-label="New checklist item"
                className="flex-1 rounded-lg border px-3 py-1.5 text-sm text-[var(--text-primary)]"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
            </form>
          </section>

          {/* Comments */}
          <section aria-label="Engineering discussion" className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Activity & Notes ({task.comments.length})
            </h2>

            {task.comments.length > 0 ? (
              <ul className="space-y-2.5">
                {task.comments.map((cm) => {
                  const author = state.members.find((m) => m.id === cm.authorId);
                  return (
                    <li
                      key={cm.id}
                      className="rounded-lg border p-3"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MemberAvatar member={author} size="xs" />
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {author?.name ?? 'Engineer'}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {formatRelativeTime(cm.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)]">{cm.body}</p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">No engineering notes yet.</p>
            )}

            <form onSubmit={handlePostComment} className="flex gap-2">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Post an engineering note or PR reference..."
                aria-label="Add comment"
                className="flex-1 rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              />
              <button
                type="submit"
                className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Post
              </button>
            </form>
          </section>
        </div>

        {/* Metadata Sidebar */}
        <aside className="space-y-3.5 rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
          <div>
            <label htmlFor={`${baseId}-status`} className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Status
            </label>
            <select
              id={`${baseId}-status`}
              value={task.status}
              onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
              className="w-full rounded-lg border px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="backlog">Backlog</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="blocked">Blocked</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-priority`} className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Priority
            </label>
            <select
              id={`${baseId}-priority`}
              value={task.priority}
              onChange={(e) => updateTask(task.id, { priority: e.target.value as TaskPriority })}
              className="w-full rounded-lg border px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="urgent">P0 · Urgent</option>
              <option value="high">P1 · High</option>
              <option value="medium">P2 · Medium</option>
              <option value="low">P3 · Low</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-type`} className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Type
            </label>
            <select
              id={`${baseId}-type`}
              value={task.type}
              onChange={(e) => updateTask(task.id, { type: e.target.value as TaskType })}
              className="w-full rounded-lg border px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="feature">Feature</option>
              <option value="bug">Bug</option>
              <option value="chore">Chore</option>
              <option value="incident">Incident</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-assignee`} className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Assignee
            </label>
            <select
              id={`${baseId}-assignee`}
              value={task.assigneeId ?? ''}
              onChange={(e) => updateTask(task.id, { assigneeId: e.target.value || undefined })}
              className="w-full rounded-lg border px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="">Unassigned</option>
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-milestone`} className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Milestone
            </label>
            <select
              id={`${baseId}-milestone`}
              value={task.milestoneId ?? ''}
              onChange={(e) => updateTask(task.id, { milestoneId: e.target.value || undefined })}
              className="w-full rounded-lg border px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="">No milestone</option>
              {projectMilestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={`${baseId}-points`} className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Points
              </label>
              <input
                id={`${baseId}-points`}
                type="number"
                min={1}
                max={21}
                value={task.estimatePoints}
                onChange={(e) =>
                  updateTask(task.id, {
                    estimatePoints: Math.max(1, Math.min(21, Number(e.target.value) || 1)),
                  })
                }
                className="w-full rounded-lg border px-2.5 py-1.5 text-sm text-[var(--text-primary)] font-mono-tech"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-due`} className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Due Date
              </label>
              <input
                id={`${baseId}-due`}
                type="date"
                value={task.dueDate}
                onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
                className="w-full rounded-lg border px-2 py-1.5 text-xs text-[var(--text-primary)] font-mono-tech"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>

          {/* Labels */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">Labels</span>
            <div className="flex flex-wrap gap-1.5">
              {task.labels.map((label) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs text-[var(--text-secondary)]"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
                >
                  {label}
                  <button
                    type="button"
                    onClick={() =>
                      updateTask(task.id, { labels: task.labels.filter((l) => l !== label) })
                    }
                    aria-label={`Remove label ${label}`}
                    className="hover:text-rose-400"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            <form onSubmit={handleAddLabel} className="mt-2 flex gap-1.5">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="+ label"
                aria-label="Add label"
                className="w-full rounded-md border px-2 py-1 text-xs text-[var(--text-primary)]"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </form>
          </div>

          {/* Delete */}
          <div className="border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete Task
              </button>
            ) : (
              <div className="space-y-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5">
                <p className="text-xs font-medium text-rose-300">
                  Permanently delete {task.key}?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      deleteTask(task.id);
                      onClose();
                    }}
                    className="flex-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 rounded-md border px-2.5 py-1 text-xs text-[var(--text-primary)]"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </ModalDialog>
  );
}
