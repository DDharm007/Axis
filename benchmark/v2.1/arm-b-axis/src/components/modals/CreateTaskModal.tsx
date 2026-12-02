import React, { useEffect, useState } from 'react';
import { useOrbit } from '../../store/OrbitContext';
import type { TaskPriority, TaskStatus } from '../../types/orbit';
import { Button, Modal } from '../ui/Primitives';

export const CreateTaskModal: React.FC = () => {
  const {
    newTaskModalOpen,
    newTaskDefaultStatus,
    closeNewTaskModal,
    workspaceProjects,
    workspaceMembers,
    createTask,
  } = useOrbit();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(workspaceProjects[0]?.id ?? '');
  const [status, setStatus] = useState<TaskStatus>(newTaskDefaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [assigneeId, setAssigneeId] = useState(workspaceMembers[0]?.id ?? '');
  const [storyPoints, setStoryPoints] = useState(3);
  const [estimateHours, setEstimateHours] = useState(6);
  const [dueDate, setDueDate] = useState('2026-12-10');
  const [labelsInput, setLabelsInput] = useState('engineering');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (newTaskModalOpen) {
      setStatus(newTaskDefaultStatus);
      setProjectId((prev) =>
        workspaceProjects.some((p) => p.id === prev) ? prev : workspaceProjects[0]?.id ?? '',
      );
      setError(null);
    }
  }, [newTaskModalOpen, newTaskDefaultStatus, workspaceProjects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createTask({
      title,
      description,
      projectId,
      status,
      priority,
      assigneeId,
      storyPoints,
      estimateHours,
      dueDate,
      labels: labelsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    if (!res.ok) {
      setError(res.error ?? 'Validation failed.');
      return;
    }
    setTitle('');
    setDescription('');
    setError(null);
    closeNewTaskModal();
  };

  return (
    <Modal open={newTaskModalOpen} title="Create Engineering Task" onClose={closeNewTaskModal}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {error && (
          <div role="alert" className="orb-badge orb-badge-err" style={{ width: 'fit-content' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label htmlFor="new-task-title" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            Task Title *
          </label>
          <input
            id="new-task-title"
            className="orb-input"
            placeholder="e.g., Harden retry backoff in edge ingestion worker"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label htmlFor="new-task-desc" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            Description
          </label>
          <textarea
            id="new-task-desc"
            className="orb-textarea"
            placeholder="Acceptance context, edge cases, or verification notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="orb-grid-2" style={{ gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-task-project" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Project
            </label>
            <select
              id="new-task-project"
              className="orb-select"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              {workspaceProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-task-assignee" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Assignee
            </label>
            <select
              id="new-task-assignee"
              className="orb-select"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="orb-grid-2" style={{ gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-task-status" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Status
            </label>
            <select
              id="new-task-status"
              className="orb-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              <option value="backlog">Backlog</option>
              <option value="todo">Todo</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-task-priority" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Priority
            </label>
            <select
              id="new-task-priority"
              className="orb-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="orb-grid-3" style={{ gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-task-points" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Story Points
            </label>
            <input
              id="new-task-points"
              type="number"
              min={1}
              max={21}
              className="orb-input"
              value={storyPoints}
              onChange={(e) => setStoryPoints(Math.max(1, Number(e.target.value) || 1))}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-task-hours" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Estimate (h)
            </label>
            <input
              id="new-task-hours"
              type="number"
              min={1}
              max={80}
              className="orb-input"
              value={estimateHours}
              onChange={(e) => setEstimateHours(Math.max(1, Number(e.target.value) || 1))}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-task-due" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Due Date
            </label>
            <input
              id="new-task-due"
              type="date"
              className="orb-input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label htmlFor="new-task-labels" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            Labels (comma separated)
          </label>
          <input
            id="new-task-labels"
            className="orb-input"
            value={labelsInput}
            onChange={(e) => setLabelsInput(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
          <Button variant="secondary" onClick={closeNewTaskModal}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Create Task
          </Button>
        </div>
      </form>
    </Modal>
  );
};
