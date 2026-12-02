import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Plus, Trash2, X } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { ProjectHealth, ProjectStatus } from '../../types/orbit';
import {
  PROJECT_HEALTH_META,
  PROJECT_STATUS_META,
  computeProjectMetrics,
  formatShortDate,
} from '../../utils/calculations';
import {
  Avatar,
  Button,
  ConfirmDialog,
  Drawer,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
} from '../ui/Primitives';

export const ProjectDetailDrawer: React.FC = () => {
  const {
    state,
    selectedProjectId,
    openProject,
    workspaceMembers,
    updateProject,
    deleteProject,
    createMilestone,
    toggleMilestone,
    deleteMilestone,
    openTask,
    openNewTaskModal,
  } = useOrbit();

  const project = state.projects.find((p) => p.id === selectedProjectId) ?? null;

  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [msTitle, setMsTitle] = useState('');
  const [msDue, setMsDue] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (project) {
      setEditName(project.name);
      setEditDesc(project.description);
      setMsTitle('');
      setMsDue(project.targetDate);
    }
  }, [project?.id]);

  if (!project) return null;

  const projectTasks = state.tasks.filter((t) => t.projectId === project.id);
  const projectMilestones = state.milestones
    .filter((m) => m.projectId === project.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const metrics = computeProjectMetrics(project, state.tasks, state.milestones);
  const healthMeta = PROJECT_HEALTH_META[project.health];

  return (
    <>
      <Drawer open={Boolean(project)} onClose={() => openProject(null)} title={project.name}>
        <div className="px-5 py-3.5 border-b orbit-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded orbit-elevated text-cyan-400">
              {project.code}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${healthMeta.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${healthMeta.dotClass}`} />
              {healthMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setConfirmDelete(true)}
              className="text-rose-400 hover:text-rose-300"
              aria-label="Delete project"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
            <button
              type="button"
              onClick={() => openProject(null)}
              aria-label="Close project drawer"
              className="h-7 w-7 rounded-lg inline-flex items-center justify-center orbit-text-secondary orbit-hover cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Title & Description */}
          <div className="space-y-2.5">
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={() => {
                const clean = editName.trim();
                if (clean && clean !== project.name) updateProject(project.id, { name: clean });
                else setEditName(project.name);
              }}
              className="w-full bg-transparent text-lg font-semibold orbit-text-primary focus:outline-none border-b border-transparent focus:border-indigo-500 pb-1"
            />
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              onBlur={() => {
                if (editDesc !== project.description) updateProject(project.id, { description: editDesc });
              }}
              className="w-full rounded-xl orbit-elevated border orbit-border px-3.5 py-2.5 text-sm orbit-text-secondary focus:orbit-text-primary focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Progress Summary */}
          <div className="orbit-elevated rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium orbit-text-primary">Delivery Progress</span>
              <span className="font-mono font-semibold text-indigo-400">
                {metrics.progressPct}% ({metrics.donePoints}/{metrics.totalPoints} pts)
              </span>
            </div>
            <ProgressBar
              value={metrics.progressPct}
              tone={
                project.health === 'off_track'
                  ? 'rose'
                  : project.health === 'at_risk'
                    ? 'amber'
                    : 'emerald'
              }
              heightClass="h-2"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono orbit-text-muted pt-1">
              <span>{metrics.doneTasks}/{metrics.totalTasks} tasks complete</span>
              <span>{metrics.completedMilestones}/{metrics.totalMilestones} milestones</span>
              <span>{metrics.blockedTasks} blocked</span>
            </div>
          </div>

          {/* Project Metadata Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Status
              </label>
              <select
                value={project.status}
                onChange={(e) => updateProject(project.id, { status: e.target.value as ProjectStatus })}
                className="w-full h-8 rounded-lg orbit-elevated border orbit-border px-2 text-xs orbit-text-primary"
              >
                {Object.entries(PROJECT_STATUS_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Health
              </label>
              <select
                value={project.health}
                onChange={(e) => updateProject(project.id, { health: e.target.value as ProjectHealth })}
                className="w-full h-8 rounded-lg orbit-elevated border orbit-border px-2 text-xs orbit-text-primary"
              >
                {Object.entries(PROJECT_HEALTH_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Lead
              </label>
              <select
                value={project.leadId}
                onChange={(e) => updateProject(project.id, { leadId: e.target.value })}
                className="w-full h-8 rounded-lg orbit-elevated border orbit-border px-2 text-xs orbit-text-primary"
              >
                {workspaceMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-mono uppercase tracking-wider orbit-text-muted mb-1">
                Target Date
              </label>
              <input
                type="date"
                value={project.targetDate}
                onChange={(e) => updateProject(project.id, { targetDate: e.target.value })}
                className="w-full h-8 rounded-lg orbit-elevated border orbit-border px-2 text-xs font-mono orbit-text-primary"
              />
            </div>
          </div>

          {/* Milestones Section */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider orbit-text-secondary">
              Milestones ({projectMilestones.length})
            </h3>
            <div className="space-y-1.5">
              {projectMilestones.length === 0 ? (
                <p className="text-xs orbit-text-muted">No milestones defined yet.</p>
              ) : (
                projectMilestones.map((ms) => {
                  const owner = state.members.find((m) => m.id === ms.ownerId);
                  return (
                    <div
                      key={ms.id}
                      className="orbit-elevated rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 group"
                    >
                      <button
                        type="button"
                        onClick={() => toggleMilestone(ms.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {ms.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 orbit-text-muted shrink-0" />
                        )}
                        <span
                          className={`text-xs font-medium truncate ${
                            ms.completed ? 'line-through orbit-text-muted' : 'orbit-text-primary'
                          }`}
                        >
                          {ms.title}
                        </span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-mono orbit-text-muted">
                          <Calendar className="h-3 w-3" />
                          {formatShortDate(ms.dueDate)}
                        </span>
                        <Avatar member={owner} size="xs" />
                        <button
                          type="button"
                          onClick={() => deleteMilestone(ms.id)}
                          aria-label="Delete milestone"
                          className="opacity-0 group-hover:opacity-100 orbit-text-muted hover:text-rose-400 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!msTitle.trim()) return;
                createMilestone({
                  projectId: project.id,
                  title: msTitle.trim(),
                  dueDate: msDue || project.targetDate,
                  completed: false,
                  ownerId: project.leadId,
                });
                setMsTitle('');
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                placeholder="New milestone title (e.g., M3 · Production GA)..."
                className="flex-1 h-8 rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-primary focus:outline-none focus:border-indigo-500"
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={msDue}
                  onChange={(e) => setMsDue(e.target.value)}
                  className="h-8 rounded-lg orbit-elevated border orbit-border px-2 text-xs font-mono orbit-text-primary"
                />
                <Button type="submit" size="xs" variant="secondary" leftIcon={<Plus className="h-3 w-3" />}>
                  Add
                </Button>
              </div>
            </form>
          </div>

          {/* Linked Tasks */}
          <div className="space-y-2.5 pt-2 border-t orbit-border">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider orbit-text-secondary">
                Linked Tasks ({projectTasks.length})
              </h3>
              <Button
                size="xs"
                variant="primary"
                leftIcon={<Plus className="h-3 w-3" />}
                onClick={() => openNewTaskModal({ defaultProjectId: project.id })}
              >
                Add Task
              </Button>
            </div>
            <div className="space-y-1.5">
              {projectTasks.length === 0 ? (
                <p className="text-xs orbit-text-muted">No tasks linked to this project yet.</p>
              ) : (
                projectTasks.map((t) => {
                  const assignee = state.members.find((m) => m.id === t.assigneeId);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        openProject(null);
                        openTask(t.id);
                      }}
                      className="w-full orbit-elevated rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left orbit-hover cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] orbit-text-muted shrink-0">{t.id}</span>
                        <span className="text-xs font-medium orbit-text-primary truncate">{t.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <PriorityBadge priority={t.priority} showLabel={false} />
                        <StatusBadge status={t.status} compact />
                        <Avatar member={assignee} size="xs" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => deleteProject(project.id)}
        title={`Delete ${project.name}?`}
        description={`This removes the project, its ${projectMilestones.length} milestones, and ${projectTasks.length} linked tasks.`}
        confirmLabel="Delete Project"
      />
    </>
  );
};
