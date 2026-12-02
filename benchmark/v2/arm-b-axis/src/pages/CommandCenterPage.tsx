import { AlertTriangle, ArrowRight, CheckCircle2, Clock, FolderKanban, Layers } from 'lucide-react';
import { ProjectDeliveryChartSvg, StatusDistributionSvg } from '../components/Charts';
import { computeAnalyticsBreakdown, computeProjectProgress, isOverdue } from '../domain';
import type {
  ActivityEvent,
  EngineeringTask,
  Milestone,
  NavPage,
  Project,
  TeamMember,
} from '../types';

export function CommandCenterPage({
  workspaceName,
  projects,
  tasks,
  milestones,
  members,
  activities,
  onNavigate,
  onInspectOverdue,
  onSelectProject,
}: {
  workspaceName: string;
  projects: Project[];
  tasks: EngineeringTask[];
  milestones: Milestone[];
  members: TeamMember[];
  activities: ActivityEvent[];
  onNavigate: (page: NavPage) => void;
  onInspectOverdue: () => void;
  onSelectProject: (projectId: string) => void;
}) {
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const pendingTasks = tasks.length - completedTasks;
  const overdueTasks = tasks.filter(isOverdue);
  const atRiskProjects = projects.filter((p) => p.health !== 'on_track').length;
  const totalCapacity = members.reduce((a, m) => a + m.capacityHours, 0);
  const assignedHours = tasks.filter((t) => t.status !== 'done').reduce((a, t) => a + t.estimateHours, 0);
  const utilizationPct = totalCapacity > 0 ? Math.min(100, Math.round((assignedHours / totalCapacity) * 100)) : 0;
  const breakdown = computeAnalyticsBreakdown(tasks);
  const memberMap = new Map(members.map((m) => [m.id, m]));

  const upcomingMilestones = milestones
    .filter((m) => !m.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{workspaceName} — Operational Command Center</h2>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>
            Live delivery progress, workload telemetry, risk watchlist, and recent engineering events
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('board')}>
            Open Kanban Board
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('analytics')}>
            Full Analytics →
          </button>
        </div>
      </div>

      <section className="orb-kpi-grid" aria-label="Operational KPIs">
        <div className="orb-kpi">
          <span className="orb-kpi-label">Active Projects</span>
          <span className="orb-kpi-value" data-testid="kpi-projects">{projects.length}</span>
          <span style={{ fontSize: '0.76rem', color: atRiskProjects > 0 ? 'var(--warn)' : 'var(--ok)' }}>
            {atRiskProjects > 0 ? `${atRiskProjects} at risk` : 'All healthy'}
          </span>
        </div>
        <div className="orb-kpi">
          <span className="orb-kpi-label">Total Tasks</span>
          <span className="orb-kpi-value" data-testid="kpi-total-tasks">{tasks.length}</span>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
            {breakdown.totalHours}h planned scope
          </span>
        </div>
        <div className="orb-kpi">
          <span className="orb-kpi-label">Completed</span>
          <span className="orb-kpi-value" data-testid="kpi-done-tasks" style={{ color: 'var(--ok)' }}>
            {completedTasks}
          </span>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
            {breakdown.completionRatePct}% delivery rate
          </span>
        </div>
        <div className="orb-kpi">
          <span className="orb-kpi-label">Pending Workload</span>
          <span className="orb-kpi-value" data-testid="kpi-pending-tasks">{pendingTasks}</span>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
            {utilizationPct}% team capacity
          </span>
        </div>
        <div className="orb-kpi" style={{ borderColor: overdueTasks.length > 0 ? 'var(--err)' : 'var(--border)' }}>
          <span className="orb-kpi-label">Overdue</span>
          <span className="orb-kpi-value" data-testid="kpi-overdue-tasks" style={{ color: overdueTasks.length > 0 ? 'var(--err)' : 'var(--ok)' }}>
            {overdueTasks.length}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '2px 8px', fontSize: '0.74rem', marginTop: 2, width: 'fit-content' }}
            onClick={onInspectOverdue}
          >
            Triage overdue <ArrowRight size={12} />
          </button>
        </div>
      </section>

      <div className="orb-grid-2">
        <section className="orb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Layers size={16} /> Workflow Status Distribution
            </h3>
            <span className="badge badge-accent">{breakdown.completionRatePct}% done</span>
          </div>
          <StatusDistributionSvg breakdown={breakdown} />
        </section>

        <section className="orb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 7 }}>
              <FolderKanban size={16} /> Project Delivery Progress
            </h3>
            <button type="button" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => onNavigate('projects')}>
              All Projects →
            </button>
          </div>
          <ProjectDeliveryChartSvg projects={projects} tasks={tasks} />
        </section>
      </div>

      <div className="orb-grid-3">
        <section className="orb-card">
          <h3 style={{ margin: '0 0 10px', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={15} /> Project Health & Risks
          </h3>
          {projects.length === 0 ? (
            <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>No projects in this workspace.</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {projects.map((p) => {
                const prog = computeProjectProgress(p.id, tasks, milestones);
                const badgeClass =
                  p.health === 'on_track' ? 'badge-ok' : p.health === 'at_risk' ? 'badge-warn' : 'badge-err';
                return (
                  <button
                    key={p.id}
                    type="button"
                    className="orb-nav-btn"
                    style={{ border: '1px solid var(--border)', padding: '8px 10px' }}
                    onClick={() => onSelectProject(p.id)}
                  >
                    <span style={{ fontWeight: 600 }}>{p.name}</span>
                    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                      <span className="mono" style={{ fontSize: '0.76rem' }}>{prog.pct}%</span>
                      <span className={`badge ${badgeClass}`}>{p.health.replace('_', ' ')}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="orb-card">
          <h3 style={{ margin: '0 0 10px', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={15} /> Upcoming Milestones
          </h3>
          {upcomingMilestones.length === 0 ? (
            <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>No pending milestones.</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {upcomingMilestones.map((ms) => (
                <div key={ms.id} style={{ padding: '7px 10px', borderRadius: 8, background: 'var(--bg-muted)', fontSize: '0.83rem' }}>
                  <div style={{ fontWeight: 600 }}>{ms.title}</div>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>
                    Target: {ms.dueDate || 'TBD'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="orb-card">
          <h3 style={{ margin: '0 0 10px', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={15} /> Recent Activity Timeline
          </h3>
          {activities.length === 0 ? (
            <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>No activity logged yet.</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activities.slice(0, 5).map((ev) => (
                <div key={ev.id} style={{ borderLeft: '2px solid var(--accent)', paddingLeft: 9, fontSize: '0.82rem' }}>
                  <div>{ev.summary}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>
                    {memberMap.get(ev.actorId)?.name ?? 'Operator'} · {ev.timestamp.slice(0, 10)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
