import React, { useEffect, useId, useState } from 'react';
import { useOrbit } from '../../store/OrbitContext';
import type { TaskPriority, TaskStatus, TaskType } from '../../types/orbit';
import { ModalDialog } from '../ui/ModalDialog';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  defaultStatus?: TaskStatus;
  defaultProjectId?: string;
}

export function CreateTaskModal({
  open,
  onClose,
  defaultStatus = 'todo',
  defaultProjectId,
}: CreateTaskModalProps) {
  const { workspaceProjects, workspaceMilestones, workspaceMembers, createTask } = useOrbit();
  const baseId = useId();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(defaultProjectId ?? workspaceProjects[0]?.id ?? '');
  const [milestoneId, setMilestoneId] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [type, setType] = useState<TaskType>('feature');
  const [assigneeId, setAssigneeId] = useState('');
  const [estimatePoints, setEstimatePoints] = useState(3);
  const [labelsInput, setLabelsInput] = useState('');
  const [startDate, setStartDate] = useState('2026-12-02');
  const [dueDate, setDueDate] = useState('2026-12-09');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setTitle('');
      setDescription('');
      setProjectId(defaultProjectId ?? workspaceProjects[0]?.id ?? '');
      setMilestoneId('');
      setStatus(defaultStatus);
      setPriority('medium');
      setType('feature');
      setAssigneeId('');
      setEstimatePoints(3);
      setLabelsInput('');
      setStartDate('2026-12-02');
      setDueDate('2026-12-09');
      setErrors({});
    }
  }, [open, defaultProjectId, defaultStatus, workspaceProjects]);

  const availableMilestones = workspaceMilestones.filter((m) => m.projectId === projectId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 3) {
      nextErrors.title = 'Enter a descriptive title of at least 3 characters.';
    }
    if (!projectId) {
      nextErrors.projectId = 'Select a project for this task.';
    }
    if (estimatePoints < 1 || estimatePoints > 21) {
      nextErrors.estimatePoints = 'Estimate points must be between 1 and 21.';
    }
    if (dueDate < startDate) {
      nextErrors.dueDate = 'Due date cannot be earlier than the start date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const labels = labelsInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 6);

    createTask({
      projectId,
      milestoneId: milestoneId || undefined,
      title,
      description,
      status,
      priority,
      type,
      assigneeId: assigneeId || undefined,
      estimatePoints,
      labels,
      startDate,
      dueDate,
    });
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Create Engineering Task"
      subtitle="Add a tracked issue, incident, or engineering deliverable to the active workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor={`${baseId}-title`}
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Task Title <span className="text-rose-400">*</span>
          </label>
          <input
            id={`${baseId}-title`}
            type="text"
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
            }}
            placeholder="e.g., Implement zero-downtime Envoy listener drain"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${baseId}-title-err` : undefined}
            className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: errors.title ? 'var(--rose)' : 'var(--border-strong)',
            }}
          />
          {errors.title && (
            <p id={`${baseId}-title-err`} className="mt-1 text-xs text-rose-400">
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${baseId}-desc`}
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Technical Specification / Context
          </label>
          <textarea
            id={`${baseId}-desc`}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe acceptance criteria, failure modes, or benchmark targets..."
            className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${baseId}-project`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Project <span className="text-rose-400">*</span>
            </label>
            <select
              id={`${baseId}-project`}
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setMilestoneId('');
              }}
              aria-invalid={Boolean(errors.projectId)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              {workspaceProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
            {errors.projectId && <p className="mt-1 text-xs text-rose-400">{errors.projectId}</p>}
          </div>

          <div>
            <label
              htmlFor={`${baseId}-milestone`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Milestone
            </label>
            <select
              id={`${baseId}-milestone`}
              value={milestoneId}
              onChange={(e) => setMilestoneId(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="">No milestone</option>
              {availableMilestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label
              htmlFor={`${baseId}-status`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Status
            </label>
            <select
              id={`${baseId}-status`}
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full rounded-lg border px-2.5 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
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
            <label
              htmlFor={`${baseId}-priority`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Priority
            </label>
            <select
              id={`${baseId}-priority`}
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-lg border px-2.5 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="urgent">P0 · Urgent</option>
              <option value="high">P1 · High</option>
              <option value="medium">P2 · Medium</option>
              <option value="low">P3 · Low</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-type`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Type
            </label>
            <select
              id={`${baseId}-type`}
              value={type}
              onChange={(e) => setType(e.target.value as TaskType)}
              className="w-full rounded-lg border px-2.5 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="feature">Feature</option>
              <option value="bug">Bug</option>
              <option value="chore">Chore</option>
              <option value="incident">Incident</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-points`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Points
            </label>
            <input
              id={`${baseId}-points`}
              type="number"
              min={1}
              max={21}
              value={estimatePoints}
              onChange={(e) => setEstimatePoints(Number(e.target.value) || 1)}
              className="w-full rounded-lg border px-2.5 py-2 text-sm text-[var(--text-primary)] font-mono-tech"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor={`${baseId}-assignee`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Assignee
            </label>
            <select
              id={`${baseId}-assignee`}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="">Unassigned</option>
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.squad})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-start`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Start Date
            </label>
            <input
              id={`${baseId}-start`}
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] font-mono-tech"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-due`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Due Date
            </label>
            <input
              id={`${baseId}-due`}
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: '' }));
              }}
              aria-invalid={Boolean(errors.dueDate)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] font-mono-tech"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: errors.dueDate ? 'var(--rose)' : 'var(--border-subtle)',
              }}
            />
            {errors.dueDate && <p className="mt-1 text-xs text-rose-400">{errors.dueDate}</p>}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${baseId}-labels`}
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Labels (comma-separated)
          </label>
          <input
            id={`${baseId}-labels`}
            type="text"
            value={labelsInput}
            onChange={(e) => setLabelsInput(e.target.value)}
            placeholder="e.g., rust, performance, tier-0"
            className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Create Task
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
