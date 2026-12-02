import React from 'react';
import { AlertTriangle, CheckCircle2, UserCheck } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import {
  computeMemberWorkload,
  computeProjectProgress,
  formatShortDate,
} from '../utils/calculations';
import { ComparisonBarChart } from '../components/charts/Charts';
import { Avatar, Button, EmptyState, HealthBadge, PriorityBadge } from '../components/ui/Primitives';

export const RoadmapPage: React.FC = () => {
  const { workspaceProjects, workspaceMilestones, workspaceTasks, navigate, toggleMilestone } =
    useOrbit();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="orb-page-title">Delivery Roadmap</h1>
        <p className="orb-subtitle">
          Cross-project schedule horizon, active milestone completion, and schedule risk windows.
        </p>
      </div>

      {workspaceProjects.length === 0 ? (
        <EmptyState
          title="No projects on roadmap"
          description="Create projects and milestones to plot the delivery timeline."
          actionLabel="View Projects"
          onAction={() => navigate('/projects')}
        />
      ) : (
        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {workspaceProjects.map((project, idx) => {
            const prog = computeProjectProgress(project.id, workspaceTasks);
            const msList = workspaceMilestones.filter((m) => m.projectId === project.id);
            const spanOffset = (idx * 8) % 24;
            const spanWidth = Math.max(28, 72 - spanOffset);

            return (
              <div
                key={project.id}
                className="orb-card"
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => navigate('/projects/:id', project.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-primary)',
                        fontWeight: 700,
                        fontSize: '0.96rem',
                        padding: 0,
                        cursor: 'pointer',
                      }}
                    >
                      {project.name}
                    </button>
                    <HealthBadge health={project.health} />
                  </div>
                  <span className="tabular" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {formatShortDate(project.startDate)} → {formatShortDate(project.targetDate)} ({prog.pct}%)
                  </span>
                </div>

                <div
                  style={{
                    height: 16,
                    borderRadius: 99,
                    background: 'var(--bg-canvas)',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: `${spanOffset}%`,
                      width: `${spanWidth}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: project.color,
                      opacity: 0.3,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: `${spanOffset}%`,
                      width: `${Math.round((spanWidth * Math.max(8, prog.pct)) / 100)}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: project.color,
                    }}
                  />
                </div>

                {msList.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {msList.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        className={`orb-badge ${ms.completed ? 'orb-badge-ok' : 'orb-badge-neutral'}`}
                        style={{ cursor: 'pointer', border: '1px solid var(--border-subtle)' }}
                        onClick={() => toggleMilestone(ms.id)}
                      >
                        <CheckCircle2 size={12} />
                        <span>
                          {ms.title} · {formatShortDate(ms.dueDate)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TeamWorkloadPage: React.FC = () => {
  const { workspaceMembers, workspaceTasks, openTaskDrawer, updateTask } = useOrbit();
  const summaries = workspaceMembers.map((m) => computeMemberWorkload(m, workspaceTasks));
  const unassigned = workspaceTasks.filter((t) => !t.assigneeId && t.status !== 'done');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="orb-page-title">Team Workload &amp; Capacity</h1>
        <p className="orb-subtitle">
          Monitor assigned engineering hours against weekly sprint capacity and clear unassigned triage.
        </p>
      </div>

      <section className="orb-grid-2">
        <div className="orb-surface" style={{ padding: 18 }}>
          <h2 className="orb-section-title" style={{ marginBottom: 12 }}>
            Allocated Hours by Engineer
          </h2>
          <ComparisonBarChart
            ariaLabel="Allocated open hours per team member"
            items={summaries.map((s) => ({
              label: s.member.name.split(' ')[0],
              value: s.assignedHours,
              color: s.overloaded ? '#ef4444' : s.member.avatarColor,
            }))}
          />
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="orb-section-title">Unassigned Triage Queue ({unassigned.length})</h2>
          {unassigned.length === 0 ? (
            <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              All active workspace tasks are assigned to an owner.
            </span>
          ) : (
            unassigned.map((task) => (
              <div key={task.id} className="orb-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => openTaskDrawer(task.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'inherit',
                      fontWeight: 650,
                      textAlign: 'left',
                      padding: 0,
                      cursor: 'pointer',
                    }}
                  >
                    {task.key} · {task.title}
                  </button>
                  <PriorityBadge priority={task.priority} />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {workspaceMembers.map((m) => (
                    <Button
                      key={m.id}
                      variant="secondary"
                      leftIcon={<UserCheck size={13} />}
                      style={{ minHeight: 28, fontSize: '0.76rem', padding: '0 9px' }}
                      onClick={() => updateTask(task.id, { assigneeId: m.id }, `Assigned ${task.key} to ${m.name}`)}
                    >
                      Assign {m.name.split(' ')[0]}
                    </Button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="orb-grid-2">
        {summaries.map((s) => {
          const memberTasks = workspaceTasks.filter((t) => t.assigneeId === s.member.id && t.status !== 'done');
          return (
            <div key={s.member.id} className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar name={s.member.name} color={s.member.avatarColor} size={34} />
                  <div>
                    <strong style={{ fontSize: '0.96rem' }}>{s.member.name}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{s.member.role}</div>
                  </div>
                </div>
                {s.overloaded ? (
                  <span className="orb-badge orb-badge-err">
                    <AlertTriangle size={12} /> {s.utilizationPct}% Overloaded
                  </span>
                ) : (
                  <span className="orb-badge orb-badge-ok tabular">{s.utilizationPct}% Capacity</span>
                )}
              </div>

              <div style={{ height: 7, borderRadius: 99, background: 'var(--bg-canvas)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, s.utilizationPct)}%`,
                    height: '100%',
                    background: s.overloaded ? 'var(--status-err)' : s.member.avatarColor,
                  }}
                />
              </div>

              <div className="tabular" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {s.assignedHours}h / {s.member.capacityHours}h · {s.inProgressCount}/{s.member.wipLimit} active WIP · {s.doneCount} shipped
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {memberTasks.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="orb-card"
                    style={{ textAlign: 'left', padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                    onClick={() => openTaskDrawer(t.id)}
                  >
                    <span style={{ fontSize: '0.83rem', fontWeight: 550 }}>
                      <span className="mono" style={{ color: 'var(--text-muted)', marginRight: 6 }}>
                        {t.key}
                      </span>
                      {t.title}
                    </span>
                    <PriorityBadge priority={t.priority} />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
