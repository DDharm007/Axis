import { createSeedProjects, createSeedTasks } from '../data/seedData';
import type { Project, Task, TaskPriority, TaskStatus } from '../types';

const STORAGE_KEY = 'taskflow_state_v1';

export interface PersistedState {
  version: 1;
  projects: Project[];
  tasks: Task[];
}

export interface LoadResult {
  state: PersistedState;
  error: string | null;
}

const VALID_PRIORITIES = new Set<TaskPriority>(['low', 'medium', 'high']);
const VALID_STATUSES = new Set<TaskStatus>(['todo', 'in_progress', 'completed']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidProject(value: unknown): value is Project {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.color === 'string' &&
    typeof value.deadline === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

function isValidTask(value: unknown): value is Task {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.projectId === 'string' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    typeof value.priority === 'string' &&
    VALID_PRIORITIES.has(value.priority as TaskPriority) &&
    typeof value.status === 'string' &&
    VALID_STATUSES.has(value.status as TaskStatus) &&
    typeof value.dueDate === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

export function createDefaultState(): PersistedState {
  return {
    version: 1,
    projects: createSeedProjects(),
    tasks: createSeedTasks(),
  };
}

export function loadPersistedState(): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultState();
      savePersistedState(initial);
      return { state: initial, error: null };
    }

    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.tasks)
    ) {
      throw new Error('Stored workspace data had an unexpected format.');
    }

    const projects = parsed.projects.filter(isValidProject);
    const projectIds = new Set(projects.map((p) => p.id));
    const tasks = parsed.tasks.filter(
      (t): t is Task => isValidTask(t) && projectIds.has(t.projectId),
    );

    return {
      state: { version: 1, projects, tasks },
      error: null,
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? `Could not restore saved data (${err.message}). Loaded default sample workspace.`
        : 'Could not restore saved data. Loaded default sample workspace.';
    return {
      state: createDefaultState(),
      error: message,
    };
  }
}

export function savePersistedState(state: PersistedState): string | null {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return null;
  } catch (err) {
    return err instanceof Error
      ? `Unable to save changes to local storage: ${err.message}`
      : 'Unable to save changes to local storage.';
  }
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
