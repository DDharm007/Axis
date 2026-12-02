export type NavPage =
  | 'command-center'
  | 'workspaces'
  | 'projects'
  | 'project-detail'
  | 'board'
  | 'tasks'
  | 'roadmap'
  | 'team'
  | 'analytics'
  | 'settings';

export type ProjectStatus = 'planned' | 'active' | 'at_risk' | 'completed';
export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track';
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ThemeMode = 'light' | 'dark';
export type DensityMode = 'comfortable' | 'compact';
export type TaskSortMode = 'due_asc' | 'due_desc' | 'priority_desc' | 'priority_asc' | 'updated_desc';

export interface WorkspaceSettings {
  theme: ThemeMode;
  density: DensityMode;
  notificationsEnabled: boolean;
  emailDigest: boolean;
  defaultTaskView: 'board' | 'tasks';
  profileName: string;
  profileRole: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  accentColor: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  workspaceId: string;
  name: string;
  role: string;
  avatarColor: string;
  capacityHours: number;
}

export interface Project {
  id: string;
  workspaceId: string;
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
  estimateHours: number;
  dueDate: string;
  comments: TaskComment[];
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  workspaceId: string;
  actorId: string;
  entityType: 'project' | 'task' | 'milestone' | 'workspace' | 'settings';
  entityId: string;
  summary: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'success';
  read: boolean;
  timestamp: string;
  targetPage?: NavPage;
}

export interface OrbitState {
  version: number;
  activeWorkspaceId: string;
  workspaces: Workspace[];
  members: TeamMember[];
  projects: Project[];
  milestones: Milestone[];
  tasks: EngineeringTask[];
  activities: ActivityEvent[];
  notifications: NotificationItem[];
  settings: WorkspaceSettings;
}

export interface TaskFilters {
  search: string;
  status: TaskStatus | 'all';
  priority: TaskPriority | 'all';
  projectId: string | 'all';
  assigneeId: string | 'all';
  overdueOnly: boolean;
  sort: TaskSortMode;
}

export const COLOR_SWATCHES = [
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Cobalt', hex: '#2563eb' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Rose', hex: '#f43f5e' },
  { name: 'Cyan', hex: '#06b6d4' },
];
