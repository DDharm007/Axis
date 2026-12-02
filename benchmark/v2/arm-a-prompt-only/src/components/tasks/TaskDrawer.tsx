import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  GitPullRequest,
  Link2,
  MessageSquare,
  Plus,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { TaskPriority, TaskStatus, TaskType } from '../../types/orbit';
import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_TYPE_META,
  formatRelativeTime,
  isTaskOverdue,
} from '../../utils/calculations';
import { Avatar, Button, ConfirmDialog, Drawer, LabelPill, PriorityBadge, StatusBadge } from '../ui/Primitives';

export const TaskDrawer: React.FC = () => {
  const {
    state,
    selectedTaskId,
    openTask,
    workspaceProjects,
    workspaceMembers,
    workspaceCycles,
    workspaceLabels,
    updateTask,
    deleteTask,
    toggleSubtask,
    addSubtask,
    deleteSubtask,
    addComment,
  } = useOrbit();

  const task = state.tasks.find((t) => t.id === selectedTaskId) ?? null;

  const [editingTitle, setEditingTitle] = useState('');
  const [editingDesc, setEditingDesc] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (task) {
      setEditingTitle(task.title);
      setEditingDesc(task.description);
      setNewSubtask('');
      setNewComment('');
    }
  }, [task?.id]);

  if (!task) return null;

  const project = state.projects.find((p) => p.id === task.projectId);
  const milestones = state.milestones.filter((m) => m.projectId === task.projectId);
  const overdue = isTaskOverdue(task);
  const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

  const toggleLabel = (name: string) => {
    const next = task.labels.includes(name)
      ? task.labels.filter((l) => l !== name)
      : [...task.labels, name];
    updateTask(task.id, { labels: next });
  };

  return (
    <>
      <Drawer open={Boolean(task)} onClose={() => openTask(null)} title={`${task.id} Details`}>
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b orbit-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded orbit-elevated text-indigo-400">
              {task.id}
            </span>
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {overdue && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
                Overdue
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete task"
              className="text-rose-400 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
            <button
              type="button"
              onClick={() => openTask(null)}
              aria-label="Close drawer"
              className="h-7 w-7 rounded-lg inline-flex items-center justify-center orbit-text-secondary orbit-hover cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Title & Description */}
          <div className="space-y-3">
            <input
              value={editingTitle}
              onChange={(e) => setEditingTitle(e.target.value)}
              onBlur={() => {
                const clean = editingTitle.trim();
                if (clean && clean !== task.title) {
                  updateTask(task.id, { title: clean });
                } else {
                  setEditingTitle(task.title);
                }
              }}
              aria-label="Task title"
              className="w-full bg-transparent text-lg font-semibold orbit-text-primary focus:outline-none border-b border-transparent focus:border-indigo-500 pb-1"
            />
            <textarea
              rows={4}
              value={editingDesc}
              onChange={(e) => setEditingDesc(e.target.value)}
              onBlur={() => {
                if (editingDesc !== task.description) {
                  updateTask(task.id, { description: editingDesc });
                }
              }}
              placeholder="Add engineering specification, acceptance criteria, or telemetry links..."
              className="w-full rounded-xl orbit-elevated border orbit-border px-3.5 py-2.5 text-sm orbit-text-secondary focus:orbit-text-primary focus:outline-none focus:border-indigo-500 leading-relaxed"
            />
          </div>

          {/* Properties Grid */}
          <div className="orbit-elevated rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Status
              </label>
              <select
                value={task.status}
                onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
              >
                {Object.entries(TASK_STATUS_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Priority
              </label>
              <select
                value={task.priority}
                onChange={(e) => updateTask(task.id, { priority: e.target.value as TaskPriority })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
              >
                {Object.entries(TASK_PRIORITY_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Assignee
              </label>
              <select
                value={task.assigneeId ?? ''}
                onChange={(e) => updateTask(task.id, { assigneeId: e.target.value || null })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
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
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Type
              </label>
              <select
                value={task.type}
                onChange={(e) => updateTask(task.id, { type: e.target.value as TaskType })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
              >
                {Object.entries(TASK_TYPE_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Story Points
              </label>
              <select
                value={task.storyPoints}
                onChange={(e) => updateTask(task.id, { storyPoints: Number(e.target.value) })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs font-mono orbit-text-primary"
              >
                {[1, 2, 3, 5, 8, 13].map((p) => (
                  <option key={p} value={p}>
                    {p} pts
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Project
              </label>
              <select
                value={task.projectId}
                onChange={(e) => updateTask(task.id, { projectId: e.target.value, milestoneId: undefined })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
              >
                {workspaceProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Milestone
              </label>
              <select
                value={task.milestoneId ?? ''}
                onChange={(e) => updateTask(task.id, { milestoneId: e.target.value || undefined })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
              >
                <option value="">None</option>
                {milestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Cycle
              </label>
              <select
                value={task.cycleId ?? ''}
                onChange={(e) => updateTask(task.id, { cycleId: e.target.value || undefined })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
              >
                <option value="">Backlog</option>
                {workspaceCycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={task.dueDate}
                onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
                className="w-full h-8 rounded-lg orbit-surface border orbit-border px-2 text-xs font-mono orbit-text-primary"
              />
            </div>
          </div>

          {/* Labels & PR Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {workspaceLabels.map((lbl) => {
                const active = task.labels.includes(lbl.name);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => toggleLabel(lbl.name)}
                    className={`cursor-pointer transition-opacity ${active ? 'opacity-100' : 'opacity-40 hover:opacity-80'}`}
                  >
                    <LabelPill name={lbl.name} color={lbl.color} />
                  </button>
                );
              })}
            </div>
            {task.prNumber && (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg orbit-elevated text-cyan-400">
                <GitPullRequest className="h-3.5 w-3.5" />
                PR {task.prNumber}
              </span>
            )}
          </div>

          {/* Blockers */}
          {task.blockedByIds.length > 0 && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-rose-300">
                <Link2 className="h-4 w-4 shrink-0" />
                <span>
                  Blocked by:{' '}
                  {task.blockedByIds.map((bid) => (
                    <button
                      key={bid}
                      type="button"
                      onClick={() => openTask(bid)}
                      className="font-mono underline hover:text-white mr-2 cursor-pointer"
                    >
                      {bid}
                    </button>
                  ))}
                </span>
              </div>
            </div>
          )}

          {/* Subtasks Checklist */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider orbit-text-secondary">
                Subtasks ({doneSubtasks}/{task.subtasks.length})
              </h3>
            </div>
            <div className="space-y-1.5">
              {task.subtasks.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 rounded-lg orbit-elevated px-3 py-2 group"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubtask(task.id, st.id)}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {st.completed ? (
                      <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 orbit-text-muted shrink-0" />
                    )}
                    <span
                      className={`text-xs truncate ${
                        st.completed ? 'line-through orbit-text-muted' : 'orbit-text-primary'
                      }`}
                    >
                      {st.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSubtask(task.id, st.id)}
                    aria-label="Remove subtask"
                    className="opacity-0 group-hover:opacity-100 orbit-text-muted hover:text-rose-400 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSubtask.trim()) return;
                addSubtask(task.id, newSubtask);
                setNewSubtask('');
              }}
              className="flex items-center gap-2"
            >
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add a technical subtask..."
                className="flex-1 h-8 rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-primary focus:outline-none focus:border-indigo-500"
              />
              <Button type="submit" size="xs" variant="secondary" leftIcon={<Plus className="h-3 w-3" />}>
                Add
              </Button>
            </form>
          </div>

          {/* Comments */}
          <div className="space-y-3 pt-2 border-t orbit-border">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-3.5 w-3.5 orbit-text-muted" />
              <h3 className="text-xs font-semibold uppercase tracking-wider orbit-text-secondary">
                Engineering Discussion ({task.comments.length})
              </h3>
            </div>

            <div className="space-y-2.5">
              {task.comments.length === 0 ? (
                <p className="text-xs orbit-text-muted">No comments yet. Share context, PR links, or test results.</p>
              ) : (
                task.comments.map((cm) => {
                  const author = state.members.find((m) => m.id === cm.authorId);
                  return (
                    <div key={cm.id} className="orbit-elevated rounded-xl p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Avatar member={author} size="xs" />
                          <span className="text-xs font-medium orbit-text-primary">
                            {author?.name ?? 'Team Member'}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono orbit-text-muted">
                          {formatRelativeTime(cm.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs orbit-text-secondary leading-relaxed">{cm.body}</p>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newComment.trim()) return;
                addComment(task.id, newComment);
                setNewComment('');
              }}
              className="flex items-center gap-2"
            >
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment or status update..."
                className="flex-1 h-9 rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-primary focus:outline-none focus:border-indigo-500"
              />
              <Button type="submit" size="sm" variant="primary" leftIcon={<Send className="h-3.5 w-3.5" />}>
                Post
              </Button>
            </form>
          </div>

          {/* Metadata Footer */}
          <div className="pt-3 border-t orbit-border flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono orbit-text-muted">
            <span>Project: {project?.name ?? '—'}</span>
            <span>Updated {formatRelativeTime(task.updatedAt)}</span>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => deleteTask(task.id)}
        title={`Delete ${task.id}?`}
        description={`This will permanently remove "${task.title}" and its subtasks and comments.`}
        confirmLabel="Delete Task"
      />
    </>
  );
};
