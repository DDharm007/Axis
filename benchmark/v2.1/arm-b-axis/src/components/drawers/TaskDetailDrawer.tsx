import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { TaskPriority, TaskStatus } from '../../types/orbit';
import { isTaskOverdue } from '../../utils/calculations';
import { Button, ConfirmDialog, PriorityBadge, StatusBadge } from '../ui/Primitives';

export const TaskDetailDrawer: React.FC = () => {
  const {
    state,
    workspaceProjects,
    workspaceMembers,
    selectedTaskId,
    openTaskDrawer,
    updateTask,
    deleteTask,
    toggleSubtask,
    addTaskComment,
  } = useOrbit();

  const [commentText, setCommentText] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const task = state.tasks.find((t) => t.id === selectedTaskId);
  if (!task) return null;

  const memberMap = new Map(workspaceMembers.map((m) => [m.id, m]));
  const overdue = isTaskOverdue(task);

  return (
    <>
      <div
        className="orb-drawer-backdrop"
        role="presentation"
        onClick={(e) => e.target === e.currentTarget && openTaskDrawer(null)}
      >
        <div className="orb-drawer" role="dialog" aria-modal="true" aria-label={`Task ${task.key} Details`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {task.key}
              </span>
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              {overdue && <span className="orb-badge orb-badge-err">Overdue</span>}
            </div>
            <Button variant="ghost" onClick={() => openTaskDrawer(null)} aria-label="Close detail drawer">
              <X size={16} />
            </Button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="detail-title" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Title
            </label>
            <input
              id="detail-title"
              className="orb-input"
              value={task.title}
              onChange={(e) => updateTask(task.id, { title: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="detail-desc" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Specification
            </label>
            <textarea
              id="detail-desc"
              className="orb-textarea"
              value={task.description}
              onChange={(e) => updateTask(task.id, { description: e.target.value })}
            />
          </div>

          <div className="orb-grid-2" style={{ gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="detail-status" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Workflow Status
              </label>
              <select
                id="detail-status"
                className="orb-select"
                value={task.status}
                onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
              >
                <option value="backlog">Backlog</option>
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="detail-priority" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Priority
              </label>
              <select
                id="detail-priority"
                className="orb-select"
                value={task.priority}
                onChange={(e) => updateTask(task.id, { priority: e.target.value as TaskPriority })}
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="detail-assignee" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Assignee
              </label>
              <select
                id="detail-assignee"
                className="orb-select"
                value={task.assigneeId}
                onChange={(e) => updateTask(task.id, { assigneeId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {workspaceMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="detail-project" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Project
              </label>
              <select
                id="detail-project"
                className="orb-select"
                value={task.projectId}
                onChange={(e) => updateTask(task.id, { projectId: e.target.value })}
              >
                {workspaceProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <strong style={{ fontSize: '0.84rem' }}>
              Subtasks ({task.subtasks.filter((s) => s.done).length}/{task.subtasks.length})
            </strong>
            {task.subtasks.length === 0 ? (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                No subtasks broken down yet.
              </span>
            ) : (
              task.subtasks.map((st) => (
                <label
                  key={st.id}
                  className="orb-card"
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={st.done}
                    onChange={() => toggleSubtask(task.id, st.id)}
                  />
                  <span
                    style={{
                      fontSize: '0.84rem',
                      textDecoration: st.done ? 'line-through' : 'none',
                      color: st.done ? 'var(--text-muted)' : 'var(--text-primary)',
                    }}
                  >
                    {st.title}
                  </span>
                </label>
              ))
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ fontSize: '0.84rem' }}>Engineering Notes ({task.comments.length})</strong>
            {task.comments.map((c) => (
              <div key={c.id} className="orb-card" style={{ padding: '9px 11px' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {memberMap.get(c.authorId)?.name ?? 'Engineer'}
                </div>
                <div style={{ fontSize: '0.85rem', marginTop: 2 }}>{c.body}</div>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="orb-input"
                style={{ flex: 1 }}
                aria-label="Add engineering note"
                placeholder="Post technical update or review note..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  addTaskComment(task.id, commentText);
                  setCommentText('');
                }}
              >
                Post
              </Button>
            </div>
          </div>

          <div
            style={{
              marginTop: 'auto',
              paddingTop: 12,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <Button
              variant="danger"
              leftIcon={<Trash2 size={14} />}
              onClick={() => setConfirmOpen(true)}
            >
              Delete Task
            </Button>
            <Button variant="primary" onClick={() => openTaskDrawer(null)}>
              Done
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={`Delete ${task.key}?`}
        description={`This permanently removes "${task.title}" from ${state.workspaces.find((w) => w.id === task.workspaceId)?.name ?? 'ORBIT'}.`}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          deleteTask(task.id);
        }}
      />
    </>
  );
};
