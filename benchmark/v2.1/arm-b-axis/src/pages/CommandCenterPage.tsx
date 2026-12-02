import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Gauge,
  Layers,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import {
  STATUS_META,
  STATUS_ORDER,
  computeBurndownSeries,
  computeProjectProgress,
  computeWorkspaceKpis,
  formatShortDate,
  isTaskOverdue,
} from '../utils/calculations';
import { BurndownAreaChart, Sparkline, StatusDonutChart } from '../components/charts/Charts';
import { Avatar, Button, EmptyState, HealthBadge, MetricTile, PriorityBadge } from '../components/ui/Primitives';

export const CommandCenterPage: React.FC = () => {
  const {
    activeWorkspace,
    workspaceProjects,
    workspaceMilestones,
    workspaceTasks,
    workspaceMembers,
    workspaceActivities,
    navigate,
    openTaskDrawer,
    openNewTaskModal,
    setNewProjectModalOpen,
    setTaskFilters,
  } = useOrbit();

  const kpis = useMemo(
    () =>
      computeWorkspaceKpis(
        workspaceProjects,
        workspaceTasks,
        workspaceMembers,
        workspaceMilestones,
      ),
    [workspaceProjects, workspaceTasks, workspaceMembers, workspaceMilestones],
  );

  const burndown = useMemo(() => computeBurndownSeries(workspaceTasks), [workspaceTasks]);

  const statusSegments = useMemo(
    () =>
      STATUS_ORDER.map((st) => ({
        label: STATUS_META[st].label,
        value: workspaceTasks.filter((t) => t.status === st).length,
        color: STATUS_META[st].color,
      })),
    [workspaceTasks],
  );

  const focusQueue = useMemo(() => {
    const flagged = workspaceTasks.filter(
      (t) => t.status !== 'done' && (isTaskOverdue(t) || t.priority === 'urgent' || !t.assigneeId),
    );
    return flagged.slice(0, 5);
  }, [workspaceTasks]);

  const upcomingMilestones = useMemo(
    () =>
      workspaceMilestones
        .filter((m) => !m.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [workspaceMilestones],
  );

  const memberMap = new Map(workspaceMembers.map((m) => [m.id, m]));
  const projectMap = new Map(workspaceProjects.map((p) => [p.id, p]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Tier 1: Atmospheric Operational Hero Banner with Single Dominant CTA */}
      <section className="orb-hero-surface" aria-label="Operational cycle overview">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <span className="orb-badge orb-badge-info" style={{ marginBottom: 10 }}>
              <Sparkles size={12} /> {activeWorkspace.name} · Command Center
            </span>
            <h1 className="orb-hero-title">{activeWorkspace.cycleName}</h1>
            <p className="orb-subtitle">{activeWorkspace.description}</p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button variant="secondary" leftIcon={<Layers size={15} />} onClick={() => navigate('/board')}>
              Open Board
            </Button>
            <Button
              variant="secondary"
              leftIcon={<FolderKanban size={15} />}
              onClick={() => setNewProjectModalOpen(true)}
            >
              Launch Project
            </Button>
            <Button variant="primary" leftIcon={<Plus size={15} />} onClick={() => openNewTaskModal('todo')}>
              New Task
            </Button>
          </div>
        </div>
      </section>

      {/* Tier 2: Responsive KPI Strip with Embedded Sparklines */}
      <section className="orb-grid-4" aria-label="Workspace KPI metrics">
        <MetricTile
          testId="kpi-velocity"
          label="Story Points Shipped"
          value={`${kpis.completedPoints}/${kpis.totalPoints}`}
          sublabel={`${kpis.completionPct}% task completion`}
          tone="ok"
          icon={<TrendingUp size={16} style={{ color: 'var(--status-ok)' }} />}
          chart={<Sparkline data={[8, 13, 15, 19, Math.max(20, kpis.completedPoints + 12)]} color="#10b981" label="Throughput velocity trend" />}
          onClick={() => navigate('/analytics')}
        />
        <MetricTile
          testId="kpi-projects"
          label="Active Projects"
          value={kpis.totalProjects}
          sublabel={kpis.atRiskProjects > 0 ? `${kpis.atRiskProjects} at risk / off track` : 'All projects healthy'}
          tone={kpis.atRiskProjects > 0 ? 'warn' : 'ok'}
          icon={<FolderKanban size={16} style={{ color: 'var(--accent)' }} />}
          chart={<Sparkline data={[3, 4, 4, 5, Math.max(2, kpis.totalProjects)]} color="#6366f1" label="Project portfolio trend" />}
          onClick={() => navigate('/projects')}
        />
        <MetricTile
          testId="kpi-overdue"
          label="Overdue & At-Risk Tasks"
          value={kpis.overdueTasks}
          sublabel={`${kpis.inFlightTasks} active in execution`}
          tone={kpis.overdueTasks > 0 ? 'err' : 'ok'}
          icon={<AlertTriangle size={16} style={{ color: kpis.overdueTasks > 0 ? 'var(--status-err)' : 'var(--status-ok)' }} />}
          chart={<Sparkline data={[5, 4, 4, 3, Math.max(1, kpis.overdueTasks)]} color="#f59e0b" label="Overdue backlog trend" />}
          onClick={() => {
            setTaskFilters((prev) => ({ ...prev, overdueOnly: true }));
            navigate('/tasks');
          }}
        />
        <MetricTile
          testId="kpi-utilization"
          label="Team Capacity Load"
          value={`${kpis.utilizationPct}%`}
          sublabel={`${kpis.openMilestones} open milestones`}
          tone={kpis.utilizationPct > 90 ? 'warn' : 'neutral'}
          icon={<Gauge size={16} style={{ color: 'var(--status-info)' }} />}
          chart={<Sparkline data={[64, 70, 74, 72, Math.max(25, kpis.utilizationPct)]} color="#60a5fa" label="Capacity utilization trend" />}
          onClick={() => navigate('/team')}
        />
      </section>

      {/* Tier 3: Asymmetric Telemetry Split — Burndown Area Chart + Intelligent Focus Queue */}
      <section className="orb-grid-2-asym">
        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <h2 className="orb-section-title">Cycle Burndown &amp; Delivery Pace</h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Hover chart nodes to inspect actual remaining vs ideal scope
              </span>
            </div>
            <Button variant="ghost" onClick={() => navigate('/analytics')}>
              Analytics <ArrowRight size={14} />
            </Button>
          </div>
          {workspaceTasks.length === 0 ? (
            <EmptyState
              title="No cycle tasks yet"
              description="Add tasks to compute live burndown trajectories."
              actionLabel="Create Task"
              onAction={() => openNewTaskModal()}
            />
          ) : (
            <BurndownAreaChart data={burndown} />
          )}
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 className="orb-section-title">Intelligent Focus Queue</h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Overdue, urgent, and unassigned items requiring immediate attention
              </span>
            </div>
            <Button variant="ghost" onClick={() => navigate('/board')}>
              Board <ArrowRight size={14} />
            </Button>
          </div>

          {focusQueue.length === 0 ? (
            <div className="orb-card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={18} style={{ color: 'var(--status-ok)' }} />
              <span style={{ fontSize: '0.86rem' }}>Queue clear — no overdue or urgent blockers.</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {focusQueue.map((task) => {
                const overdue = isTaskOverdue(task);
                const proj = projectMap.get(task.projectId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    className="orb-card"
                    style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}
                    onClick={() => openTaskDrawer(task.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {task.key} · {proj?.code ?? 'ORB'}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {!task.assigneeId && <span className="orb-badge orb-badge-warn">Unassigned</span>}
                        {overdue && <span className="orb-badge orb-badge-err">Overdue</span>}
                        <PriorityBadge priority={task.priority} />
                      </div>
                    </div>
                    <strong style={{ fontSize: '0.88rem' }}>{task.title}</strong>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Tier 4: Status Composition, Project Health Matrix & Live Activity Feed */}
      <section className="orb-grid-3">
        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="orb-section-title">Workflow Distribution</h2>
          <StatusDonutChart segments={statusSegments} centerLabel="Tasks" />
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="orb-section-title">Project Health Matrix</h2>
            <Button variant="ghost" onClick={() => navigate('/projects')}>
              View All
            </Button>
          </div>
          {workspaceProjects.length === 0 ? (
            <EmptyState
              title="No projects in workspace"
              description="Launch an engineering project to organize milestones and tasks."
              actionLabel="Launch Project"
              onAction={() => setNewProjectModalOpen(true)}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {workspaceProjects.map((p) => {
                const prog = computeProjectProgress(p.id, workspaceTasks);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className="orb-card"
                    style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}
                    onClick={() => navigate('/projects/:id', p.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.88rem' }}>{p.name}</strong>
                      <HealthBadge health={p.health} />
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'var(--bg-canvas)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${prog.pct}%`,
                          height: '100%',
                          background: p.color,
                          borderRadius: 99,
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      <span className="tabular">{prog.done}/{prog.total} tasks complete</span>
                      <span className="tabular">{formatShortDate(p.targetDate)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="orb-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="orb-section-title">Milestones &amp; Live Activity</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcomingMilestones.map((m) => (
              <div key={m.id} className="orb-card" style={{ padding: '9px 11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ fontSize: '0.82rem' }}>{m.title}</strong>
                  <span className="orb-badge orb-badge-neutral tabular">{formatShortDate(m.dueDate)}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {workspaceActivities.slice(0, 4).map((act) => {
              const actor = memberMap.get(act.actorId);
              return (
                <div key={act.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <Avatar name={actor?.name ?? 'ORBIT'} color={actor?.avatarColor} size={22} />
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{act.summary}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
