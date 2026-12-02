import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, Plus, Trash2 } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import type { ProjectHealth } from '../types/orbit';
import { computeProjectProgress, formatShortDate } from '../utils/calculations';
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  HealthBadge,
  PriorityBadge,
  StatusBadge,
} from '../components/ui/Primitives';

export const WorkspacesPage: React.FC = () => {
  const { state, activeWorkspace, setActiveWorkspace, createWorkspace, navigate } = useOrbit();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [cycle, setCycle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createWorkspace(name, desc, cycle);
    if (!res.ok) {
      setError(res.error ?? 'Workspace name is required.');
      return;
    }
    setName('');
    setDesc('');
    setCycle('');
    setError(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="orb-page-title">Workspaces</h1>
          <p className="orb-subtitle">Isolate engineering org scopes, sprints, projects, and capacity budgets.</p>
        </div>
      </div>

      <section className="orb-grid-3">
        {state.workspaces.map((ws) => {
          const isCurrent = ws.id === activeWorkspace.id;
          const projCount = state.projects.filter((p) => p.workspaceId === ws.id).length;
          const taskCount = state.tasks.filter((t) => t.workspaceId === ws.id).length;
          return (
            <div
              key={ws.id}
              className="orb-surface"
              style={{
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                borderColor: isCurrent ? 'var(--accent)' : undefined,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: '1.05rem' }}>{ws.name}</strong>
                  {isCurrent && <span className="orb-badge orb-badge-info">Active</span>}
                </div>
                <p style={{ margin: '6px 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {ws.description}
                </p>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{ws.cycleName}</div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                <span className="tabular" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {projCount} projects · {taskCount} tasks
                </span>
                <Button
                  variant={isCurrent ? 'secondary' : 'primary'}
                  onClick={() => {
                    setActiveWorkspace(ws.id);
                    navigate('/');
                  }}
                >
                  {isCurrent ? 'Open Command Center' : 'Switch'}
                </Button>
              </div>
            </div>
          );
        })}
      </section>

      <section className="orb-surface" style={{ padding: 20 }}>
        <h2 className="orb-section-title" style={{ marginBottom: 12 }}>
          <Layers size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Provision New Workspace
        </h2>
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 680 }}>
          {error && (
            <div role="alert" className="orb-badge orb-badge-err" style={{ width: 'fit-content' }}>
              {error}
            </div>
          )}
          <div className="orb-grid-2" style={{ gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="ws-name" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Workspace Name *
              </label>
              <input
                id="ws-name"
                className="orb-input"
                placeholder="e.g., Security Infrastructure"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="ws-cycle" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Initial Cycle Label
              </label>
              <input
                id="ws-cycle"
                className="orb-input"
                placeholder="Cycle 01 · Security Baseline"
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="ws-desc" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Operational Scope
            </label>
            <input
              id="ws-desc"
              className="orb-input"
              placeholder="Services and engineering teams owned by this workspace"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
          <div>
            <Button type="submit" variant="primary" leftIcon={<Plus size={15} />}>
              Create Workspace
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
};

export const ProjectsPage: React.FC = () => {
  const {
    workspaceProjects,
    workspaceTasks,
    workspaceMembers,
    workspaceMilestones,
    navigate,
    setNewProjectModalOpen,
    deleteProject,
  } = useOrbit();

  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const memberMap = new Map(workspaceMembers.map((m) => [m.id, m]));
  const projectToDelete = workspaceProjects.find((p) => p.id === pendingDelete);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="orb-page-title">Projects</h1>
          <p className="orb-subtitle">Portfolio initiatives, health tracking, milestone delivery, and linked scope.</p>
        </div>
        <Button variant="primary" leftIcon={<Plus size={15} />} onClick={() => setNewProjectModalOpen(true)}>
          New Project
        </Button>
      </div>

      {workspaceProjects.length === 0 ? (
        <EmptyState
          title="No projects in this workspace"
          description="Create a project to start assigning engineering tasks and milestones."
          actionLabel="Create Project"
          onAction={() => setNewProjectModalOpen(true)}
        />
      ) : (
        <section className="orb-grid-2">
          {workspaceProjects.map((project) => {
            const lead = memberMap.get(project.leadId);
            const prog = computeProjectProgress(project.id, workspaceTasks);
            const msCount = workspaceMilestones.filter((m) => m.projectId === project.id).length;

            return (
              <div
                key={project.id}
                className="orb-surface"
                style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {project.code}
                      </span>
                      <HealthBadge health={project.health} />
                    </div>
                    <h2 className="orb-section-title" style={{ marginTop: 4, fontSize: '1.08rem' }}>
                      {project.name}
                    </h2>
                  </div>
                  <Button
                    variant="ghost"
                    aria-label={`Delete project ${project.name}`}
                    onClick={() => setPendingDelete(project.id)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>

                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {project.summary}
                </p>

                <div style={{ height: 7, borderRadius: 99, background: 'var(--bg-canvas)', overflow: 'hidden' }}>
                  <div style={{ width: `${prog.pct}%`, height: '100%', background: project.color }} />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    paddingTop: 6,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {lead && <Avatar name={lead.name} color={lead.avatarColor} size={24} />}
                    <span className="tabular" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {prog.done}/{prog.total} tasks · {msCount} milestones · Target {formatShortDate(project.targetDate)}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => navigate('/projects/:id', project.id)}
                  >
                    Details <ArrowRight size={14} />
                  </Button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(projectToDelete)}
        title={`Delete ${projectToDelete?.name ?? 'Project'}?`}
        description="Deleting a project permanently removes its associated milestones and tasks from this workspace."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (projectToDelete) deleteProject(projectToDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};

export const ProjectDetailPage: React.FC = () => {
  const {
    workspaceProjects,
    workspaceMilestones,
    workspaceTasks,
    workspaceMembers,
    selectedProjectId,
    navigate,
    updateProject,
    createMilestone,
    toggleMilestone,
    deleteMilestone,
    openTaskDrawer,
    openNewTaskModal,
  } = useOrbit();

  const [msTitle, setMsTitle] = useState('');
  const [msDue, setMsDue] = useState('2026-12-15');
  const [msError, setMsError] = useState<string | null>(null);

  const project =
    workspaceProjects.find((p) => p.id === selectedProjectId) ?? workspaceProjects[0];

  if (!project) {
    return (
      <EmptyState
        title="No project selected"
        description="Return to Projects Overview to select or create a project."
        actionLabel="Go to Projects"
        onAction={() => navigate('/projects')}
      />
    );
  }

  const prog = computeProjectProgress(project.id, workspaceTasks);
  const milestones = workspaceMilestones.filter((m) => m.projectId === project.id);
  const tasks = workspaceTasks.filter((t) => t.projectId === project.id);
  const memberMap = new Map(workspaceMembers.map((m) => [m.id, m]));

  const handleAddMs = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createMilestone({ projectId: project.id, title: msTitle, dueDate: msDue });
    if (!res.ok) {
      setMsError(res.error ?? 'Milestone title required.');
      return;
    }
    setMsTitle('');
    setMsError(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="orb-surface" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ maxWidth: 680 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Button variant="ghost" onClick={() => navigate('/projects')} style={{ minHeight: 28, padding: '0 8px' }}>
              ← Projects
            </Button>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {project.code}
            </span>
            <HealthBadge health={project.health} />
          </div>
          <h1 className="orb-page-title">{project.name}</h1>
          <p className="orb-subtitle">{project.summary}</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label htmlFor="proj-health-select" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Health
          </label>
          <select
            id="proj-health-select"
            className="orb-select"
            value={project.health}
            onChange={(e) => updateProject(project.id, { health: e.target.value as ProjectHealth })}
          >
            <option value="on_track">On Track</option>
            <option value="at_risk">At Risk</option>
            <option value="off_track">Off Track</option>
          </select>
          <Button variant="primary" leftIcon={<Plus size={15} />} onClick={() => openNewTaskModal('todo')}>
            Add Task
          </Button>
        </div>
      </div>

      <section className="orb-grid-2">
        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="orb-section-title">Milestones ({milestones.length})</h2>
          <form onSubmit={handleAddMs} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              aria-label="New milestone title"
              className="orb-input"
              style={{ flex: 1, minWidth: 180 }}
              placeholder="Milestone objective..."
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
            />
            <input
              aria-label="Milestone due date"
              type="date"
              className="orb-input"
              value={msDue}
              onChange={(e) => setMsDue(e.target.value)}
            />
            <Button type="submit" variant="secondary">
              Add
            </Button>
          </form>
          {msError && (
            <div role="alert" className="orb-badge orb-badge-err" style={{ width: 'fit-content' }}>
              {msError}
            </div>
          )}

          {milestones.length === 0 ? (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No milestones added yet.</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="orb-card"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                >
                  <button
                    type="button"
                    onClick={() => toggleMilestone(ms.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: 'transparent',
                      border: 'none',
                      color: 'inherit',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <CheckCircle2
                      size={16}
                      style={{ color: ms.completed ? 'var(--status-ok)' : 'var(--text-muted)' }}
                    />
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: '0.86rem',
                        textDecoration: ms.completed ? 'line-through' : 'none',
                      }}
                    >
                      {ms.title}
                    </span>
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="orb-badge orb-badge-neutral tabular">{formatShortDate(ms.dueDate)}</span>
                    <Button variant="ghost" aria-label={`Delete milestone ${ms.title}`} onClick={() => deleteMilestone(ms.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="orb-section-title">
            Scoped Tasks ({prog.done}/{prog.total} done · {prog.pointsDone}/{prog.pointsTotal} pts)
          </h2>
          {tasks.length === 0 ? (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No tasks linked yet.</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tasks.map((t) => {
                const assignee = memberMap.get(t.assigneeId);
                return (
                  <button
                    key={t.id}
                    type="button"
                    className="orb-card"
                    onClick={() => openTaskDrawer(t.id)}
                    style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {t.key}
                      </div>
                      <strong style={{ fontSize: '0.86rem' }}>{t.title}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                      {assignee && <Avatar name={assignee.name} color={assignee.avatarColor} size={22} />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
