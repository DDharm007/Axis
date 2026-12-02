import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, ChevronDown, ChevronRight, Circle } from 'lucide-react';
import { useOrbit } from '../../store/OrbitContext';
import { Task } from '../../types/orbit';
import {
  PROJECT_HEALTH_META,
  TASK_STATUS_META,
  computeProjectMetrics,
  formatShortDate,
} from '../../utils/calculations';
import { Avatar, PriorityBadge } from '../ui/Primitives';

export const TaskRoadmap: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const { state, workspaceProjects, openTask, openProject } = useOrbit();
  const [windowDays, setWindowDays] = useState<28 | 56 | 84>(56);
  const [collapsedProjects, setCollapsedProjects] = useState<Record<string, boolean>>({});

  const memberMap = new Map(state.members.map((m) => [m.id, m]));

  // Timeline window anchored around -21 days from today
  const { startMs, endMs, weeks, todayPct } = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 21);
    const end = new Date(start);
    end.setDate(start.getDate() + windowDays);

    const sMs = start.getTime();
    const eMs = end.getTime();
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    const tPct = Math.max(0, Math.min(100, ((now.getTime() - sMs) / (eMs - sMs)) * 100));

    const wkList: Array<{ label: string; pct: number }> = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      wkList.push({
        label: cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        pct: ((cursor.getTime() - sMs) / (eMs - sMs)) * 100,
      });
      cursor.setDate(cursor.getDate() + 7);
    }
    return { startMs: sMs, endMs: eMs, weeks: wkList, todayPct: tPct };
  }, [windowDays]);

  const spanToPct = (startDate: string, endDate: string) => {
    const s = new Date(`${startDate}T00:00:00`).getTime();
    const e = new Date(`${endDate}T23:59:59`).getTime();
    const total = endMs - startMs;
    const left = Math.max(0, Math.min(98, ((s - startMs) / total) * 100));
    const right = Math.max(left + 2, Math.min(100, ((e - startMs) / total) * 100));
    return { left, width: Math.max(3, right - left) };
  };

  const toggleProject = (pid: string) => {
    setCollapsedProjects((prev) => ({ ...prev, [pid]: !prev[pid] }));
  };

  return (
    <div className="orbit-surface rounded-2xl overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b orbit-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs orbit-text-secondary">
          <Calendar className="h-4 w-4 text-indigo-400" />
          <span>Timeline Window</span>
        </div>
        <div className="flex items-center gap-1 orbit-elevated rounded-lg p-0.5 border orbit-border">
          {([
            { label: '4 Weeks', val: 28 },
            { label: '8 Weeks', val: 56 },
            { label: '12 Weeks', val: 84 },
          ] as const).map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => setWindowDays(opt.val)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                windowDays === opt.val
                  ? 'bg-indigo-600 text-white'
                  : 'orbit-text-secondary hover:orbit-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[880px]">
          {/* Week Header */}
          <div className="grid grid-cols-[290px_1fr] border-b orbit-border text-[10.5px] font-mono orbit-text-muted">
            <div className="px-4 py-2 border-r orbit-border">Project / Deliverable</div>
            <div className="relative h-8">
              {weeks.map((w) => (
                <div
                  key={w.label}
                  style={{ left: `${w.pct}%` }}
                  className="absolute top-0 bottom-0 border-l orbit-border px-1.5 flex items-center whitespace-nowrap"
                >
                  {w.label}
                </div>
              ))}
              <div
                style={{ left: `${todayPct}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-cyan-400 z-10"
              >
                <span className="absolute -top-0.5 left-1 text-[9px] font-bold text-cyan-400">TODAY</span>
              </div>
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y orbit-border">
            {workspaceProjects.map((proj) => {
              const pTasks = tasks.filter((t) => t.projectId === proj.id);
              const pMilestones = state.milestones.filter((m) => m.projectId === proj.id);
              const metrics = computeProjectMetrics(proj, state.tasks, state.milestones);
              const healthMeta = PROJECT_HEALTH_META[proj.health];
              const isCollapsed = Boolean(collapsedProjects[proj.id]);
              const projBar = spanToPct(proj.startDate, proj.targetDate);

              return (
                <div key={proj.id}>
                  {/* Project Row */}
                  <div className="grid grid-cols-[290px_1fr] orbit-elevated/50 hover:bg-indigo-500/[0.04]">
                    <div className="px-3 py-2.5 border-r orbit-border flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleProject(proj.id)}
                          aria-label={`Toggle ${proj.name}`}
                          className="h-5 w-5 rounded inline-flex items-center justify-center orbit-text-muted hover:orbit-text-primary cursor-pointer"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <span className={`h-2 w-2 rounded-full shrink-0 ${healthMeta.dotClass}`} />
                        <button
                          type="button"
                          onClick={() => openProject(proj.id)}
                          className="text-xs font-semibold orbit-text-primary hover:text-indigo-400 truncate text-left cursor-pointer"
                        >
                          {proj.name}
                        </button>
                      </div>
                      <span className="text-[10px] font-mono orbit-text-muted shrink-0">
                        {metrics.progressPct}%
                      </span>
                    </div>

                    <div className="relative py-2.5 px-1">
                      <div
                        style={{ left: `${todayPct}%` }}
                        className="absolute top-0 bottom-0 w-px bg-cyan-400/35 pointer-events-none"
                      />
                      <button
                        type="button"
                        onClick={() => openProject(proj.id)}
                        style={{ left: `${projBar.left}%`, width: `${projBar.width}%` }}
                        className="relative h-6 rounded-lg bg-indigo-500/20 border border-indigo-500/40 overflow-hidden flex items-center px-2 cursor-pointer hover:brightness-110"
                        title={`${proj.name} (${formatShortDate(proj.startDate)} → ${formatShortDate(proj.targetDate)})`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-indigo-500/35"
                          style={{ width: `${metrics.progressPct}%` }}
                        />
                        <span className="relative z-10 text-[10px] font-mono font-semibold text-indigo-200 truncate">
                          {proj.code} · {metrics.progressPct}%
                        </span>
                      </button>

                      {/* Milestone diamonds */}
                      {pMilestones.map((ms) => {
                        const pos = spanToPct(ms.dueDate, ms.dueDate).left;
                        return (
                          <span
                            key={ms.id}
                            style={{ left: `${pos}%` }}
                            title={`${ms.title} (${formatShortDate(ms.dueDate)})`}
                            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rotate-45 border z-20 ${
                              ms.completed
                                ? 'bg-emerald-400 border-emerald-200'
                                : 'bg-amber-400 border-amber-200'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Child Milestones & Tasks */}
                  {!isCollapsed && (
                    <div className="divide-y orbit-border">
                      {pMilestones.map((ms) => {
                        const msPos = spanToPct(ms.dueDate, ms.dueDate);
                        return (
                          <div key={ms.id} className="grid grid-cols-[290px_1fr] text-xs orbit-hover">
                            <div className="pl-9 pr-3 py-1.5 border-r orbit-border flex items-center gap-2 min-w-0">
                              {ms.completed ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <Circle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                              )}
                              <span className="text-[11px] orbit-text-secondary truncate">{ms.title}</span>
                            </div>
                            <div className="relative py-1.5">
                              <div
                                style={{ left: `${todayPct}%` }}
                                className="absolute top-0 bottom-0 w-px bg-cyan-400/20 pointer-events-none"
                              />
                              <span
                                style={{ left: `${msPos.left}%` }}
                                className="absolute top-1/2 -translate-y-1/2 text-[10px] font-mono orbit-text-muted whitespace-nowrap pl-2"
                              >
                                ◆ {formatShortDate(ms.dueDate)}
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      {pTasks.map((t) => {
                        const tBar = spanToPct(t.startDate || proj.startDate, t.dueDate || proj.targetDate);
                        const assignee = t.assigneeId ? memberMap.get(t.assigneeId) : null;
                        const statusColor = TASK_STATUS_META[t.status].color;

                        return (
                          <div key={t.id} className="grid grid-cols-[290px_1fr] text-xs orbit-hover">
                            <button
                              type="button"
                              onClick={() => openTask(t.id)}
                              className="pl-9 pr-3 py-1.5 border-r orbit-border flex items-center justify-between gap-2 text-left min-w-0 cursor-pointer"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono text-[10.5px] orbit-text-muted shrink-0">
                                  {t.id}
                                </span>
                                <span className="text-[11.5px] orbit-text-primary truncate">{t.title}</span>
                              </div>
                              <PriorityBadge priority={t.priority} showLabel={false} />
                            </button>

                            <div className="relative py-1.5 px-1 flex items-center">
                              <div
                                style={{ left: `${todayPct}%` }}
                                className="absolute top-0 bottom-0 w-px bg-cyan-400/20 pointer-events-none"
                              />
                              <button
                                type="button"
                                onClick={() => openTask(t.id)}
                                style={{
                                  left: `${tBar.left}%`,
                                  width: `${tBar.width}%`,
                                  backgroundColor: `${statusColor}28`,
                                  borderColor: `${statusColor}70`,
                                }}
                                className="relative h-5 rounded-md border flex items-center justify-between gap-1.5 px-1.5 cursor-pointer hover:brightness-115 overflow-hidden"
                                title={`${t.id}: ${t.title} (${formatShortDate(t.startDate)} → ${formatShortDate(t.dueDate)})`}
                              >
                                <span className="text-[10px] font-mono orbit-text-primary truncate">
                                  {t.id}
                                </span>
                                <Avatar member={assignee} size="xs" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {workspaceProjects.length === 0 && (
        <div className="p-8 text-center text-xs orbit-text-muted">
          Create a project to visualize delivery milestones and task timelines.
        </div>
      )}
    </div>
  );
};
