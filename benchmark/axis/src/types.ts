export type Priority = 'low' | 'medium' | 'high';

export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export type ActiveTab = 'dashboard' | 'projects' | 'tasks';

export type SortMode = 'due_asc' | 'due_desc' | 'priority_desc' | 'priority_asc';

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  deadline: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  updatedAt: string;
}

export interface TaskFilterState {
  search: string;
  status: TaskStatus | 'all';
  priority: Priority | 'all';
  projectId: string | 'all';
  overdueOnly: boolean;
  sort: SortMode;
}

export const COLOR_PALETTE = [
  { label: 'Cobalt', hex: '#2563eb' },
  { label: 'Indigo', hex: '#4f46e5' },
  { label: 'Emerald', hex: '#059669' },
  { label: 'Amber', hex: '#d97706' },
  { label: 'Rose', hex: '#e11d48' },
  { label: 'Teal', hex: '#0d9488' },
  { label: 'Slate', hex: '#475569' },
];
