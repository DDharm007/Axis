import { useState } from 'react';
import { Users } from 'lucide-react';
import { isOverdue } from '../domain';
import type { EngineeringTask, TeamMember } from '../types';

export function TeamWorkloadPage({
  members,
  tasks,
  onOpenTask,
  onReassignTask,
}: {
  members: TeamMember[];
  tasks: EngineeringTask[];
  onOpenTask: (t: EngineeringTask) => void;
  onReassignTask: (taskId: string, assigneeId: string) => void;
}) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(members[0]?.id ?? '');
  const activeMember = members.find((m) => m.id === selectedMemberId) ?? members[0] ?? null;

  return (
    <>
      <div className="orb-toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Users size={18} />
          <strong>Team Directory & Workload Capacity ({members.length} Engineers)</strong>
        </div>
      </div>

      {members.length === 0 ? (
        <div className="orb-empty">No engineers assigned to this workspace yet.</div>
      ) : (
        <div className="orb-grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {members.map((m) => {
              const mTasks = tasks.filter((t) => t.assigneeId === m.id);
              const openHours = mTasks.filter((t) => t.status !== 'done').reduce((a, t) => a + t.estimateHours, 0);
              const util = Math.min(100, Math.round((openHours / Math.max(1, m.capacityHours)) * 100));
              const overdueCount = mTasks.filter(isOverdue).length;
              const selected = activeMember?.id === m.id;

              return (
                <button
                  key={m.id}
                  type="button"
                  className="orb-card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: selected ? 'var(--accent)' : 'var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                  onClick={() => setSelectedMemberId(m.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 999,
                          background: m.avatarColor,
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                        }}
                      >
                        {m.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700 }}>{m.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>{m.role}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="badge badge-neutral mono">{mTasks.length} tasks</span>
                      {overdueCount > 0 && <span className="badge badge-err">{overdueCount} late</span>}
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                      <span>Allocated Capacity</span>
                      <strong className="mono">{openHours}h / {m.capacityHours}h ({util}%)</strong>
                    </div>
                    <div className="orb-progress-track">
                      <div
                        className="orb-progress-fill"
                        style={{
                          width: `${util}%`,
                          background: util >= 90 ? 'var(--err)' : util >= 70 ? 'var(--warn)' : m.avatarColor,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <section className="orb-card">
            {activeMember ? (
              <>
                <h3 style={{ margin: '0 0 4px' }}>{activeMember.name} — Assigned Queue</h3>
                <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--text-soft)' }}>
                  {activeMember.role} · Click any task to open details or reassign to rebalance workload.
                </p>
                {tasks.filter((t) => t.assigneeId === activeMember.id).length === 0 ? (
                  <div className="orb-empty" style={{ padding: 20 }}>No tasks currently assigned.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {tasks
                      .filter((t) => t.assigneeId === activeMember.id)
                      .map((t) => (
                        <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 8 }}>
                          <button
                            type="button"
                            style={{ background: 'transparent', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', flex: 1 }}
                            onClick={() => onOpenTask(t)}
                          >
                            <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                              <code className="mono" style={{ marginRight: 6 }}>{t.key}</code>
                              {t.title}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
                              {t.status.replace('_', ' ')} · {t.estimateHours}h
                            </div>
                          </button>
                          <select
                            className="orb-select"
                            style={{ padding: '4px 6px', fontSize: '0.78rem' }}
                            aria-label={`Reassign ${t.key}`}
                            value={t.assigneeId}
                            onChange={(e) => onReassignTask(t.id, e.target.value)}
                          >
                            {members.map((opt) => (
                              <option key={opt.id} value={opt.id}>{opt.name}</option>
                            ))}
                          </select>
                        </div>
                      ))}
                  </div>
                )}
              </>
            ) : null}
          </section>
        </div>
      )}
    </>
  );
}
