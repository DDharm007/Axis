import { Calendar, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { todayLocalISO } from '../storage';
import type { Project, TaskItem } from '../types';

interface ProjectsPageProps {
  projects: Project[];
  tasks: TaskItem[];
  onCreate: () => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
  onOpenTasks: (projectId: string) => void;
}

export function ProjectsPage({
  projects,
  tasks,
  onCreate,
  onEdit,
  onDelete,
  onOpenTasks,
}: ProjectsPageProps) {
  if (projects.length === 0) {
    return (
      <div className="tf-empty">
        <FolderPlus size={30} />
        <h2 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text)' }}>No projects yet</h2>
        <p style={{ margin: 0 }}>Create a project to start grouping tasks and tracking deadlines.</p>
        <button type="button" className="btn btn-primary" onClick={onCreate}>
          New Project
        </button>
      </div>
    );
  }

  const today = todayLocalISO();

  return (
    <div className="tf-projects-grid">
      {projects.map((project) => {
        const pTasks = tasks.filter((t) => t.projectId === project.id);
        const done = pTasks.filter((t) => t.status === 'completed').length;
        const pct = pTasks.length === 0 ? 0 : Math.round((done / pTasks.length) * 100);
        const deadlinePast = Boolean(project.deadline) && project.deadline < today && pct < 100;

        return (
          <article
            key={project.id}
            className="tf-project-card"
            style={{ borderTopColor: project.color }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <h3 style={{ margin: 0, fontSize: '1.04rem' }}>{project.name}</h3>
              <div style={{ display: 'flex', gap: 2 }}>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Edit project ${project.name}`}
                  onClick={() => onEdit(project)}
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  className="btn-icon danger"
                  aria-label={`Delete project ${project.name}`}
                  onClick={() => onDelete(project)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--muted)' }}>
              {project.description || 'No description provided.'}
            </p>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.8rem',
                  color: 'var(--muted)',
                }}
              >
                <span>
                  {done}/{pTasks.length} completed
                </span>
                <strong>{pct}%</strong>
              </div>
              <div className="tf-bar-track">
                <div
                  className="tf-bar-fill"
                  style={{ width: `${pct}%`, backgroundColor: project.color }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${deadlinePast ? 'badge-overdue' : 'badge-todo'}`}>
                  <Calendar size={12} />
                  {project.deadline || 'No deadline'}
                </span>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => onOpenTasks(project.id)}
                >
                  View tasks ({pTasks.length})
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
