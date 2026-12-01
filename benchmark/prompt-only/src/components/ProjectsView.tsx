import { Calendar, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import type { Project, Task } from '../types';
import { formatDueDate, isDeadlinePast } from '../utils/date';

interface ProjectsViewProps {
  projects: Project[];
  tasks: Task[];
  onCreateProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
  onFilterByProject: (projectId: string) => void;
}

export function ProjectsView({
  projects,
  tasks,
  onCreateProject,
  onEditProject,
  onDeleteProject,
  onFilterByProject,
}: ProjectsViewProps) {
  if (projects.length === 0) {
    return (
      <div className="empty-state">
        <FolderPlus size={32} />
        <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text)' }}>No projects yet</h2>
        <p style={{ margin: 0 }}>Create your first project to organize tasks and deadlines.</p>
        <button type="button" className="btn btn-primary" onClick={onCreateProject}>
          New Project
        </button>
      </div>
    );
  }

  return (
    <div className="projects-grid">
      {projects.map((project) => {
        const pTasks = tasks.filter((t) => t.projectId === project.id);
        const done = pTasks.filter((t) => t.status === 'completed').length;
        const pct = pTasks.length === 0 ? 0 : Math.round((done / pTasks.length) * 100);
        const pastDeadline = isDeadlinePast(project.deadline) && pct < 100;

        return (
          <article
            key={project.id}
            className="project-card"
            style={{ borderTopColor: project.color }}
          >
            <div className="project-card-top">
              <h3 className="project-name">{project.name}</h3>
              <div style={{ display: 'flex', gap: 2 }}>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Edit project ${project.name}`}
                  onClick={() => onEditProject(project)}
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  className="btn-icon danger"
                  aria-label={`Delete project ${project.name}`}
                  onClick={() => onDeleteProject(project)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <p className="project-desc">{project.description || 'No description provided.'}</p>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    {done}/{pTasks.length} tasks done
                  </span>
                  <strong>{pct}%</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${pct}%`, backgroundColor: project.color }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                }}
              >
                <span className={`badge ${pastDeadline ? 'badge-overdue' : 'badge-todo'}`}>
                  <Calendar size={12} />
                  {project.deadline ? formatDueDate(project.deadline) : 'No deadline'}
                </span>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => onFilterByProject(project.id)}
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
