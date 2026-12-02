export type NavRoute =
  | '/'
  | '/workspaces'
  | '/projects'
  | '/projects/:id'
  | '/board'
  | '/tasks'
  | '/roadmap'
  | '/team'
  | '/analytics'
  | '/settings';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';
export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track';
export type ProjectStatus = 'planned' | 'active' | 'paused' | 'completed';
export type ThemeMode = 'dark' | 'light';
export type DensityMode = 'comfortable' | 'compact';

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  accentColor: string;
  cycleName: string;
  cycleStart: string;
  cycleEnd: string;
  createdAt: string;
}

export interface Project {
  id: string;
  workspaceId: string;
  code: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  health: ProjectHealth;
  leadId: string;
  color: string;
  startDate: string;
  targetDate: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  workspaceId: string;
  projectId: string;
  title: string;
  dueDate: string;
  completed: boolean;
  progressPct: number;
}

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface EngineeringTask {
  id: string;
  key: string;
  workspaceId: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  labels: string[];
  storyPoints: number;
  estimateHours: number;
  dueDate: string;
  subtasks: SubtaskItem[];
  comments: TaskComment[];
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  workspaceId: string;
  name: string;
  role: string;
  capacityHours: number;
  wipLimit: number;
  avatarColor: string;
}

export interface ActivityEvent {
  id: string;
  workspaceId: string;
  actorId: string;
  entityType: 'workspace' | 'project' | 'milestone' | 'task' | 'member' | 'settings';
  entityId: string;
  summary: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical';
  read: boolean;
  targetRoute: NavRoute;
  createdAt: string;
}

export interface OrbitSettings {
  theme: ThemeMode;
  density: DensityMode;
  notificationsEnabled: boolean;
  defaultRoute: NavRoute;
  profileName: string;
  profileRole: string;
}

export interface OrbitState {
  schemaVersion: number;
  activeWorkspaceId: string;
  workspaces: Workspace[];
  projects: Project[];
  milestones: Milestone[];
  tasks: EngineeringTask[];
  members: TeamMember[];
  activities: ActivityEvent[];
  notifications: NotificationItem[];
  settings: OrbitSettings;
}

export type TaskSortMode = 'due_asc' | 'due_desc' | 'priority_desc' | 'priority_asc' | 'updated_desc';

export interface TaskFilterState {
  search: string;
  status: TaskStatus | 'all';
  priority: TaskPriority | 'all';
  projectId: string | 'all';
  assigneeId: string | 'all';
  overdueOnly: boolean;
  sort: TaskSortMode;
}
