import type {
  EngineeringTask,
  Milestone,
  Project,
  TaskPriority,
  TaskStatus,
  TaskType,
  TeamMember,
  Workspace,
} from '../types/orbit';

export interface WorkspaceMetrics {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  blockedTasks: number;
  urgentTasks: number;
  totalPoints: number;
  completedPoints: number;
  completionRatePct: number;
  velocityPct: number;
  avgCapacityUtilPct: number;
  overloadedMembersCount: number;
  healthyProjectsCount: number;
  atRiskProjectsCount: number;
  daysUntilSprintEnd: number;
}

export interface MemberWorkload {
  member: TeamMember;
  activeTasks: EngineeringTask[];
  completedTasks: EngineeringTask[];
  assignedPoints: number;
  completedPoints: number;
  utilizationPct: number;
  wipCount: number;
  overWipLimit: boolean;
  overloaded: boolean;
  byStatus: Record<TaskStatus, number>;
}

export interface ProjectSummary {
  project: Project;
  totalTasks: number;
  completedTasks: number;
  blockedTasks: number;
  inProgressTasks: number;
  totalPoints: number;
  completedPoints: number;
  progressPct: number;
  milestones: Milestone[];
  completedMilestones: number;
}

export const STATUS_META: Record<
  TaskStatus,
  { label: string; shortLabel: string; color: string; bg: string; order: number }
> = {
  backlog: {
    label: 'Backlog',
    shortLabel: 'Backlog',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.14)',
    order: 0,
  },
  todo: {
    label: 'To Do',
    shortLabel: 'To Do',
    color: '#CBD5E1',
    bg: 'rgba(148, 163, 184, 0.18)',
    order: 1,
  },
  in_progress: {
    label: 'In Progress',
    shortLabel: 'Active',
    color: '#818CF8',
    bg: 'rgba(99, 102, 241, 0.16)',
    order: 2,
  },
  in_review: {
    label: 'In Review',
    shortLabel: 'Review',
    color: '#22D3EE',
    bg: 'rgba(6, 182, 212, 0.16)',
    order: 3,
  },
  blocked: {
    label: 'Blocked',
    shortLabel: 'Blocked',
    color: '#F87171',
    bg: 'rgba(239, 68, 68, 0.16)',
    order: 4,
  },
  done: {
    label: 'Done',
    shortLabel: 'Done',
    color: '#34D399',
    bg: 'rgba(16, 185, 129, 0.16)',
    order: 5,
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; short: string; color: string; bg: string; weight: number }
> = {
  urgent: {
    label: 'Urgent',
    short: 'P0',
    color: '#F87171',
    bg: 'rgba(239, 68, 68, 0.16)',
    weight: 4,
  },
  high: {
    label: 'High',
    short: 'P1',
    color: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.16)',
    weight: 3,
  },
  medium: {
    label: 'Medium',
    short: 'P2',
    color: '#818CF8',
    bg: 'rgba(99, 102, 241, 0.14)',
    weight: 2,
  },
  low: {
    label: 'Low',
    short: 'P3',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.14)',
    weight: 1,
  },
};

export const TYPE_META: Record<TaskType, { label: string; color: string }> = {
  feature: { label: 'Feature', color: '#818CF8' },
  bug: { label: 'Bug', color: '#F59E0B' },
  chore: { label: 'Chore', color: '#94A3B8' },
  incident: { label: 'Incident', color: '#EF4444' },
};

export const HEALTH_META = {
  on_track: { label: 'On Track', color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' },
  at_risk: { label: 'At Risk', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' },
  off_track: { label: 'Off Track', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' },
} as const;

export function computeMemberWorkloads(
  workspace: Workspace,
  members: TeamMember[],
  tasks: EngineeringTask[],
): MemberWorkload[] {
  const wsMembers = members.filter((m) => m.workspaceIds.includes(workspace.id));
  const wsTasks = tasks.filter((t) => t.workspaceId === workspace.id);

  return wsMembers.map((member) => {
    const memberTasks = wsTasks.filter((t) => t.assigneeId === member.id);
    const activeTasks = memberTasks.filter((t) => t.status !== 'done');
    const completedTasks = memberTasks.filter((t) => t.status === 'done');

    const assignedPoints = activeTasks.reduce((sum, t) => sum + t.estimatePoints, 0);
    const completedPoints = completedTasks.reduce((sum, t) => sum + t.estimatePoints, 0);
    const utilizationPct =
      member.capacityPoints > 0 ? Math.round((assignedPoints / member.capacityPoints) * 100) : 0;

    const wipCount = memberTasks.filter(
      (t) => t.status === 'in_progress' || t.status === 'in_review',
    ).length;

    const byStatus: Record<TaskStatus, number> = {
      backlog: 0,
      todo: 0,
      in_progress: 0,
      in_review: 0,
      blocked: 0,
      done: 0,
    };
    for (const t of memberTasks) {
      byStatus[t.status] += 1;
    }

    return {
      member,
      activeTasks,
      completedTasks,
      assignedPoints,
      completedPoints,
      utilizationPct,
      wipCount,
      overWipLimit: wipCount > workspace.wipLimitPerMember,
      overloaded: utilizationPct > 100,
      byStatus,
    };
  });
}

export function computeProjectSummaries(
  workspaceId: string,
  projects: Project[],
  milestones: Milestone[],
  tasks: EngineeringTask[],
): ProjectSummary[] {
  return projects
    .filter((p) => p.workspaceId === workspaceId)
    .map((project) => {
      const projTasks = tasks.filter((t) => t.projectId === project.id);
      const projMilestones = milestones.filter((m) => m.projectId === project.id);
      const completedTasks = projTasks.filter((t) => t.status === 'done').length;
      const blockedTasks = projTasks.filter((t) => t.status === 'blocked').length;
      const inProgressTasks = projTasks.filter(
        (t) => t.status === 'in_progress' || t.status === 'in_review',
      ).length;
      const totalPoints = projTasks.reduce((sum, t) => sum + t.estimatePoints, 0);
      const completedPoints = projTasks
        .filter((t) => t.status === 'done')
        .reduce((sum, t) => sum + t.estimatePoints, 0);

      const progressPct =
        totalPoints > 0
          ? Math.round((completedPoints / totalPoints) * 100)
          : projTasks.length > 0
            ? Math.round((completedTasks / projTasks.length) * 100)
            : project.status === 'completed'
              ? 100
              : 0;

      return {
        project,
        totalTasks: projTasks.length,
        completedTasks,
        blockedTasks,
        inProgressTasks,
        totalPoints,
        completedPoints,
        progressPct,
        milestones: projMilestones,
        completedMilestones: projMilestones.filter((m) => m.status === 'completed').length,
      };
    });
}

export function computeWorkspaceMetrics(
  workspace: Workspace,
  projects: Project[],
  tasks: EngineeringTask[],
  members: TeamMember[],
): WorkspaceMetrics {
  const wsTasks = tasks.filter((t) => t.workspaceId === workspace.id);
  const wsProjects = projects.filter((p) => p.workspaceId === workspace.id);
  const workloads = computeMemberWorkloads(workspace, members, tasks);

  const totalTasks = wsTasks.length;
  const completedTasks = wsTasks.filter((t) => t.status === 'done').length;
  const inProgressTasks = wsTasks.filter((t) => t.status === 'in_progress').length;
  const inReviewTasks = wsTasks.filter((t) => t.status === 'in_review').length;
  const blockedTasks = wsTasks.filter((t) => t.status === 'blocked').length;
  const urgentTasks = wsTasks.filter((t) => t.priority === 'urgent' && t.status !== 'done').length;

  const totalPoints = wsTasks.reduce((sum, t) => sum + t.estimatePoints, 0);
  const completedPoints = wsTasks
    .filter((t) => t.status === 'done')
    .reduce((sum, t) => sum + t.estimatePoints, 0);

  const completionRatePct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const velocityPct = totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;

  const avgCapacityUtilPct =
    workloads.length > 0
      ? Math.round(workloads.reduce((sum, w) => sum + w.utilizationPct, 0) / workloads.length)
      : 0;
  const overloadedMembersCount = workloads.filter((w) => w.overloaded || w.overWipLimit).length;

  const healthyProjectsCount = wsProjects.filter((p) => p.health === 'on_track').length;
  const atRiskProjectsCount = wsProjects.filter(
    (p) => p.health === 'at_risk' || p.health === 'off_track',
  ).length;

  const endMs = new Date(`${workspace.sprintEndDate}T00:00:00Z`).getTime();
  const refMs = new Date('2026-12-02T00:00:00Z').getTime();
  const daysUntilSprintEnd = Math.max(0, Math.ceil((endMs - refMs) / (1000 * 60 * 60 * 24)));

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    inReviewTasks,
    blockedTasks,
    urgentTasks,
    totalPoints,
    completedPoints,
    completionRatePct,
    velocityPct,
    avgCapacityUtilPct,
    overloadedMembersCount,
    healthyProjectsCount,
    atRiskProjectsCount,
    daysUntilSprintEnd,
  };
}

export function generateNextTaskKey(projectKey: string, tasks: EngineeringTask[]): string {
  const prefix = `${projectKey.toUpperCase()}-`;
  let maxNum = 100;
  for (const t of tasks) {
    if (t.key.startsWith(prefix)) {
      const n = Number.parseInt(t.key.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `${prefix}${maxNum + 1}`;
}

export function formatRelativeTime(isoString: string): string {
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return isoString;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return isoString.slice(0, 10);
}

export function formatShortDate(yyyyMmDd: string): string {
  const d = new Date(`${yyyyMmDd}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return yyyyMmDd;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function buildTasksCsv(tasks: EngineeringTask[], projects: Project[], members: TeamMember[]): string {
  const projMap = new Map(projects.map((p) => [p.id, p]));
  const memMap = new Map(members.map((m) => [m.id, m]));
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const header = ['Key', 'Title', 'Project', 'Status', 'Priority', 'Type', 'Assignee', 'Points', 'Due Date'].join(
    ',',
  );
  const rows = tasks.map((t) =>
    [
      escape(t.key),
      escape(t.title),
      escape(projMap.get(t.projectId)?.name ?? ''),
      escape(STATUS_META[t.status].label),
      escape(PRIORITY_META[t.priority].label),
      escape(TYPE_META[t.type].label),
      escape(t.assigneeId ? memMap.get(t.assigneeId)?.name ?? 'Unassigned' : 'Unassigned'),
      String(t.estimatePoints),
      t.dueDate,
    ].join(','),
  );
  return [header, ...rows].join('\n');
}
