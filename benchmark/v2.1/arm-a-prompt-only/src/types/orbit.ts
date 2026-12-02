export type NavRoute =
  | 'command-center'
  | 'tasks'
  | 'projects'
  | 'workload'
  | 'analytics'
  | 'activity'
  | 'settings';

export type TaskViewMode = 'board' | 'table' | 'roadmap';

export type TaskStatus =
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'in_review'
  | 'blocked'
  | 'done';

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export type TaskType = 'feature' | 'bug' | 'chore' | 'incident';

export type ProjectStatus = 'active' | 'planning' | 'paused' | 'completed';

export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track';

export type MilestoneStatus = 'open' | 'completed';

export type MemberPresence = 'online' | 'focus' | 'ooo';

export type ThemePreference = 'dark' | 'light' | 'system';

export type DensityMode = 'comfortable' | 'compact';

export interface ChecklistItem {
  id: string;
  text: string;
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
  key: string; // e.g. EGW-104
  workspaceId: string;
  projectId: string;
  milestoneId?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  assigneeId?: string;
  reporterId: string;
  estimatePoints: number;
  labels: string[];
  startDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  checklist: ChecklistItem[];
  comments: TaskComment[];
}

export interface Milestone {
  id: string;
  workspaceId: string;
  projectId: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  status: MilestoneStatus;
}

export interface Project {
  id: string;
  workspaceId: string;
  key: string; // e.g. EGW
  name: string;
  description: string;
  status: ProjectStatus;
  health: ProjectHealth;
  leadId: string;
  startDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  tags: string[];
  color: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  squad: string;
  email: string;
  initials: string;
  avatarColor: string;
  capacityPoints: number;
  presence: MemberPresence;
  timezone: string;
  skills: string[];
  workspaceIds: string[];
}

export type ActivityCategory =
  | 'task_created'
  | 'task_updated'
  | 'task_deleted'
  | 'status_changed'
  | 'priority_changed'
  | 'comment_added'
  | 'project_created'
  | 'project_updated'
  | 'milestone_completed'
  | 'deployment';

export interface ActivityEvent {
  id: string;
  workspaceId: string;
  actorId: string;
  category: ActivityCategory;
  summary: string;
  detail?: string;
  entityType: 'task' | 'project' | 'milestone' | 'workspace';
  entityId: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  workspaceId: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  read: boolean;
  createdAt: string;
  entityType?: 'task' | 'project';
  entityId?: string;
}

export interface WorkspaceIntegration {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  channel: string;
}

export interface Workspace {
  id: string;
  name: string;
  key: string;
  description: string;
  accentColor: string;
  sprintName: string;
  sprintEndDate: string;
  wipLimitPerMember: number;
  incidentSlaHours: number;
  integrations: WorkspaceIntegration[];
}

export interface OrbitPreferences {
  theme: ThemePreference;
  density: DensityMode;
  sidebarCollapsed: boolean;
  reducedMotion: boolean;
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
  notifications: AppNotification[];
  preferences: OrbitPreferences;
}
