import { AlertTriangle, ArrowRight, CalendarClock } from 'lucide-react';
import { isOverdueTask } from '../storage';
import type { Project, TaskItem } from '../types';

interface DashboardProps {
  projects: Project[];
  tasks: TaskItem[];
  onGoProjects: () => void;
  onGoTasks: (overdueOnly: boolean) => void;
}

const STATUS_TEXT: Record<TaskItem['status'], string> = {
  todo: 'Todo',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function Dashboard({ projects, tasks, onGoProjects, onGoTasks }: DashboardProps) {
  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'completed').length;
  const overdueTasks = tasks.filter(isOverdueTask).length;
  const progressPct = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const projectById = new Map(projects.map((p) => [p.id, p]));
  const recentProjects = [...projects]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'completed' && Boolean(t.dueDate))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 6);

  return (
    <>
      <section className="tf-stats" aria-label="Dashboard overview">
        <div className="tf-stat">
          <span className="tf-stat-label">Total Projects</span>
          <span className="tf-stat-num" data-testid="stat-total-projects">
            {totalProjects}
          </span>
        </div>
        <div className="tf-stat">
          <span className="tf-stat-label">Total Tasks</span>
          <span className="tf-stat-num" data-testid="stat-total-tasks">
            {totalTasks}
          </span>
        </div>
        <div className="tf-stat">
          <span className="tf-stat-label">Completed</span>
          <span className="tf-stat-num" data-testid="stat-completed-tasks">
            {completedTasks}
          </span>
        </div>
        <div className="tf-stat">
          <span className="tf-stat-label">Pending</span>
          <span className="tf-stat-num" data-testid="stat-pending-tasks">
            {pendingTasks}
          </span>
        </div>
        <div className={`tf-stat ${overdueTasks > 0 ? 'overdue' : ''}`}>
          <span className="tf-stat-label">Overdue</span>
          <span className="tf-stat-num" data-testid="stat-overdue-tasks">
            {overdueTasks}
          </span>
          <button
            type="button"
            className="btn-ghost"
            style={{ alignSelf: 'flex-start', padding: '2px 0', fontSize: '0.8rem' }}
            onClick={() => onGoTasks(true)}
          >
            Inspect overdue <ArrowRight size={13} />
          </button>
        </div>
      </section>

      <section className="tf-card" aria-label="Overall completion progress">
        <div className="tf-card-head" style={{ marginBottom: 10 }}>
          <h2 className="tf-card-title">Overall Completion Progress</h2>
          <strong style={{ color: 'var(--accent)' }}>{progressPct}%</strong>
        </div>
        <div
          className="tf-bar-track"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="tf-bar-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      <div className="tf-split">
        <section className="tf-card">
          <div className="tf-card-head">
            <h2 className="tf-card-title">Recently Updated Projects</h2>
            <button type="button" className="btn-ghost" onClick={onGoProjects}>
              All projects <ArrowRight size={14} />
            </button>
          </div>
          {recentProjects.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--muted)' }}>No projects created yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentProjects.map((project) => {
                const pTasks = tasks.filter((t) => t.projectId === project.id);
                const done = pTasks.filter((t) => t.status === 'completed').length;
                const pct = pTasks.length === 0 ? 0 : Math.round((done / pTasks.length) * 100);
                return (
                  <div
                    key={project.id}
                    style={{
                      padding: 12,
                      border: '1px solid var(--border)',
                      borderRadius: 8,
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
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 999,
                            backgroundColor: project.color,
                          }}
                        />
                        {project.name}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {done}/{pTasks.length} ({pct}%)
                      </span>
                    </div>
                    <div className="tf-bar-track">
                      <div
                        className="tf-bar-fill"
                        style={{ width: `${pct}%`, backgroundColor: project.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="tf-card">
          <div className="tf-card-head">
            <h2 className="tf-card-title">Upcoming Deadlines</h2>
            <button type="button" className="btn-ghost" onClick={() => onGoTasks(false)}>
              All tasks <ArrowRight size={14} />
            </button>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--muted)' }}>No pending deadlines scheduled.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcomingDeadlines.map((task) => {
                const overdue = isOverdueTask(task);
                const proj = projectById.get(task.projectId);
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
                      borderRadius: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{task.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        {proj?.name ?? 'Project'} • {STATUS_TEXT[task.status]}
                      </div>
                    </div>
                    <span className={`badge ${overdue ? 'badge-overdue' : 'badge-todo'}`}>
                      {overdue ? <AlertTriangle size={12} /> : <CalendarClock size={12} />}
                      {task.dueDate}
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
