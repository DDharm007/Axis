import { AlertTriangle, ArrowRight, CalendarClock } from 'lucide-react';
import { PRIORITY_LABELS, STATUS_LABELS, type Project, type Task } from '../types';
import { formatDueDate, formatRelativeTime, isTaskOverdue } from '../utils/date';

interface DashboardViewProps {
  projects: Project[];
  tasks: Task[];
  onNavigateProjects: () => void;
  onNavigateTasks: (overdueOnly?: boolean) => void;
}

export function DashboardView({
  projects,
  tasks,
  onNavigateProjects,
  onNavigateTasks,
}: DashboardViewProps) {
  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'completed').length;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t.dueDate, t.status)).length;
  const completionPct = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const recentProjects = [...projects]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

  const upcomingTasks = tasks
    .filter((t) => t.status !== 'completed' && Boolean(t.dueDate))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 6);

  return (
    <>
      <section className="stats-grid" aria-label="Workspace summary statistics">
        <div className="stat-card">
          <span className="stat-label">Total Projects</span>
          <span className="stat-value" data-testid="stat-total-projects">
            {totalProjects}
          </span>
          <span className="stat-sub">Active workspaces</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Total Tasks</span>
          <span className="stat-value" data-testid="stat-total-tasks">
            {totalTasks}
          </span>
          <span className="stat-sub">Across all projects</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Completed</span>
          <span className="stat-value" data-testid="stat-completed-tasks">
            {completedTasks}
          </span>
          <span className="stat-sub">{completionPct}% done</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Pending</span>
          <span className="stat-value" data-testid="stat-pending-tasks">
            {pendingTasks}
          </span>
          <span className="stat-sub">Todo &amp; In Progress</span>
        </div>

        <div className={`stat-card ${overdueTasks > 0 ? 'overdue' : ''}`}>
          <span className="stat-label">Overdue</span>
          <span className="stat-value" data-testid="stat-overdue-tasks">
            {overdueTasks}
          </span>
          <button
            type="button"
            className="btn-ghost"
            style={{ alignSelf: 'flex-start', padding: '2px 0', fontSize: '0.8rem' }}
            onClick={() => onNavigateTasks(true)}
          >
            View overdue <ArrowRight size={13} />
          </button>
        </div>
      </section>

      <section className="card" aria-label="Overall progress">
        <div className="card-header" style={{ marginBottom: 10 }}>
          <h2 className="card-title">Overall Workspace Progress</h2>
          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{completionPct}%</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ width: `${completionPct}%` }} />
        </div>
      </section>

      <div className="dashboard-split">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Recently Updated Projects</h2>
            <button type="button" className="btn-ghost" onClick={onNavigateProjects}>
              All projects <ArrowRight size={14} />
            </button>
          </div>
          {recentProjects.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              No projects yet. Create one to start organizing tasks.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {recentProjects.map((project) => {
                const pTasks = tasks.filter((t) => t.projectId === project.id);
                const pDone = pTasks.filter((t) => t.status === 'completed').length;
                const pct = pTasks.length === 0 ? 0 : Math.round((pDone / pTasks.length) * 100);
                return (
                  <div
                    key={project.id}
                    style={{
                      padding: 12,
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 999,
                            backgroundColor: project.color,
                          }}
                        />
                        <strong>{project.name}</strong>
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                        {formatRelativeTime(project.updatedAt)}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8rem',
                        color: 'var(--text-muted)',
                        marginBottom: 6,
                      }}
                    >
                      <span>
                        {pDone}/{pTasks.length} tasks completed
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, backgroundColor: project.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Upcoming Deadlines</h2>
            <button type="button" className="btn-ghost" onClick={() => onNavigateTasks(false)}>
              All tasks <ArrowRight size={14} />
            </button>
          </div>
          {upcomingTasks.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>No pending tasks with due dates.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcomingTasks.map((task) => {
                const overdue = isTaskOverdue(task.dueDate, task.status);
                const project = projectMap.get(task.projectId);
                return (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: 10,
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{task.title}</div>
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          gap: 8,
                          marginTop: 2,
                        }}
                      >
                        <span>{project?.name ?? 'Unknown project'}</span>
                        <span>•</span>
                        <span>{STATUS_LABELS[task.status]}</span>
                        <span>•</span>
                        <span>{PRIORITY_LABELS[task.priority]}</span>
                      </div>
                    </div>
                    <span className={`badge ${overdue ? 'badge-overdue' : 'badge-todo'}`}>
                      {overdue ? <AlertTriangle size={12} /> : <CalendarClock size={12} />}
                      {formatDueDate(task.dueDate)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
