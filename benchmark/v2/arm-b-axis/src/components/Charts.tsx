import type { AnalyticsBreakdown } from '../domain';
import type { EngineeringTask, Project, TaskPriority, TaskStatus } from '../types';

const STATUS_META: Array<{ key: TaskStatus; label: string; color: string }> = [
  { key: 'backlog', label: 'Backlog', color: '#64748b' },
  { key: 'todo', label: 'Todo', color: '#3b82f6' },
  { key: 'in_progress', label: 'In Progress', color: '#f59e0b' },
  { key: 'in_review', label: 'In Review', color: '#8b5cf6' },
  { key: 'done', label: 'Done', color: '#10b981' },
];

const PRIO_META: Array<{ key: TaskPriority; label: string; color: string }> = [
  { key: 'urgent', label: 'Urgent', color: '#ef4444' },
  { key: 'high', label: 'High', color: '#f97316' },
  { key: 'medium', label: 'Medium', color: '#3b82f6' },
  { key: 'low', label: 'Low', color: '#64748b' },
];

export function StatusDistributionSvg({ breakdown }: { breakdown: AnalyticsBreakdown }) {
  const total = Object.values(breakdown.byStatus).reduce((a, b) => a + b, 0);
  const maxVal = Math.max(1, ...Object.values(breakdown.byStatus));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg
        role="img"
        aria-label="Engineering task count by workflow status"
        viewBox="0 0 420 155"
        style={{ width: '100%', height: 'auto', display: 'block' }}
      >
        {STATUS_META.map((item, idx) => {
          const val = breakdown.byStatus[item.key];
          const barW = Math.round((val / maxVal) * 240);
          const y = 12 + idx * 28;
          return (
            <g key={item.key}>
              <text x="4" y={y + 15} fill="currentColor" fontSize="11" opacity="0.8">
                {item.label}
              </text>
              <rect x="98" y={y + 3} width="240" height="14" rx="4" fill="var(--bg-muted)" />
              <rect
                x="98"
                y={y + 3}
                width={Math.max(val > 0 ? 6 : 0, barW)}
                height="14"
                rx="4"
                fill={item.color}
              />
              <text x="348" y={y + 15} fill="currentColor" fontSize="11" fontWeight="700">
                {val} {total > 0 ? `(${Math.round((val / total) * 100)}%)` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function PriorityBarsSvg({ breakdown }: { breakdown: AnalyticsBreakdown }) {
  const maxVal = Math.max(1, ...Object.values(breakdown.byPriority));
  const chartHeight = 110;

  return (
    <svg
      role="img"
      aria-label="Engineering task priority distribution"
      viewBox="0 0 360 155"
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      {PRIO_META.map((p, idx) => {
        const val = breakdown.byPriority[p.key];
        const barH = Math.round((val / maxVal) * chartHeight);
        const x = 30 + idx * 82;
        const y = 120 - barH;
        return (
          <g key={p.key}>
            <rect x={x} y={10} width="46" height={chartHeight} rx="6" fill="var(--bg-muted)" />
            <rect
              x={x}
              y={y}
              width="46"
              height={Math.max(val > 0 ? 4 : 0, barH)}
              rx="6"
              fill={p.color}
            />
            <text x={x + 23} y={138} textAnchor="middle" fill="currentColor" fontSize="11">
              {p.label}
            </text>
            <text
              x={x + 23}
              y={Math.max(22, y - 4)}
              textAnchor="middle"
              fill="currentColor"
              fontSize="11"
              fontWeight="700"
            >
              {val}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ProjectDeliveryChartSvg({
  projects,
  tasks,
}: {
  projects: Project[];
  tasks: EngineeringTask[];
}) {
  if (projects.length === 0) {
    return (
      <div style={{ color: 'var(--text-soft)', fontSize: '0.85rem', padding: '18px 0' }}>
        Create a project to populate live delivery progress charts.
      </div>
    );
  }
  const height = Math.max(84, projects.length * 32 + 12);
  return (
    <svg
      role="img"
      aria-label="Project completion progress bars"
      viewBox={`0 0 440 ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      {projects.map((p, idx) => {
        const pTasks = tasks.filter((t) => t.projectId === p.id);
        const done = pTasks.filter((t) => t.status === 'done').length;
        const pct = pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : 0;
        const y = 10 + idx * 32;
        return (
          <g key={p.id}>
            <text x="4" y={y + 15} fill="currentColor" fontSize="11" fontWeight="600">
              {p.name.length > 22 ? `${p.name.slice(0, 21)}...` : p.name}
            </text>
            <rect x="165" y={y + 4} width="215" height="12" rx="6" fill="var(--bg-muted)" />
            <rect
              x="165"
              y={y + 4}
              width={Math.round((pct / 100) * 215)}
              height="12"
              rx="6"
              fill={p.color}
            />
            <text x="390" y={y + 14} fill="currentColor" fontSize="11" fontWeight="700">
              {pct}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}
