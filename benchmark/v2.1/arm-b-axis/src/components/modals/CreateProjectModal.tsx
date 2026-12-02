import React, { useState } from 'react';
import { useOrbit } from '../../store/OrbitContext';
import type { ProjectHealth, ProjectStatus } from '../../types/orbit';
import { Button, Modal } from '../ui/Primitives';

export const CreateProjectModal: React.FC = () => {
  const { newProjectModalOpen, setNewProjectModalOpen, workspaceMembers, createProject } =
    useOrbit();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [summary, setSummary] = useState('');
  const [leadId, setLeadId] = useState(workspaceMembers[0]?.id ?? '');
  const [health, setHealth] = useState<ProjectHealth>('on_track');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [targetDate, setTargetDate] = useState('2026-12-20');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createProject({ name, code, summary, leadId, health, status, targetDate });
    if (!res.ok) {
      setError(res.error ?? 'Project name is required.');
      return;
    }
    setName('');
    setCode('');
    setSummary('');
    setError(null);
    setNewProjectModalOpen(false);
  };

  return (
    <Modal
      open={newProjectModalOpen}
      title="Launch Engineering Project"
      onClose={() => setNewProjectModalOpen(false)}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {error && (
          <div role="alert" className="orb-badge orb-badge-err" style={{ width: 'fit-content' }}>
            {error}
          </div>
        )}

        <div className="orb-grid-2" style={{ gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-proj-name" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Project Name *
            </label>
            <input
              id="new-proj-name"
              className="orb-input"
              placeholder="e.g., Distributed Rate Limiter"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-proj-code" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Code Key
            </label>
            <input
              id="new-proj-code"
              className="orb-input mono"
              placeholder="RATE"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label htmlFor="new-proj-summary" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            Objective Summary
          </label>
          <textarea
            id="new-proj-summary"
            className="orb-textarea"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        <div className="orb-grid-3" style={{ gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-proj-lead" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Lead Engineer
            </label>
            <select
              id="new-proj-lead"
              className="orb-select"
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
            >
              {workspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-proj-health" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Health
            </label>
            <select
              id="new-proj-health"
              className="orb-select"
              value={health}
              onChange={(e) => setHealth(e.target.value as ProjectHealth)}
            >
              <option value="on_track">On Track</option>
              <option value="at_risk">At Risk</option>
              <option value="off_track">Off Track</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="new-proj-target" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Target Date
            </label>
            <input
              id="new-proj-target"
              type="date"
              className="orb-input"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label htmlFor="new-proj-status" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            Lifecycle Status
          </label>
          <select
            id="new-proj-status"
            className="orb-select"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          >
            <option value="planned">Planned</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
          <Button variant="secondary" onClick={() => setNewProjectModalOpen(false)}>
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
