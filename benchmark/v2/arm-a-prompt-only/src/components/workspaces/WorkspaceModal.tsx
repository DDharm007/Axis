import React, { useState } from 'react';
import { useOrbit } from '../../store/OrbitContext';
import { Workspace } from '../../types/orbit';
import { Button, Modal } from '../ui/Primitives';

const ACCENTS: Workspace['accent'][] = ['indigo', 'cyan', 'emerald', 'amber', 'violet'];

export const WorkspaceModal: React.FC = () => {
  const { isWorkspaceModalOpen, setWorkspaceModalOpen, createWorkspace, state } = useOrbit();

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [accent, setAccent] = useState<Workspace['accent']>('indigo');
  const [sprintLengthDays, setSprintLengthDays] = useState(14);
  const [wipLimit, setWipLimit] = useState(10);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanKey = key.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanName.length < 2) {
      setError('Workspace name must be at least 2 characters.');
      return;
    }
    if (cleanKey.length < 2 || cleanKey.length > 6) {
      setError('Workspace key must be 2–6 alphanumeric characters (e.g., DATA).');
      return;
    }
    if (state.workspaces.some((w) => w.key === cleanKey)) {
      setError(`Key "${cleanKey}" is already in use by another workspace.`);
      return;
    }

    createWorkspace({
      name: cleanName,
      key: cleanKey,
      description: description.trim() || `${cleanName} engineering operations workspace.`,
      accent,
      sprintLengthDays,
      wipLimit,
    });
    setName('');
    setKey('');
    setDescription('');
    setError('');
    setWorkspaceModalOpen(false);
  };

  return (
    <Modal
      open={isWorkspaceModalOpen}
      onClose={() => setWorkspaceModalOpen(false)}
      title="Create Engineering Workspace"
      subtitle="Spin up an isolated workspace with its own issue prefix, cycles, and projects."
      maxWidthClass="max-w-lg"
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
              Workspace Name *
            </label>
            <input
              value={name}
              onChange={(e) => {
                const v = e.target.value;
                setName(v);
                if (!key) {
                  const auto = v
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 4);
                  if (auto.length >= 2) setKey(auto);
                }
              }}
              placeholder="e.g., Data Pipeline"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm orbit-text-primary focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">
              Issue Key *
            </label>
            <input
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
              placeholder="DATA"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm font-mono uppercase orbit-text-primary focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium orbit-text-secondary mb-1">
            Mission / Scope
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Streaming ETL pipelines, lakehouse compaction, and schema governance."
            className="w-full rounded-lg orbit-elevated border orbit-border px-3 py-2 text-sm orbit-text-primary focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">
              Cycle Cadence (days)
            </label>
            <select
              value={sprintLengthDays}
              onChange={(e) => setSprintLengthDays(Number(e.target.value))}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-2.5 text-sm orbit-text-primary"
            >
              <option value={7}>7 days (Weekly)</option>
              <option value={14}>14 days (Bi-weekly)</option>
              <option value={21}>21 days (3 Weeks)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">
              Board WIP Limit
            </label>
            <input
              type="number"
              min={2}
              max={50}
              value={wipLimit}
              onChange={(e) => setWipLimit(Math.max(2, Number(e.target.value)))}
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm font-mono orbit-text-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium orbit-text-secondary mb-1.5">
            Workspace Accent
          </label>
          <div className="flex items-center gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAccent(a)}
                className={`px-3 py-1.5 rounded-lg border text-xs capitalize cursor-pointer transition-all ${
                  accent === a
                    ? 'border-indigo-400 bg-indigo-500/15 orbit-text-primary font-semibold'
                    : 'orbit-border orbit-text-secondary orbit-elevated'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t orbit-border">
          <Button variant="ghost" onClick={() => setWorkspaceModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Create Workspace
          </Button>
        </div>
      </form>
    </Modal>
  );
};
