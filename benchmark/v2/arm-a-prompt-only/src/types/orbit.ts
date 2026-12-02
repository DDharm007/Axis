export type ViewId =
  | 'command-center'
  | 'tasks'
  | 'projects'
  | 'roadmap'
  | 'workload'
  | 'analytics'
  | 'activity'
  | 'settings';

export type TaskViewMode = 'kanban' | 'table' | 'roadmap';

export type TaskStatus =
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'in_review'
  | 'blocked'
  | 'done';

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export type TaskType = 'feature' | 'bug' | 'infra' | 'tech_debt' | 'security';

export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track' | 'completed';

export type ProjectStatus = 'planned' | 'active' | 'paused' | 'completed';

export type MemberAvailability = 'available' | 'deep_work' | 'overloaded' | 'pto';

export type AccentTone = 'indigo' | 'cyan' | 'emerald' | 'amber' | 'violet' | 'rose' | 'slate';

export interface Workspace {
  id: string;
  name: string;
  key: string;
  description: string;
  accent: 'indigo' | 'cyan' | 'emerald' | 'amber' | 'violet';
  sprintLengthDays: number;
  wipLimit: number;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  squad: string;
  email: string;
  avatarColor: string;
  initials: string;
  availability: MemberAvailability;
  weeklyCapacityPoints: number;
  workspaceIds: string[];
  timezone: string;
}

export interface Cycle {
  id: string;
  workspaceId: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'completed' | 'active' | 'upcoming';
  plannedPoints: number;
  completedPointsSnapshot?: number;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  dueDate: string;
  completed: boolean;
  ownerId: string;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  code: string;
  description: string;
  status: ProjectStatus;
  health: ProjectHealth;
  leadId: string;
  startDate: string;
  targetDate: string;
  labels: string[];
  createdAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface LabelDef {
  id: string;
  workspaceId: string;
  name: string;
  color: AccentTone;
}

export interface Task {
  id: string;
  workspaceId: string;
  projectId: string;
  milestoneId?: string;
  cycleId?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  assigneeId: string | null;
  reporterId: string;
  storyPoints: number;
  labels: string[];
  startDate: string;
  dueDate: string;
  subtasks: Subtask[];
  comments: TaskComment[];
  blockedByIds: string[];
  prNumber?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface ActivityEvent {
  id: string;
  workspaceId: string;
  actorId: string;
  kind:
    | 'task_created'
    | 'task_updated'
    | 'task_completed'
    | 'task_blocked'
    | 'comment_added'
    | 'project_updated'
    | 'milestone_completed'
    | 'workspace_created';
  entityType: 'task' | 'project' | 'milestone' | 'workspace';
  entityId: string;
  summary: string;
  detail?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  read: boolean;
  entityType?: 'task' | 'project';
  entityId?: string;
  createdAt: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  density: 'comfortable' | 'compact';
  showSubtasksOnBoard: boolean;
  enableKeyboardShortcuts: boolean;
  currentUserId: string;
}

export interface OrbitState {
  version: number;
  activeWorkspaceId: string;
  workspaces: Workspace[];
  members: TeamMember[];
  cycles: Cycle[];
  projects: Project[];
  milestones: Milestone[];
  labels: LabelDef[];
  tasks: Task[];
  activities: ActivityEvent[];
  notifications: NotificationItem[];
  settings: AppSettings;
  nextTaskNumbers: Record<string, number>;
}
