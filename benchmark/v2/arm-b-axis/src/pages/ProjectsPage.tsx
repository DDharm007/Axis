import { useState, type FormEvent } from 'react';
import { ArrowLeft, Calendar, CheckSquare, FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import { computeProjectProgress } from '../domain';
import type { ActivityEvent, EngineeringTask, Milestone, Project, TeamMember } from '../types';

export function ProjectsPage({
  projects,
  tasks,
  milestones,
  members,
  activities,
  selectedProjectId,
  onSelectProject,
  onCreateProject,
  onEditProject,
  onDeleteProject,
  onCreateMilestone,
  onToggleMilestone,
  onDeleteMilestone,
  onOpenTask,
  onCreateTaskForProject,
}: {
  projects: Project[];
  tasks: EngineeringTask[];
  milestones: Milestone[];
  members: TeamMember[];
  activities: ActivityEvent[];
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  onCreateProject: () => void;
  onEditProject: (p: Project) => void;
  onDeleteProject: (p: Project) => void;
  onCreateMilestone: (payload: { projectId: string; title: string; dueDate: string }) => void;
  onToggleMilestone: (id: string) => void;
  onDeleteMilestone: (id: string) => void;
  onOpenTask: (t: EngineeringTask) => void;
  onCreateTaskForProject: (projectId: string) => void;
}) {
  const [msTitle, setMsTitle] = useState('');
  const [msDue, setMsDue] = useState('');
  const [healthFilter, setHealthFilter] = useState<'all' | Project['health']>('all');
  const memberMap = new Map(members.map((m) => [m.id, m]));

  const selected = selectedProjectId ? projects.find((p) => p.id === selectedProjectId) ?? null : null;

  if (selected) {
    const prog = computeProjectProgress(selected.id, tasks, milestones);
    const pTasks = tasks.filter((t) => t.projectId === selected.id);
    const pMs = milestones.filter((m) => m.projectId === selected.id);
    const pEvents = activities.filter((a) => a.entityId === selected.id || pTasks.some((t) => t.id === a.entityId));

    const handleAddMilestone = (e: FormEvent) => {
      e.preventDefault();
      if (!msTitle.trim()) return;
      onCreateMilestone({ projectId: selected.id, title: msTitle.trim(), dueDate: msDue });
      setMsTitle('');
      setMsDue('');
    };

    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => onSelectProject(null)}>
            <ArrowLeft size={15} /> Back to Projects
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => onEditProject(selected)}>
              <Pencil size={14} /> Edit Project
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onCreateTaskForProject(selected.id)}>
              <Plus size={14} /> Add Scoped Task
            </button>
          </div>
        </div>

        <section className="orb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ width: 12, height: 12, borderRadius: 999, background: selected.color }} />
                <h2 style={{ margin: 0 }}>{selected.name}</h2>
                <span className={`badge ${selected.health === 'on_track' ? 'badge-ok' : selected.health === 'at_risk' ? 'badge-warn' : 'badge-err'}`}>
                  {selected.health.replace('_', ' ')}
                </span>
              </div>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>{selected.summary}</p>
            </div>
            <div style={{ minWidth: 200 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                <span>Completion Progress</span>
                <strong className="mono">{prog.pct}%</strong>
              </div>
              <div className="orb-progress-track">
                <div className="orb-progress-fill" style={{ width: `${prog.pct}%`, background: selected.color }} />
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', marginTop: 4 }}>
                {prog.doneTasks}/{prog.totalTasks} tasks · {prog.milestoneDone}/{prog.milestoneTotal} milestones
              </div>
            </div>
          </div>
        </section>

        <div className="orb-grid-2">
          <section className="orb-card">
            <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Milestones ({pMs.length})</h3>
            <form onSubmit={handleAddMilestone} style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
              <input
                className="orb-input"
                style={{ flex: 1, minWidth: 160 }}
                aria-label="New milestone title"
                placeholder="Add milestone title..."
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
              />
              <input
                className="orb-input"
                type="date"
                aria-label="Milestone target date"
                value={msDue}
                onChange={(e) => setMsDue(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Add</button>
            </form>
            {pMs.length === 0 ? (
              <div className="orb-empty" style={{ padding: 18 }}>No milestones added for this project yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pMs.map((m) => (
                  <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-muted)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flex: 1 }}>
                      <input type="checkbox" checked={m.completed} onChange={() => onToggleMilestone(m.id)} />
                      <span style={{ textDecoration: m.completed ? 'line-through' : 'none', fontSize: '0.86rem' }}>{m.title}</span>
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>{m.dueDate}</span>
                      <button type="button" className="btn-icon danger" aria-label={`Delete milestone ${m.title}`} onClick={() => onDeleteMilestone(m.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="orb-card">
            <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Scoped Tasks ({pTasks.length})</h3>
            {pTasks.length === 0 ? (
              <div className="orb-empty" style={{ padding: 18 }}>No tasks linked to this project.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="orb-nav-btn"
                    style={{ border: '1px solid var(--border)', padding: '8px 10px' }}
                    onClick={() => onOpenTask(t)}
                  >
                    <span>
                      <code className="mono" style={{ marginRight: 6 }}>{t.key}</code>
                      {t.title}
                    </span>
                    <span className="badge badge-neutral">{t.status.replace('_', ' ')}</span>
                  </button>
                ))}
              </div>
            )}
            {pEvents.length > 0 && (
              <div style={{ marginTop: 14, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <div className="orb-nav-group-label" style={{ paddingLeft: 0 }}>Project Activity</div>
                {pEvents.slice(0, 4).map((ev) => (
                  <div key={ev.id} style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '3px 0' }}>
                    {ev.summary}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </>
    );
  }

  const visible = projects.filter((p) => healthFilter === 'all' || p.health === healthFilter);

  return (
    <>
      <div className="orb-toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FolderKanban size={18} />
          <strong>Projects ({visible.length})</strong>
          <select
            className="orb-select"
            aria-label="Filter projects by health"
            value={healthFilter}
            onChange={(e) => setHealthFilter(e.target.value as 'all' | Project['health'])}
          >
            <option value="all">All Health States</option>
            <option value="on_track">On Track</option>
            <option value="at_risk">At Risk</option>
            <option value="off_track">Off Track</option>
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={onCreateProject}>
          <Plus size={15} /> New Project
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="orb-empty">
          <FolderKanban size={28} />
          <strong>No projects match filter</strong>
          <button type="button" className="btn btn-primary" onClick={onCreateProject}>Create Project</button>
        </div>
      ) : (
        <div className="orb-grid-3">
          {visible.map((p) => {
            const prog = computeProjectProgress(p.id, tasks, milestones);
            const lead = memberMap.get(p.leadId);
            const badgeClass =
              p.health === 'on_track' ? 'badge-ok' : p.health === 'at_risk' ? 'badge-warn' : 'badge-err';
            return (
              <article key={p.id} className="orb-card" data-testid={`project-card-${p.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 999, background: p.color }} />
                    <h3 style={{ margin: 0, fontSize: '1rem' }}>{p.name}</h3>
                  </div>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button type="button" className="btn-icon" aria-label={`Edit project ${p.name}`} onClick={() => onEditProject(p)}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" className="btn-icon danger" aria-label={`Delete project ${p.name}`} onClick={() => onDeleteProject(p)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {p.summary || 'No summary added.'}
                </p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className={`badge ${badgeClass}`}>{p.health.replace('_', ' ')}</span>
                  <span className="badge badge-neutral">
                    <CheckSquare size={12} /> {prog.doneTasks}/{prog.totalTasks} tasks
                  </span>
                  {p.targetDate && (
                    <span className="badge badge-neutral">
                      <Calendar size={12} /> {p.targetDate}
                    </span>
                  )}
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                    <span>{lead?.name ?? 'Unassigned lead'}</span>
                    <strong className="mono">{prog.pct}%</strong>
                  </div>
                  <div className="orb-progress-track">
                    <div className="orb-progress-fill" style={{ width: `${prog.pct}%`, background: p.color }} />
                  </div>
                </div>
                <button type="button" className="btn btn-secondary" onClick={() => onSelectProject(p.id)}>
                  Open Project Detail →
                </button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
