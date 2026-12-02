import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Edit3,
  FolderKanban,
  Plus,
  Trash2,
} from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import type { Project, TaskStatus } from '../../types/orbit';
import { computeProjectSummaries, formatShortDate } from '../../utils/calculations';
import {
  HealthBadge,
  MemberAvatar,
  PriorityBadge,
  ProjectStatusBadge,
  StatusBadge,
} from '../ui/Badges';
import { EmptyState } from '../ui/EmptyState';

interface ProjectsViewProps {
  selectedProjectId: string | null;
  onSelectProject: (projectId: string | null) => void;
  onOpenCreateProject: () => void;
  onOpenEditProject: (project: Project) => void;
  onOpenCreateTask: (status?: TaskStatus, projectId?: string) => void;
  onOpenTaskDetail: (taskId: string) => void;
}

export function ProjectsView({
  selectedProjectId,
  onSelectProject,
  onOpenCreateProject,
  onOpenEditProject,
  onOpenCreateTask,
  onOpenTaskDetail,
}: ProjectsViewProps) {
  const {
    state,
    activeWorkspace,
    workspaceTasks,
    createMilestone,
    updateMilestone,
    deleteMilestone,
    deleteProject,
  } = useOrbit();

  const [msTitle, setMsTitle] = useState('');
  const [msDueDate, setMsDueDate] = useState('2026-12-16');
  const [msDesc, setMsDesc] = useState('');
  const [msError, setMsError] = useState('');
  const [confirmDeleteProj, setConfirmDeleteProj] = useState(false);

  const projectSummaries = useMemo(
    () =>
      computeProjectSummaries(
        activeWorkspace.id,
        state.projects,
        state.milestones,
        state.tasks,
      ),
    [activeWorkspace.id, state.projects, state.milestones, state.tasks],
  );

  const selectedSummary = projectSummaries.find((ps) => ps.project.id === selectedProjectId) ?? null;

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSummary) return;
    if (msTitle.trim().length < 2) {
      setMsError('Enter a milestone title of at least 2 characters.');
      return;
    }
    createMilestone({
      projectId: selectedSummary.project.id,
      title: msTitle,
      description: msDesc,
      dueDate: msDueDate,
    });
    setMsTitle('');
    setMsDesc('');
    setMsError('');
  };

  if (selectedSummary) {
    const { project, milestones } = selectedSummary;
    const lead = state.members.find((m) => m.id === project.leadId);
    const linkedTasks = workspaceTasks.filter((t) => t.projectId === project.id);

    return (
      <div className="mx-auto max-w-[1440px] space-y-6">
        {/* Back Breadcrumb + Project Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteProj(false);
              onSelectProject(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Projects
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenEditProject(project)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Project
            </button>
            <button
              type="button"
              onClick={() => onOpenCreateTask('todo', project.id)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Task to {project.key}
            </button>
          </div>
        </div>

        {/* Project Hero Card */}
        <section
          aria-label="Project overview"
          className="rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="h-3.5 w-3.5 rounded-sm"
                  style={{ backgroundColor: project.color }}
                  aria-hidden="true"
                />
                <span className="font-mono-tech text-xs font-bold text-[var(--text-muted)]">
                  {project.key}
                </span>
                <ProjectStatusBadge status={project.status} />
                <HealthBadge health={project.health} />
              </div>
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                {project.name}
              </h1>
              <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
                {project.description || 'No project charter provided.'}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <MemberAvatar member={lead} size="xs" />
                  Lead: <strong className="text-[var(--text-primary)]">{lead?.name}</strong>
                </span>
                <span className="inline-flex items-center gap-1 font-mono-tech">
                  <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                  {formatShortDate(project.startDate)} → {formatShortDate(project.targetDate)}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2 lg:items-end">
              <div className="text-xs text-[var(--text-muted)]">Overall Completion</div>
              <div className="font-mono-tech text-3xl font-bold text-[var(--text-primary)]">
                {selectedSummary.progressPct}%
              </div>
              <div className="h-2 w-48 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${selectedSummary.progressPct}%`, backgroundColor: project.color }}
                />
              </div>
              <div className="font-mono-tech text-xs text-[var(--text-secondary)]">
                {selectedSummary.completedPoints}/{selectedSummary.totalPoints} points ·{' '}
                {selectedSummary.completedTasks}/{selectedSummary.totalTasks} tasks
              </div>
            </div>
          </div>
        </section>

        {/* Milestones + Project Tasks */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Milestones Manager */}
          <section
            aria-label="Project milestones"
            className="space-y-4 rounded-2xl border p-5 lg:col-span-2"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Milestones ({selectedSummary.completedMilestones}/{milestones.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Toggle completion or add delivery checkpoints.
              </p>
            </div>

            <ul className="space-y-2.5">
              {milestones.length === 0 ? (
                <li className="text-xs text-[var(--text-muted)]">No milestones defined yet.</li>
              ) : (
                milestones.map((ms) => {
                  const msTasks = linkedTasks.filter((t) => t.milestoneId === ms.id);
                  const msDone = msTasks.filter((t) => t.status === 'done').length;
                  const isCompleted = ms.status === 'completed';
                  return (
                    <li
                      key={ms.id}
                      className="rounded-xl border p-3"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateMilestone(ms.id, {
                              status: isCompleted ? 'open' : 'completed',
                            })
                          }
                          className="flex items-start gap-2 text-left"
                        >
                          {isCompleted ? (
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <div
                              className={`text-xs font-semibold ${
                                isCompleted
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {ms.title}
                            </div>
                            {ms.description && (
                              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                                {ms.description}
                              </p>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteMilestone(ms.id)}
                          aria-label={`Delete milestone ${ms.title}`}
                          className="rounded p-1 text-[var(--text-muted)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between pl-6 font-mono-tech text-[11px] text-[var(--text-muted)]">
                        <span>Due {formatShortDate(ms.dueDate)}</span>
                        <span>
                          {msDone}/{msTasks.length} tasks done
                        </span>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>

            {/* Create Milestone Form */}
            <form
              onSubmit={handleAddMilestone}
              className="space-y-2.5 border-t pt-4"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                Add Milestone
              </div>
              <input
                type="text"
                value={msTitle}
                onChange={(e) => {
                  setMsTitle(e.target.value);
                  if (msError) setMsError('');
                }}
                placeholder="e.g., M3 · Multi-Region GA"
                aria-label="Milestone title"
                className="w-full rounded-lg border px-3 py-1.5 text-xs text-[var(--text-primary)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: msError ? 'var(--rose)' : 'var(--border-subtle)',
                }}
              />
              {msError && <p className="text-xs text-rose-400">{msError}</p>}
              <div className="flex gap-2">
                <input
                  type="date"
                  value={msDueDate}
                  onChange={(e) => setMsDueDate(e.target.value)}
                  aria-label="Milestone due date"
                  className="rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)] font-mono-tech"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
                <input
                  type="text"
                  value={msDesc}
                  onChange={(e) => setMsDesc(e.target.value)}
                  placeholder="Optional scope..."
                  aria-label="Milestone description"
                  className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Create Milestone
              </button>
            </form>

            {/* Danger Zone */}
            <div className="border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
              {!confirmDeleteProj ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteProj(true)}
                  className="text-xs font-medium text-rose-400 hover:underline"
                >
                  Delete project...
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5">
                  <span className="text-xs text-rose-300">Delete {project.key} &amp; tasks?</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        deleteProject(project.id);
                        onSelectProject(null);
                      }}
                      className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProj(false)}
                      className="rounded border px-2 py-1 text-xs text-[var(--text-primary)]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Project Tasks List */}
          <section
            aria-label="Project tasks"
            className="rounded-2xl border p-5 lg:col-span-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Linked Engineering Tasks ({linkedTasks.length})
              </h2>
            </div>

            {linkedTasks.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No tasks in this project"
                description="Add an engineering task or incident to start tracking delivery progress."
                actionLabel={`Create ${project.key} Task`}
                onAction={() => onOpenCreateTask('todo', project.id)}
              />
            ) : (
              <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {linkedTasks.map((task) => {
                  const assignee = state.members.find((m) => m.id === task.assigneeId);
                  return (
                    <li
                      key={task.id}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenTaskDetail(task.id)}
                            className="font-mono-tech text-xs font-semibold text-[var(--accent)] hover:underline"
                          >
                            {task.key}
                          </button>
                          <PriorityBadge priority={task.priority} />
                          <StatusBadge status={task.status} compact />
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenTaskDetail(task.id)}
                          className="mt-1 block truncate text-left text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                        >
                          {task.title}
                        </button>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5 text-xs text-[var(--text-muted)]">
                        <span className="font-mono-tech">{task.estimatePoints} pts</span>
                        <MemberAvatar member={assignee} size="xs" />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Projects &amp; Milestones
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track engineering initiatives, delivery health, and milestone checkpoints in {activeWorkspace.name}.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateProject}
          className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Project
        </button>
      </div>

      {projectSummaries.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects in this workspace"
          description="Initialize your first engineering project to organize tasks and milestones."
          actionLabel="Create Project"
          onAction={onOpenCreateProject}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projectSummaries.map((ps) => {
            const lead = state.members.find((m) => m.id === ps.project.leadId);
            return (
              <article
                key={ps.project.id}
                className="flex flex-col justify-between rounded-2xl border p-5 transition-colors hover:border-[var(--border-strong)]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-sm"
                        style={{ backgroundColor: ps.project.color }}
                        aria-hidden="true"
                      />
                      <span className="font-mono-tech text-xs font-bold text-[var(--text-muted)]">
                        {ps.project.key}
                      </span>
                      <ProjectStatusBadge status={ps.project.status} />
                    </div>
                    <HealthBadge health={ps.project.health} />
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(ps.project.id)}
                    className="mt-3 block text-left font-display text-lg font-bold text-[var(--text-primary)] hover:text-[var(--accent)]"
                  >
                    {ps.project.name}
                  </button>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {ps.project.description}
                  </p>

                  {ps.project.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ps.project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md px-2 py-0.5 text-[11px] text-[var(--text-muted)]"
                          style={{ backgroundColor: 'var(--bg-elevated)' }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {ps.completedTasks}/{ps.totalTasks} tasks · {ps.completedMilestones}/
                      {ps.milestones.length} milestones
                    </span>
                    <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                      {ps.progressPct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${ps.progressPct}%`, backgroundColor: ps.project.color }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <MemberAvatar member={lead} size="xs" />
                      <span>{lead?.name ?? 'Lead'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectProject(ps.project.id)}
                      className="font-semibold text-[var(--accent)] hover:underline"
                    >
                      Open →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
