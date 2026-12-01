export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export type ViewMode = 'dashboard' | 'projects' | 'tasks';

export type TaskSortField = 'dueDate' | 'priority' | 'updatedAt';

export type SortDirection = 'asc' | 'desc';

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  deadline: string; // YYYY-MM-DD or ''
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD or ''
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  completedAt?: string;
}

export interface TaskFilters {
  search: string;
  status: TaskStatus | 'all';
  priority: TaskPriority | 'all';
  projectId: string | 'all';
  overdueOnly: boolean;
}

export interface ProjectColorOption {
  name: string;
  value: string;
}

export const PROJECT_COLORS: ProjectColorOption[] = [
  { name: 'Indigo', value: '#4f46e5' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Sky', value: '#0284c7' },
  { name: 'Teal', value: '#0d9488' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Orange', value: '#ea580c' },
  { name: 'Rose', value: '#e11d48' },
];

export const PRIORITY_ORDER: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Todo',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};
