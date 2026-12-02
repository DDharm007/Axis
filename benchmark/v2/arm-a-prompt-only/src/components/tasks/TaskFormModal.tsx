import React, { useEffect, useState } from 'react';
import { useOrbit } from '../../store/OrbitContext';
import { TaskPriority, TaskStatus, TaskType } from '../../types/orbit';
import { TASK_PRIORITY_META, TASK_STATUS_META, TASK_TYPE_META, todayISO } from '../../utils/calculations';
import { Button, Modal } from '../ui/Primitives';

export const TaskFormModal: React.FC = () => {
  const {
    newTaskOptions,
    closeNewTaskModal,
    activeWorkspace,
    workspaceProjects,
    workspaceMembers,
    workspaceCycles,
    workspaceLabels,
    state,
    currentUser,
    createTask,
    openTask,
  } = useOrbit();

  const isOpen = newTaskOptions !== null;
  const activeCycle = workspaceCycles.find((c) => c.status === 'active') ?? workspaceCycles[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [type, setType] = useState<TaskType>('feature');
  const [projectId, setProjectId] = useState('');
  const [milestoneId, setMilestoneId] = useState('');
  const [cycleId, setCycleId] = useState('');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [storyPoints, setStoryPoints] = useState(3);
  const [startDate, setStartDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().slice(0, 10);
  });
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [prNumber, setPrNumber] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!newTaskOptions) return;
    setTitle('');
    setDescription('');
    setStatus(newTaskOptions.defaultStatus ?? 'todo');
    setPriority('medium');
    setType('feature');
    setProjectId(newTaskOptions.defaultProjectId ?? workspaceProjects[0]?.id ?? '');
    setMilestoneId('');
    setCycleId(activeCycle?.id ?? '');
    setAssigneeId(
      newTaskOptions.defaultAssigneeId !== undefined
        ? newTaskOptions.defaultAssigneeId ?? ''
        : currentUser.id
    );
    setStoryPoints(3);
    const today = todayISO();
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 5);
    setStartDate(today);
    setDueDate(nextWeek.toISOString().slice(0, 10));
    setSelectedLabels([]);
    setPrNumber('');
    setError('');
  }, [newTaskOptions, workspaceProjects, activeCycle, currentUser.id]);

  const projectMilestones = state.milestones.filter((m) => m.projectId === projectId);

  const toggleLabel = (name: string) => {
    setSelectedLabels((prev) =>
      prev.includes(name) ? prev.filter((l) => l !== name) : [...prev, name]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Task title must be at least 3 characters.');
      return;
    }
    if (dueDate && startDate && dueDate < startDate) {
      setError('Due date cannot be earlier than start date.');
      return;
    }

    const created = createTask({
      workspaceId: activeWorkspace.id,
      projectId: projectId || workspaceProjects[0]?.id || '',
      milestoneId: milestoneId || undefined,
      cycleId: cycleId || undefined,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      type,
      assigneeId: assigneeId || null,
      reporterId: currentUser.id,
      storyPoints,
      labels: selectedLabels,
      startDate,
      dueDate,
      prNumber: prNumber.trim() || undefined,
    });

    closeNewTaskModal();
    openTask(created.id);
  };

  return (
    <Modal
      open={isOpen}
      onClose={closeNewTaskModal}
      title={`New Task in ${activeWorkspace.name}`}
      subtitle={`Will be assigned next ${activeWorkspace.key}-### identifier`}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-rose-500/12 border border-rose-500/30 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium orbit-text-secondary mb-1">
            Task Summary *
          </label>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Implement circuit breaker for downstream gRPC retries"
            className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm orbit-text-primary focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium orbit-text-secondary mb-1">
            Technical Specification / Context
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance criteria, edge cases, metrics, or rollout notes..."
            className="w-full rounded-lg orbit-elevated border orbit-border px-3 py-2 text-sm orbit-text-primary focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              {Object.entries(TASK_STATUS_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              {Object.entries(TASK_PRIORITY_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TaskType)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              {Object.entries(TASK_TYPE_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Story Points</label>
            <select
              value={storyPoints}
              onChange={(e) => setStoryPoints(Number(e.target.value))}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs font-mono orbit-text-primary"
            >
              {[1, 2, 3, 5, 8, 13].map((pts) => (
                <option key={pts} value={pts}>
                  {pts} pts
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Project</label>
            <select
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setMilestoneId('');
              }}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              {workspaceProjects.length === 0 && <option value="">No projects yet</option>}
              {workspaceProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Milestone</label>
            <select
              value={milestoneId}
              onChange={(e) => setMilestoneId(e.target.value)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              <option value="">None</option>
              {projectMilestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Assignee</label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              <option value="">Unassigned</option>
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Cycle / Sprint</label>
            <select
              value={cycleId}
              onChange={(e) => setCycleId(e.target.value)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              <option value="">Backlog (No Cycle)</option>
              {workspaceCycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs font-mono orbit-text-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs font-mono orbit-text-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium orbit-text-secondary mb-1.5">Labels</label>
            <div className="flex flex-wrap gap-1.5">
              {workspaceLabels.map((lbl) => {
                const active = selectedLabels.includes(lbl.name);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => toggleLabel(lbl.name)}
                    className={`px-2 py-1 rounded-md border text-[11px] font-mono cursor-pointer transition-colors ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400 text-indigo-300'
                        : 'orbit-elevated orbit-border orbit-text-secondary'
                    }`}
                  >
                    #{lbl.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">PR / Branch Ref</label>
            <input
              value={prNumber}
              onChange={(e) => setPrNumber(e.target.value)}
              placeholder="#1855"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs font-mono orbit-text-primary"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t orbit-border">
          <Button variant="ghost" onClick={closeNewTaskModal}>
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
