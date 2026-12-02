import React, { useState } from 'react';
import { useOrbit } from '../../store/OrbitContext';
import { ProjectHealth, ProjectStatus } from '../../types/orbit';
import { PROJECT_HEALTH_META, PROJECT_STATUS_META, todayISO } from '../../utils/calculations';
import { Button, Modal } from '../ui/Primitives';

export const ProjectModal: React.FC = () => {
  const {
    isProjectModalOpen,
    setProjectModalOpen,
    activeWorkspace,
    workspaceMembers,
    workspaceLabels,
    currentUser,
    createProject,
    openProject,
  } = useOrbit();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [health, setHealth] = useState<ProjectHealth>('on_track');
  const [leadId, setLeadId] = useState(currentUser.id);
  const [startDate, setStartDate] = useState(todayISO());
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [labels, setLabels] = useState<string[]>([]);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) {
      setError('Project name must be at least 3 characters.');
      return;
    }
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length < 2 || cleanCode.length > 6) {
      setError('Project code must be 2–6 alphanumeric characters.');
      return;
    }
    if (targetDate < startDate) {
      setError('Target date must be on or after start date.');
      return;
    }

    const created = createProject({
      workspaceId: activeWorkspace.id,
      name: name.trim(),
      code: cleanCode,
      description: description.trim() || `Engineering initiative under ${activeWorkspace.name}.`,
      status,
      health,
      leadId: leadId || currentUser.id,
      startDate,
      targetDate,
      labels,
    });

    setName('');
    setCode('');
    setDescription('');
    setLabels([]);
    setError('');
    setProjectModalOpen(false);
    openProject(created.id);
  };

  return (
    <Modal
      open={isProjectModalOpen}
      onClose={() => setProjectModalOpen(false)}
      title={`New Project in ${activeWorkspace.name}`}
      subtitle="Define scope, engineering lead, target timeline, and health tracking."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-rose-500/12 border border-rose-500/30 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium orbit-text-secondary mb-1">
              Project Name *
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => {
                const v = e.target.value;
                setName(v);
                if (!code) {
                  const auto = v
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 4);
                  if (auto.length >= 2) setCode(auto);
                }
              }}
              placeholder="e.g., Zero-Downtime Schema Migrator"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm orbit-text-primary focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Code *</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
              placeholder="MIGR"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm font-mono uppercase orbit-text-primary focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium orbit-text-secondary mb-1">
            Architecture & Outcomes
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Key deliverables, SLA goals, and architectural boundaries..."
            className="w-full rounded-lg orbit-elevated border orbit-border px-3 py-2 text-sm orbit-text-primary focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              {Object.entries(PROJECT_STATUS_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Health</label>
            <select
              value={health}
              onChange={(e) => setHealth(e.target.value as ProjectHealth)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              {Object.entries(PROJECT_HEALTH_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Tech Lead</label>
            <select
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs orbit-text-primary"
            >
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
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
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Target Date</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-xs font-mono orbit-text-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium orbit-text-secondary mb-1.5">Domain Labels</label>
          <div className="flex flex-wrap gap-1.5">
            {workspaceLabels.map((lbl) => {
              const active = labels.includes(lbl.name);
              return (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() =>
                    setLabels((prev) =>
                      prev.includes(lbl.name) ? prev.filter((x) => x !== lbl.name) : [...prev, lbl.name]
                    )
                  }
                  className={`px-2 py-1 rounded-md border text-[11px] font-mono cursor-pointer ${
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

        <div className="flex justify-end gap-2 pt-3 border-t orbit-border">
          <Button variant="ghost" onClick={() => setProjectModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Create Project
          </Button>
        </div>
      </form>
    </Modal>
  );
};
