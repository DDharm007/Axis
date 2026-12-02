import { CheckCircle2, Layers, Plus } from 'lucide-react';
import type { EngineeringTask, Project, TeamMember, Workspace } from '../types';

export function WorkspacesPage({
  workspaces,
  activeWorkspaceId,
  projects,
  tasks,
  members,
  onSwitchWorkspace,
  onOpenNewWorkspace,
}: {
  workspaces: Workspace[];
  activeWorkspaceId: string;
  projects: Project[];
  tasks: EngineeringTask[];
  members: TeamMember[];
  onSwitchWorkspace: (id: string) => void;
  onOpenNewWorkspace: () => void;
}) {
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Engineering Workspaces</h2>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>
            Switch operational context cleanly across platform domains, projects, and teams
          </span>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenNewWorkspace}>
          <Plus size={15} /> New Workspace
        </button>
      </div>

      <div className="orb-grid-3">
        {workspaces.map((ws) => {
          const isActive = ws.id === activeWorkspaceId;
          const wsProjects = projects.filter((p) => p.workspaceId === ws.id);
          const wsTasks = tasks.filter((t) => t.workspaceId === ws.id);
          const wsMembers = members.filter((m) => m.workspaceId === ws.id);
          const openTasks = wsTasks.filter((t) => t.status !== 'done').length;

          return (
            <article
              key={ws.id}
              className="orb-card"
              data-testid={`workspace-card-${ws.id}`}
              style={{
                borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-accent mono">{ws.slug}</span>
                {isActive && (
                  <span className="badge badge-ok">
                    <CheckCircle2 size={12} /> Active
                  </span>
                )}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{ws.name}</h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {ws.description || 'Engineering operations workspace'}
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border)', fontSize: '0.8rem' }}>
                <div>
                  <div style={{ color: 'var(--text-soft)' }}>Projects</div>
                  <strong className="mono">{wsProjects.length}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-soft)' }}>Open Tasks</div>
                  <strong className="mono">{openTasks}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-soft)' }}>Engineers</div>
                  <strong className="mono">{wsMembers.length}</strong>
                </div>
              </div>
              <button
                type="button"
                className={`btn ${isActive ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => onSwitchWorkspace(ws.id)}
              >
                <Layers size={14} /> {isActive ? 'Currently Active' : `Switch to ${ws.slug}`}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}
