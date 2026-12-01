import type { TaskStatus } from '../types';

/**
 * Returns today's local date as YYYY-MM-DD.
 */
export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns a local date offset by `days` from today as YYYY-MM-DD.
 */
export function addDaysISO(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns an ISO timestamp offset by `hours` from now.
 */
export function addHoursTimestamp(hours: number): string {
  const date = new Date();
  date.setHours(date.getHours() + hours);
  return date.toISOString();
}

/**
 * Checks whether a task is overdue.
 * Completed tasks or tasks without a due date are never overdue.
 */
export function isTaskOverdue(dueDate: string, status: TaskStatus): boolean {
  if (!dueDate || status === 'completed') return false;
  return dueDate < getTodayISO();
}

/**
 * Checks whether a project deadline has passed.
 */
export function isDeadlinePast(deadline: string): boolean {
  if (!deadline) return false;
  return deadline < getTodayISO();
}

/**
 * Formats a YYYY-MM-DD string into a human-friendly label.
 */
export function formatDueDate(dateStr: string): string {
  if (!dateStr) return 'No due date';
  const today = getTodayISO();
  if (dateStr === today) return 'Today';
  if (dateStr === addDaysISO(1)) return 'Tomorrow';
  if (dateStr === addDaysISO(-1)) return 'Yesterday';

  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: year !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Formats an ISO timestamp as a concise relative string.
 */
export function formatRelativeTime(isoStr: string): string {
  const timestamp = Date.parse(isoStr);
  if (Number.isNaN(timestamp)) return 'Recently';
  const diffMs = Date.now() - timestamp;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}
