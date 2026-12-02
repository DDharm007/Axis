import { useState } from 'react';
import { Calendar, CheckCircle2, Circle, GitBranch } from 'lucide-react';
import { computeProjectProgress } from '../domain';
import type { EngineeringTask, Milestone, Project } from '../types';

export function RoadmapPage({
  projects,
  milestones,
  tasks,
  onSelectProject,
  onToggleMilestone,
}: {
  projects: Project[];
  milestones: Milestone[];
  tasks: EngineeringTask[];
  onSelectProject: (projectId: string) => void;
  onToggleMilestone: (milestoneId: string) => void;
}) {
  const [healthFilter, setHealthFilter] = useState<'all' | Project['health']>('all');
  const filtered = projects
    .filter((p) => healthFilter === 'all' || p.health === healthFilter)
    .sort((a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'));

  return (
    <>
      <div className="orb-toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <GitBranch size={18} />
          <strong>Engineering Delivery Roadmap ({filtered.length} Projects)</strong>
        </div>
        <select
          className="orb-select"
          aria-label="Filter roadmap by health"
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value as 'all' | Project['health'])}
        >
          <option value="all">All Health States</option>
          <option value="on_track">On Track</option>
          <option value="at_risk">At Risk</option>
          <option value="off_track">Off Track</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="orb-empty">No scheduled projects or milestones in this filter.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((p) => {
            const prog = computeProjectProgress(p.id, tasks, milestones);
            const pMs = milestones
              .filter((m) => m.projectId === p.id)
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
            const badgeClass =
              p.health === 'on_track' ? 'badge-ok' : p.health === 'at_risk' ? 'badge-warn' : 'badge-err';

            return (
              <section key={p.id} className="orb-card" data-testid={`roadmap-item-${p.id}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 999, background: p.color }} />
                    <button
                      type="button"
                      style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', fontWeight: 700, fontSize: '1rem' }}
                      onClick={() => onSelectProject(p.id)}
                    >
                      {p.name}
                    </button>
                    <span className={`badge ${badgeClass}`}>{p.health.replace('_', ' ')}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.8rem' }}>
                    <span className="mono" style={{ color: 'var(--text-soft)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={13} /> {p.startDate} → {p.targetDate || 'TBD'}
                    </span>
                    <strong className="mono">{prog.pct}%</strong>
                  </div>
                </div>

                {/* Visual timeline span */}
                <div style={{ background: 'var(--bg-muted)', borderRadius: 8, height: 18, position: 'relative', overflow: 'hidden', marginBottom: 10 }}>
                  <div
                    style={{
                      width: `${Math.max(12, prog.pct)}%`,
                      height: '100%',
                      background: p.color,
                      borderRadius: 8,
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {pMs.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>No milestones attached yet</span>
                  ) : (
                    pMs.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                        onClick={() => onToggleMilestone(ms.id)}
                      >
                        {ms.completed ? <CheckCircle2 size={13} style={{ color: 'var(--ok)' }} /> : <Circle size={13} />}
                        <span style={{ textDecoration: ms.completed ? 'line-through' : 'none' }}>{ms.title}</span>
                        <span className="mono" style={{ color: 'var(--text-soft)' }}>{ms.dueDate}</span>
                      </button>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
