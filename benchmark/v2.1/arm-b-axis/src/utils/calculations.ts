import type {
  EngineeringTask,
  Milestone,
  Project,
  TaskFilterState,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from '../types/orbit';

export const TODAY_ISO = '2026-12-02';

export const STATUS_META: Record<TaskStatus, { label: string; color: string; badge: string }> = {
  backlog: { label: 'Backlog', color: '#64748b', badge: 'orb-badge-neutral' },
  todo: { label: 'Todo', color: '#3b82f6', badge: 'orb-badge-info' },
  in_progress: { label: 'In Progress', color: '#f59e0b', badge: 'orb-badge-warn' },
  in_review: { label: 'In Review', color: '#8b5cf6', badge: 'orb-badge-info' },
  done: { label: 'Done', color: '#10b981', badge: 'orb-badge-ok' },
};

export const STATUS_ORDER: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];

export const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export const PRIORITY_META: Record<TaskPriority, { label: string; badge: string }> = {
  urgent: { label: 'Urgent', badge: 'orb-badge-err' },
  high: { label: 'High', badge: 'orb-badge-warn' },
  medium: { label: 'Medium', badge: 'orb-badge-info' },
  low: { label: 'Low', badge: 'orb-badge-neutral' },
};

export function isTaskOverdue(task: EngineeringTask, refDate = TODAY_ISO): boolean {
  return task.status !== 'done' && Boolean(task.dueDate) && task.dueDate < refDate;
}

export function computeProjectProgress(projectId: string, tasks: EngineeringTask[]): {
  total: number;
  done: number;
  pct: number;
  pointsDone: number;
  pointsTotal: number;
} {
  const scoped = tasks.filter((t) => t.projectId === projectId);
  const done = scoped.filter((t) => t.status === 'done').length;
  const pointsTotal = scoped.reduce((acc, t) => acc + t.storyPoints, 0);
  const pointsDone = scoped
    .filter((t) => t.status === 'done')
    .reduce((acc, t) => acc + t.storyPoints, 0);
  const pct = scoped.length > 0 ? Math.round((done / scoped.length) * 100) : 0;
  return { total: scoped.length, done, pct, pointsDone, pointsTotal };
}

export function filterAndSortTasks(
  tasks: EngineeringTask[],
  filters: TaskFilterState,
  refDate = TODAY_ISO,
): EngineeringTask[] {
  const q = filters.search.trim().toLowerCase();
  const filtered = tasks.filter((t) => {
    if (filters.status !== 'all' && t.status !== filters.status) return false;
    if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
    if (filters.projectId !== 'all' && t.projectId !== filters.projectId) return false;
    if (filters.assigneeId === 'unassigned') {
      if (t.assigneeId !== '') return false;
    } else if (filters.assigneeId !== 'all' && t.assigneeId !== filters.assigneeId) {
      return false;
    }
    if (filters.overdueOnly && !isTaskOverdue(t, refDate)) return false;
    if (q) {
      const hay = `${t.key} ${t.title} ${t.description} ${t.labels.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'due_asc':
        return a.dueDate.localeCompare(b.dueDate);
      case 'due_desc':
        return b.dueDate.localeCompare(a.dueDate);
      case 'priority_desc':
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      case 'priority_asc':
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      case 'updated_desc':
        return b.updatedAt.localeCompare(a.updatedAt);
    }
  });
}

export interface WorkspaceKpis {
  totalProjects: number;
  atRiskProjects: number;
  totalTasks: number;
  doneTasks: number;
  inFlightTasks: number;
  overdueTasks: number;
  totalPoints: number;
  completedPoints: number;
  completionPct: number;
  utilizationPct: number;
  openMilestones: number;
}

export function computeWorkspaceKpis(
  projects: Project[],
  tasks: EngineeringTask[],
  members: TeamMember[],
  milestones: Milestone[],
  refDate = TODAY_ISO,
): WorkspaceKpis {
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const inFlightTasks = tasks.filter(
    (t) => t.status === 'in_progress' || t.status === 'in_review',
  ).length;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t, refDate)).length;
  const atRiskProjects = projects.filter((p) => p.health !== 'on_track').length;
  const totalPoints = tasks.reduce((s, t) => s + t.storyPoints, 0);
  const completedPoints = tasks
    .filter((t) => t.status === 'done')
    .reduce((s, t) => s + t.storyPoints, 0);
  const completionPct = tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0;

  const totalCapacity = members.reduce((s, m) => s + m.capacityHours, 0);
  const activeHours = tasks
    .filter((t) => t.status !== 'done')
    .reduce((s, t) => s + t.estimateHours, 0);
  const utilizationPct =
    totalCapacity > 0 ? Math.min(100, Math.round((activeHours / totalCapacity) * 100)) : 0;
  const openMilestones = milestones.filter((m) => !m.completed).length;

  return {
    totalProjects: projects.length,
    atRiskProjects,
    totalTasks: tasks.length,
    doneTasks,
    inFlightTasks,
    overdueTasks,
    totalPoints,
    completedPoints,
    completionPct,
    utilizationPct,
    openMilestones,
  };
}

export interface BurndownPoint {
  label: string;
  ideal: number;
  actual: number;
}

export function computeBurndownSeries(tasks: EngineeringTask[]): BurndownPoint[] {
  const totalPts = Math.max(12, tasks.reduce((s, t) => s + t.storyPoints, 0));
  const remainingPts = tasks
    .filter((t) => t.status !== 'done')
    .reduce((s, t) => s + t.storyPoints, 0);
  const delta = Math.max(0, totalPts - remainingPts);

  const days = ['D1', 'D3', 'D5', 'D7', 'D9', 'D11', 'Today'];
  return days.map((label, idx) => {
    const progress = idx / (days.length - 1);
    const ideal = Math.round(totalPts * (1 - progress));
    const curve = Math.round(totalPts - delta * Math.pow(progress, 0.85));
    return { label, ideal, actual: Math.max(remainingPts, curve) };
  });
}

export interface MemberWorkloadSummary {
  member: TeamMember;
  openCount: number;
  inProgressCount: number;
  doneCount: number;
  assignedHours: number;
  utilizationPct: number;
  overloaded: boolean;
}

export function computeMemberWorkload(
  member: TeamMember,
  tasks: EngineeringTask[],
): MemberWorkloadSummary {
  const mine = tasks.filter((t) => t.assigneeId === member.id);
  const openTasks = mine.filter((t) => t.status !== 'done');
  const openCount = openTasks.length;
  const inProgressCount = mine.filter(
    (t) => t.status === 'in_progress' || t.status === 'in_review',
  ).length;
  const doneCount = mine.filter((t) => t.status === 'done').length;
  const assignedHours = openTasks.reduce((s, t) => s + t.estimateHours, 0);
  const utilizationPct =
    member.capacityHours > 0 ? Math.round((assignedHours / member.capacityHours) * 100) : 0;

  return {
    member,
    openCount,
    inProgressCount,
    doneCount,
    assignedHours,
    utilizationPct,
    overloaded: utilizationPct > 95 || inProgressCount > member.wipLimit,
  };
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return 'No date';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  return `${months[m] ?? parts[1]} ${d}`;
}
