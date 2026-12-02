import React, { useState } from 'react';
import { Calendar, CheckSquare, MessageSquare, Plus } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { Task, TaskStatus } from '../../types/orbit';
import {
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
  formatShortDate,
  isTaskOverdue,
} from '../../utils/calculations';
import { Avatar, LabelPill, PriorityBadge } from '../ui/Primitives';

export const KanbanBoard: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const {
    state,
    workspaceLabels,
    updateTask,
    openTask,
    openNewTaskModal,
  } = useOrbit();

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const labelColorMap = new Map(workspaceLabels.map((l) => [l.name, l.color]));
  const projectMap = new Map(state.projects.map((p) => [p.id, p]));
  const memberMap = new Map(state.members.map((m) => [m.id, m]));
  const compactDensity = state.settings.density === 'compact';

  return (
    <div className="flex gap-3.5 overflow-x-auto pb-4 items-start">
      {TASK_STATUS_ORDER.map((status) => {
        const meta = TASK_STATUS_META[status];
        const colTasks = tasks.filter((t) => t.status === status);
        const colPoints = colTasks.reduce((s, t) => s + t.storyPoints, 0);
        const isDropTarget = dragOverCol === status;

        return (
          <section
            key={status}
            aria-label={`${meta.label} column`}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverCol !== status) setDragOverCol(status);
            }}
            onDragLeave={() => {
              if (dragOverCol === status) setDragOverCol(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
              setDragOverCol(null);
              setDraggedTaskId(null);
              if (id) updateTask(id, { status });
            }}
            className={`w-[285px] sm:w-[298px] shrink-0 rounded-2xl border transition-colors flex flex-col max-h-[calc(100vh-250px)] ${
              isDropTarget
                ? 'border-indigo-500 bg-indigo-500/[0.07]'
                : 'orbit-surface orbit-border'
            }`}
          >
            {/* Column Header */}
            <div className="px-3.5 py-2.5 border-b orbit-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                <h3 className="text-xs font-semibold orbit-text-primary truncate">{meta.label}</h3>
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded orbit-elevated orbit-text-secondary">
                  {colTasks.length}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10.5px] font-mono orbit-text-muted">{colPoints}p</span>
                <button
                  type="button"
                  onClick={() => openNewTaskModal({ defaultStatus: status })}
                  aria-label={`Add task to ${meta.label}`}
                  title={`New task in ${meta.label}`}
                  className="h-6 w-6 rounded-md inline-flex items-center justify-center orbit-text-muted hover:orbit-text-primary orbit-hover cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Cards List */}
            <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
              {colTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed orbit-border py-8 px-3 text-center text-[11px] orbit-text-muted">
                  Drop task here or click +
                </div>
              ) : (
                colTasks.map((task) => {
                  const assignee = task.assigneeId ? memberMap.get(task.assigneeId) : null;
                  const project = projectMap.get(task.projectId);
                  const overdue = isTaskOverdue(task);
                  const doneSub = task.subtasks.filter((s) => s.completed).length;

                  return (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedTaskId(task.id);
                        e.dataTransfer.setData('text/plain', task.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverCol(null);
                      }}
                      className={`orbit-elevated rounded-xl border orbit-border hover:orbit-border-strong transition-all cursor-pointer group ${
                        compactDensity ? 'p-2.5 space-y-1.5' : 'p-3 space-y-2.5'
                      } ${draggedTaskId === task.id ? 'opacity-50' : ''}`}
                      onClick={() => openTask(task.id)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[11px] font-medium orbit-text-muted">
                            {task.id}
                          </span>
                          {project && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded orbit-surface border orbit-border orbit-text-secondary truncate">
                              {project.code}
                            </span>
                          )}
                        </div>
                        <PriorityBadge priority={task.priority} showLabel={false} />
                      </div>

                      <h4 className="text-xs font-medium orbit-text-primary leading-snug line-clamp-2 group-hover:text-indigo-400 transition-colors">
                        {task.title}
                      </h4>

                      {task.labels.length > 0 && !compactDensity && (
                        <div className="flex flex-wrap gap-1">
                          {task.labels.slice(0, 2).map((l) => (
                            <LabelPill key={l} name={l} color={labelColorMap.get(l) ?? 'slate'} />
                          ))}
                        </div>
                      )}

                      {state.settings.showSubtasksOnBoard && task.subtasks.length > 0 && (
                        <div className="flex items-center gap-1.5 text-[10.5px] font-mono orbit-text-muted">
                          <CheckSquare className="h-3 w-3 text-emerald-400" />
                          <span>
                            {doneSub}/{task.subtasks.length}
                          </span>
                          <div className="flex-1 h-1 rounded-full bg-slate-500/20 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${(doneSub / task.subtasks.length) * 100}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-2 text-[10.5px] font-mono">
                          <span className="px-1.5 py-0.5 rounded orbit-surface border orbit-border orbit-text-secondary">
                            {task.storyPoints}p
                          </span>
                          {task.dueDate && (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                overdue ? 'text-rose-400 font-semibold' : 'orbit-text-muted'
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              {formatShortDate(task.dueDate)}
                            </span>
                          )}
                          {task.comments.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 orbit-text-muted">
                              <MessageSquare className="h-3 w-3" />
                              {task.comments.length}
                            </span>
                          )}
                        </div>

                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            aria-label={`Change status for ${task.id}`}
                            value={task.status}
                            onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 h-6 rounded orbit-surface border orbit-border text-[10px] orbit-text-secondary px-1 cursor-pointer transition-opacity max-w-[74px]"
                          >
                            {TASK_STATUS_ORDER.map((st) => (
                              <option key={st} value={st}>
                                {TASK_STATUS_META[st].short}
                              </option>
                            ))}
                          </select>
                          <Avatar member={assignee} size="xs" />
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};
