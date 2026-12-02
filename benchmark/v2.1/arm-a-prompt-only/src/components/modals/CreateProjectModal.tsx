import React, { useEffect, useId, useState } from 'react';
import { useOrbit } from '../../store/OrbitContext';
import type { Project, ProjectHealth, ProjectStatus } from '../../types/orbit';
import { ModalDialog } from '../ui/ModalDialog';

const PROJECT_COLORS = ['#6366F1', '#06B6D4', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#F97316'];

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  editingProject?: Project | null;
}

export function CreateProjectModal({ open, onClose, editingProject }: CreateProjectModalProps) {
  const { workspaceMembers, workspaceProjects, createProject, updateProject } = useOrbit();
  const baseId = useId();

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [health, setHealth] = useState<ProjectHealth>('on_track');
  const [leadId, setLeadId] = useState(workspaceMembers[0]?.id ?? '');
  const [startDate, setStartDate] = useState('2026-12-02');
  const [targetDate, setTargetDate] = useState('2026-12-24');
  const [tagsInput, setTagsInput] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingProject) {
      setName(editingProject.name);
      setKey(editingProject.key);
      setDescription(editingProject.description);
      setStatus(editingProject.status);
      setHealth(editingProject.health);
      setLeadId(editingProject.leadId);
      setStartDate(editingProject.startDate);
      setTargetDate(editingProject.targetDate);
      setTagsInput(editingProject.tags.join(', '));
      setColor(editingProject.color);
    } else {
      setName('');
      setKey('');
      setDescription('');
      setStatus('active');
      setHealth('on_track');
      setLeadId(workspaceMembers[0]?.id ?? '');
      setStartDate('2026-12-02');
      setTargetDate('2026-12-24');
      setTagsInput('platform, core');
      setColor(PROJECT_COLORS[0]);
    }
    setErrors({});
  }, [open, editingProject, workspaceMembers]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const cleanKey = key.trim().toUpperCase();
    if (name.trim().length < 2) {
      nextErrors.name = 'Project name must be at least 2 characters.';
    }
    if (!/^[A-Z0-9]{2,5}$/.test(cleanKey)) {
      nextErrors.key = 'Key must be 2-5 uppercase letters or numbers (e.g., EGW).';
    } else if (
      workspaceProjects.some(
        (p) => p.key.toUpperCase() === cleanKey && p.id !== editingProject?.id,
      )
    ) {
      nextErrors.key = 'A project with this key already exists in this workspace.';
    }
    if (targetDate < startDate) {
      nextErrors.targetDate = 'Target date must be on or after start date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 5);

    if (editingProject) {
      updateProject(editingProject.id, {
        name: name.trim(),
        key: cleanKey,
        description: description.trim(),
        status,
        health,
        leadId,
        startDate,
        targetDate,
        tags,
        color,
      });
    } else {
      createProject({
        name,
        key: cleanKey,
        description,
        status,
        health,
        leadId,
        startDate,
        targetDate,
        tags,
        color,
      });
    }
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingProject ? `Edit ${editingProject.name}` : 'Create Engineering Project'}
      subtitle="Configure ownership, health status, and delivery dates."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor={`${baseId}-name`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Project Name <span className="text-rose-400">*</span>
            </label>
            <input
              id={`${baseId}-name`}
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingProject && !key) {
                  const auto = e.target.value
                    .replace(/[^a-zA-Z0-9]/g, '')
                    .slice(0, 3)
                    .toUpperCase();
                  if (auto.length >= 2) setKey(auto);
                }
                if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
              }}
              placeholder="e.g., Service Mesh Control Plane"
              aria-invalid={Boolean(errors.name)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: errors.name ? 'var(--rose)' : 'var(--border-strong)',
              }}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-400">{errors.name}</p>}
          </div>

          <div>
            <label
              htmlFor={`${baseId}-key`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Key <span className="text-rose-400">*</span>
            </label>
            <input
              id={`${baseId}-key`}
              type="text"
              maxLength={5}
              value={key}
              onChange={(e) => {
                setKey(e.target.value.toUpperCase());
                if (errors.key) setErrors((prev) => ({ ...prev, key: '' }));
              }}
              placeholder="SMC"
              aria-invalid={Boolean(errors.key)}
              className="w-full rounded-lg border px-3 py-2 text-sm uppercase text-[var(--text-primary)] font-mono-tech"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: errors.key ? 'var(--rose)' : 'var(--border-strong)',
              }}
            />
            {errors.key && <p className="mt-1 text-xs text-rose-400">{errors.key}</p>}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${baseId}-desc`}
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Scope & Technical Charter
          </label>
          <textarea
            id={`${baseId}-desc`}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Core objectives, SLOs, and architectural scope..."
            className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="active">Active</option>
              <option value="planning">Planning</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-health`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Delivery Health
            </label>
            <select
              id={`${baseId}-health`}
              value={health}
              onChange={(e) => setHealth(e.target.value as ProjectHealth)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="on_track">On Track</option>
              <option value="at_risk">At Risk</option>
              <option value="off_track">Off Track</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-lead`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Tech Lead
            </label>
            <select
              id={`${baseId}-lead`}
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              htmlFor={`${baseId}-target`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Target Ship Date
            </label>
            <input
              id={`${baseId}-target`}
              type="date"
              value={targetDate}
              onChange={(e) => {
                setTargetDate(e.target.value);
                if (errors.targetDate) setErrors((prev) => ({ ...prev, targetDate: '' }));
              }}
              aria-invalid={Boolean(errors.targetDate)}
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] font-mono-tech"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: errors.targetDate ? 'var(--rose)' : 'var(--border-subtle)',
              }}
            />
            {errors.targetDate && <p className="mt-1 text-xs text-rose-400">{errors.targetDate}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${baseId}-tags`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Tags
            </label>
            <input
              id={`${baseId}-tags`}
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="networking, envoy, tier-0"
              className="w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Accent Color
            </span>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Select color ${c}`}
                  aria-pressed={color === c}
                  className="h-6 w-6 rounded-full transition-transform"
                  style={{
                    backgroundColor: c,
                    outline: color === c ? '2px solid var(--text-primary)' : 'none',
                    outlineOffset: '2px',
                    transform: color === c ? 'scale(1.1)' : 'scale(1)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {editingProject ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
