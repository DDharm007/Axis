import React from 'react';
import { CheckCircle2, Circle, Plus } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import { TaskRoadmap } from '../components/tasks/TaskRoadmap';
import { formatShortDate } from '../utils/calculations';
import { Button } from '../components/ui/Primitives';

export const RoadmapPage: React.FC = () => {
  const {
    state,
    activeWorkspace,
    workspaceProjects,
    workspaceTasks,
    toggleMilestone,
    setProjectModalOpen,
    openProject,
  } = useOrbit();

  const workspaceMilestones = state.milestones
    .filter((ms) => workspaceProjects.some((p) => p.id === ms.projectId))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold orbit-text-primary">Delivery Roadmap</h2>
          <p className="text-xs orbit-text-secondary">
            Cross-project Gantt timeline and milestone gates for {activeWorkspace.name}.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={() => setProjectModalOpen(true)}
        >
          New Project
        </Button>
      </div>

      {/* Upcoming Milestone Strip */}
      <section className="orbit-surface rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider orbit-text-secondary">
            Milestone Gates ({workspaceMilestones.filter((m) => m.completed).length}/{workspaceMilestones.length} completed)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {workspaceMilestones.map((ms) => {
            const proj = workspaceProjects.find((p) => p.id === ms.projectId);
            return (
              <div
                key={ms.id}
                className="orbit-elevated rounded-xl p-3 flex items-start justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => toggleMilestone(ms.id)}
                  className="flex items-start gap-2 text-left min-w-0 cursor-pointer"
                >
                  {ms.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-medium truncate ${
                        ms.completed ? 'line-through orbit-text-muted' : 'orbit-text-primary'
                      }`}
                    >
                      {ms.title}
                    </div>
                    <div className="text-[10.5px] font-mono orbit-text-muted mt-0.5">
                      {proj?.code} · {formatShortDate(ms.dueDate)}
                    </div>
                  </div>
                </button>
                {proj && (
                  <button
                    type="button"
                    onClick={() => openProject(proj.id)}
                    className="text-[10px] font-mono text-indigo-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Open
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <TaskRoadmap tasks={workspaceTasks} />
    </div>
  );
};
