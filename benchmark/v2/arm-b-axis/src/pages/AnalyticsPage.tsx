import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { PriorityBarsSvg, ProjectDeliveryChartSvg, StatusDistributionSvg } from '../components/Charts';
import { computeAnalyticsBreakdown } from '../domain';
import type { EngineeringTask, Project, TeamMember } from '../types';

export function AnalyticsPage({
  projects,
  tasks,
  members,
}: {
  projects: Project[];
  tasks: EngineeringTask[];
  members: TeamMember[];
}) {
  const [projectFilter, setProjectFilter] = useState('all');
  const [rangeFilter, setRangeFilter] = useState<'all' | '7d' | '30d'>('all');
  const [nowMs] = useState(() => Date.now());

  const scopedTasks = tasks.filter((t) => {
    if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;
    if (rangeFilter !== 'all') {
      const days = rangeFilter === '7d' ? 7 : 30;
      const updatedMs = Date.parse(t.updatedAt);
      if (!Number.isNaN(updatedMs) && nowMs - updatedMs > days * 86400_000) return false;
    }
    return true;
  });

  const scopedProjects = projectFilter === 'all' ? projects : projects.filter((p) => p.id === projectFilter);
  const breakdown = computeAnalyticsBreakdown(scopedTasks);

  return (
    <>
      <div className="orb-toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BarChart3 size={18} />
          <strong>Engineering Delivery & Workload Analytics</strong>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="orb-select"
            aria-label="Analytics project filter"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select
            className="orb-select"
            aria-label="Analytics date range filter"
            value={rangeFilter}
            onChange={(e) => setRangeFilter(e.target.value as 'all' | '7d' | '30d')}
          >
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>
      </div>

      <div className="orb-grid-3">
        <div className="orb-kpi">
          <span className="orb-kpi-label">Completion Rate</span>
          <span className="orb-kpi-value" data-testid="analytics-completion-rate">{breakdown.completionRatePct}%</span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
            {breakdown.byStatus.done} of {scopedTasks.length} tasks done
          </span>
        </div>
        <div className="orb-kpi">
          <span className="orb-kpi-label">Delivered Effort</span>
          <span className="orb-kpi-value mono">{breakdown.doneHours}h</span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>of {breakdown.totalHours}h estimated</span>
        </div>
        <div className="orb-kpi">
          <span className="orb-kpi-label">Active Review Queue</span>
          <span className="orb-kpi-value mono">{breakdown.byStatus.in_review}</span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>In Progress: {breakdown.byStatus.in_progress}</span>
        </div>
      </div>

      <div className="orb-grid-2">
        <section className="orb-card">
          <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Completed vs Pending Status Breakdown</h3>
          <StatusDistributionSvg breakdown={breakdown} />
        </section>
        <section className="orb-card">
          <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Priority Distribution</h3>
          <PriorityBarsSvg breakdown={breakdown} />
        </section>
      </div>

      <div className="orb-grid-2">
        <section className="orb-card">
          <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Project Delivery Health</h3>
          <ProjectDeliveryChartSvg projects={scopedProjects} tasks={scopedTasks} />
        </section>
        <section className="orb-card">
          <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Engineer Throughput Summary</h3>
          <div className="orb-table-wrap">
            <table className="orb-table">
              <thead>
                <tr>
                  <th>Engineer</th>
                  <th>Assigned</th>
                  <th>Completed</th>
                  <th>Hours</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const mTasks = scopedTasks.filter((t) => t.assigneeId === m.id);
                  const done = mTasks.filter((t) => t.status === 'done').length;
                  const hrs = mTasks.reduce((a, t) => a + t.estimateHours, 0);
                  return (
                    <tr key={m.id}>
                      <td>{m.name}</td>
                      <td className="mono">{mTasks.length}</td>
                      <td className="mono">{done}</td>
                      <td className="mono">{hrs}h</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
