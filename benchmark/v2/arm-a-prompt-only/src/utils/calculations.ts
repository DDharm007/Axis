import {
  Cycle,
  Milestone,
  Project,
  ProjectHealth,
  ProjectStatus,
  Task,
  TaskPriority,
  TaskStatus,
  TaskType,
  TeamMember,
} from '../types/orbit';

export const TASK_STATUS_ORDER: TaskStatus[] = [
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'blocked',
  'done',
];

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; short: string; color: string; bgClass: string; textClass: string; dotClass: string }
> = {
  backlog: {
    label: 'Backlog',
    short: 'Backlog',
    color: '#64748b',
    bgClass: 'bg-slate-500/12 border-slate-500/25',
    textClass: 'text-slate-400',
    dotClass: 'bg-slate-400',
  },
  todo: {
    label: 'Todo',
    short: 'Todo',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/12 border-blue-500/25',
    textClass: 'text-blue-400',
    dotClass: 'bg-blue-400',
  },
  in_progress: {
    label: 'In Progress',
    short: 'Active',
    color: '#6366f1',
    bgClass: 'bg-indigo-500/15 border-indigo-500/30',
    textClass: 'text-indigo-400',
    dotClass: 'bg-indigo-400',
  },
  in_review: {
    label: 'In Review',
    short: 'Review',
    color: '#06b6d4',
    bgClass: 'bg-cyan-500/15 border-cyan-500/30',
    textClass: 'text-cyan-400',
    dotClass: 'bg-cyan-400',
  },
  blocked: {
    label: 'Blocked',
    short: 'Blocked',
    color: '#f43f5e',
    bgClass: 'bg-rose-500/15 border-rose-500/35',
    textClass: 'text-rose-400',
    dotClass: 'bg-rose-500',
  },
  done: {
    label: 'Done',
    short: 'Done',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15 border-emerald-500/30',
    textClass: 'text-emerald-400',
    dotClass: 'bg-emerald-400',
  },
};

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; rank: number; color: string; badgeClass: string }
> = {
  urgent: {
    label: 'Urgent',
    rank: 4,
    color: '#f43f5e',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
  high: {
    label: 'High',
    rank: 3,
    color: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  medium: {
    label: 'Medium',
    rank: 2,
    color: '#6366f1',
    badgeClass: 'bg-indigo-500/12 text-indigo-400 border-indigo-500/25',
  },
  low: {
    label: 'Low',
    rank: 1,
    color: '#64748b',
    badgeClass: 'bg-slate-500/12 text-slate-400 border-slate-500/25',
  },
};

export const TASK_TYPE_META: Record<TaskType, { label: string; badgeClass: string }> = {
  feature: { label: 'Feature', badgeClass: 'bg-indigo-500/12 text-indigo-400 border-indigo-500/25' },
  bug: { label: 'Bug', badgeClass: 'bg-rose-500/12 text-rose-400 border-rose-500/25' },
  infra: { label: 'Infra', badgeClass: 'bg-cyan-500/12 text-cyan-400 border-cyan-500/25' },
  tech_debt: { label: 'Tech Debt', badgeClass: 'bg-amber-500/12 text-amber-400 border-amber-500/25' },
  security: { label: 'Security', badgeClass: 'bg-violet-500/12 text-violet-400 border-violet-500/25' },
};

export const PROJECT_HEALTH_META: Record<
  ProjectHealth,
  { label: string; badgeClass: string; dotClass: string }
> = {
  on_track: {
    label: 'On Track',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
  },
  at_risk: {
    label: 'At Risk',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  off_track: {
    label: 'Off Track',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    dotClass: 'bg-rose-500',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    dotClass: 'bg-cyan-400',
  },
};

export const PROJECT_STATUS_META: Record<ProjectStatus, { label: string }> = {
  planned: { label: 'Planned' },
  active: { label: 'Active' },
  paused: { label: 'Paused' },
  completed: { label: 'Completed' },
};

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isTaskOverdue(task: Task): boolean {
  if (task.status === 'done' || !task.dueDate) return false;
  return task.dueDate < todayISO();
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 'recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days}d ago`;
  return formatShortDate(iso);
}

export interface ProjectMetrics {
  totalTasks: number;
  doneTasks: number;
  blockedTasks: number;
  totalPoints: number;
  donePoints: number;
  progressPct: number;
  totalMilestones: number;
  completedMilestones: number;
}

export function computeProjectMetrics(
  project: Project,
  tasks: Task[],
  milestones: Milestone[]
): ProjectMetrics {
  const pTasks = tasks.filter((t) => t.projectId === project.id);
  const pMilestones = milestones.filter((m) => m.projectId === project.id);
  const doneTasks = pTasks.filter((t) => t.status === 'done').length;
  const blockedTasks = pTasks.filter((t) => t.status === 'blocked').length;
  const totalPoints = pTasks.reduce((sum, t) => sum + t.storyPoints, 0);
  const donePoints = pTasks
    .filter((t) => t.status === 'done')
    .reduce((sum, t) => sum + t.storyPoints, 0);
  const progressPct =
    totalPoints > 0
      ? Math.round((donePoints / totalPoints) * 100)
      : pTasks.length > 0
        ? Math.round((doneTasks / pTasks.length) * 100)
        : project.status === 'completed'
          ? 100
          : 0;

  return {
    totalTasks: pTasks.length,
    doneTasks,
    blockedTasks,
    totalPoints,
    donePoints,
    progressPct,
    totalMilestones: pMilestones.length,
    completedMilestones: pMilestones.filter((m) => m.completed).length,
  };
}

export interface MemberWorkload {
  member: TeamMember;
  activeTasks: Task[];
  completedTasks: Task[];
  blockedTasks: Task[];
  inReviewTasks: Task[];
  allocatedPoints: number;
  completedPoints: number;
  utilizationPct: number;
  statusFlag: 'underloaded' | 'optimal' | 'high' | 'overloaded';
}

export function computeMemberWorkload(member: TeamMember, tasks: Task[]): MemberWorkload {
  const mine = tasks.filter((t) => t.assigneeId === member.id);
  const activeTasks = mine.filter((t) => t.status !== 'done' && t.status !== 'backlog');
  const completedTasks = mine.filter((t) => t.status === 'done');
  const blockedTasks = mine.filter((t) => t.status === 'blocked');
  const inReviewTasks = mine.filter((t) => t.status === 'in_review');

  const allocatedPoints = activeTasks.reduce((sum, t) => sum + t.storyPoints, 0);
  const completedPoints = completedTasks.reduce((sum, t) => sum + t.storyPoints, 0);
  const cap = Math.max(1, member.weeklyCapacityPoints);
  const utilizationPct = Math.round((allocatedPoints / cap) * 100);

  let statusFlag: MemberWorkload['statusFlag'] = 'optimal';
  if (utilizationPct > 100) statusFlag = 'overloaded';
  else if (utilizationPct >= 82) statusFlag = 'high';
  else if (utilizationPct < 40) statusFlag = 'underloaded';

  return {
    member,
    activeTasks,
    completedTasks,
    blockedTasks,
    inReviewTasks,
    allocatedPoints,
    completedPoints,
    utilizationPct,
    statusFlag,
  };
}

export interface FocusInsight {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  subtitle: string;
  actionLabel: string;
  targetType: 'task' | 'project' | 'workload';
  targetId: string;
}

export function computeFocusInsights(
  workspaceTasks: Task[],
  workspaceProjects: Project[],
  milestones: Milestone[],
  workloads: MemberWorkload[]
): FocusInsight[] {
  const insights: FocusInsight[] = [];

  for (const t of workspaceTasks) {
    if (t.status === 'blocked') {
      insights.push({
        id: `ins-blk-${t.id}`,
        severity: isTaskOverdue(t) || t.priority === 'urgent' ? 'critical' : 'warning',
        title: `${t.id} is blocked${isTaskOverdue(t) ? ' & overdue' : ''}`,
        subtitle: t.title,
        actionLabel: 'Inspect Blocker',
        targetType: 'task',
        targetId: t.id,
      });
    } else if (isTaskOverdue(t)) {
      insights.push({
        id: `ins-ovd-${t.id}`,
        severity: 'warning',
        title: `${t.id} missed target date (${formatShortDate(t.dueDate)})`,
        subtitle: t.title,
        actionLabel: 'Reschedule',
        targetType: 'task',
        targetId: t.id,
      });
    }
  }

  for (const w of workloads) {
    if (w.utilizationPct > 100) {
      insights.push({
        id: `ins-load-${w.member.id}`,
        severity: 'warning',
        title: `${w.member.name} at ${w.utilizationPct}% sprint load`,
        subtitle: `${w.allocatedPoints} pts active across ${w.activeTasks.length} tasks (capacity ${w.member.weeklyCapacityPoints} pts).`,
        actionLabel: 'Rebalance Queue',
        targetType: 'workload',
        targetId: w.member.id,
      });
    }
  }

  const unassignedHigh = workspaceTasks.filter(
    (t) => !t.assigneeId && t.status !== 'done' && (t.priority === 'urgent' || t.priority === 'high')
  );
  if (unassignedHigh.length > 0) {
    const first = unassignedHigh[0];
    insights.push({
      id: `ins-unass-${first.id}`,
      severity: 'info',
      title: `${unassignedHigh.length} high-priority task${unassignedHigh.length > 1 ? 's' : ''} unassigned`,
      subtitle: `${first.id}: ${first.title}`,
      actionLabel: 'Assign Owner',
      targetType: 'task',
      targetId: first.id,
    });
  }

  for (const p of workspaceProjects) {
    if (p.health === 'at_risk' || p.health === 'off_track') {
      const openMs = milestones.filter((m) => m.projectId === p.id && !m.completed).length;
      insights.push({
        id: `ins-proj-${p.id}`,
        severity: p.health === 'off_track' ? 'critical' : 'warning',
        title: `${p.name} marked ${PROJECT_HEALTH_META[p.health].label}`,
        subtitle: `${openMs} open milestone${openMs === 1 ? '' : 's'} · Target ${formatShortDate(p.targetDate)}`,
        actionLabel: 'View Project',
        targetType: 'project',
        targetId: p.id,
      });
    }
  }

  return insights.slice(0, 6);
}

export interface BurndownPoint {
  day: string;
  ideal: number;
  actual: number;
}

export function computeActiveCycleBurndown(cycle: Cycle | undefined, tasks: Task[]): BurndownPoint[] {
  const cycleTasks = cycle ? tasks.filter((t) => t.cycleId === cycle.id) : tasks;
  const totalPts = Math.max(
    cycle?.plannedPoints ?? 0,
    cycleTasks.reduce((s, t) => s + t.storyPoints, 0)
  );
  const donePts = cycleTasks
    .filter((t) => t.status === 'done')
    .reduce((s, t) => s + t.storyPoints, 0);
  const remainingNow = Math.max(0, totalPts - donePts);

  const days = 10;
  const points: BurndownPoint[] = [];
  for (let i = 0; i <= days; i++) {
    const ideal = Math.round((totalPts * (days - i)) / days);
    // Curve from totalPts down to remainingNow at day 6 (mid-cycle), then projected
    let actual: number;
    if (i <= 6) {
      const t = i / 6;
      const eased = 1 - Math.pow(1 - t, 1.35);
      actual = Math.round(totalPts - (totalPts - remainingNow) * eased);
    } else {
      const t = (i - 6) / 4;
      actual = Math.max(0, Math.round(remainingNow * (1 - t * 0.78)));
    }
    points.push({
      day: `D${i + 1}`,
      ideal,
      actual,
    });
  }
  return points;
}

export function computeWorkspaceTelemetry(tasks: Task[], projects: Project[], cycles: Cycle[]) {
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const activeTasks = tasks.filter((t) => t.status === 'in_progress' || t.status === 'in_review').length;
  const blockedTasks = tasks.filter((t) => t.status === 'blocked').length;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t)).length;

  const totalPoints = tasks.reduce((s, t) => s + t.storyPoints, 0);
  const completedPoints = tasks
    .filter((t) => t.status === 'done')
    .reduce((s, t) => s + t.storyPoints, 0);
  const activePoints = tasks
    .filter((t) => t.status !== 'done' && t.status !== 'backlog')
    .reduce((s, t) => s + t.storyPoints, 0);

  // Average cycle time in days for completed tasks
  const completedWithDates = tasks.filter((t) => t.status === 'done' && t.completedAt);
  let avgCycleDays = 3.2;
  if (completedWithDates.length > 0) {
    const totalDays = completedWithDates.reduce((sum, t) => {
      const start = new Date(t.createdAt).getTime();
      const end = new Date(t.completedAt!).getTime();
      const days = Math.max(0.5, (end - start) / (1000 * 60 * 60 * 24));
      return sum + days;
    }, 0);
    avgCycleDays = Number((totalDays / completedWithDates.length).toFixed(1));
  }

  const activeProjects = projects.filter((p) => p.status === 'active');
  const onTrackCount = activeProjects.filter((p) => p.health === 'on_track').length;
  const onTrackPct =
    activeProjects.length > 0 ? Math.round((onTrackCount / activeProjects.length) * 100) : 100;

  const activeCycle = cycles.find((c) => c.status === 'active') ?? cycles[0];

  return {
    totalTasks,
    doneTasks,
    activeTasks,
    blockedTasks,
    overdueTasks,
    totalPoints,
    completedPoints,
    activePoints,
    avgCycleDays,
    onTrackCount,
    activeProjectsCount: activeProjects.length,
    onTrackPct,
    activeCycle,
  };
}

export function exportTasksToCSV(tasks: Task[], members: TeamMember[], projects: Project[]): string {
  const memberMap = new Map(members.map((m) => [m.id, m.name]));
  const projMap = new Map(projects.map((p) => [p.id, p.name]));
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;

  const header = ['ID', 'Title', 'Status', 'Priority', 'Type', 'Points', 'Assignee', 'Project', 'Due Date', 'Labels'];
  const rows = tasks.map((t) => [
    t.id,
    escape(t.title),
    TASK_STATUS_META[t.status].label,
    TASK_PRIORITY_META[t.priority].label,
    TASK_TYPE_META[t.type].label,
    String(t.storyPoints),
    escape(t.assigneeId ? memberMap.get(t.assigneeId) ?? 'Unknown' : 'Unassigned'),
    escape(projMap.get(t.projectId) ?? '—'),
    t.dueDate,
    escape(t.labels.join('; ')),
  ]);

  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
