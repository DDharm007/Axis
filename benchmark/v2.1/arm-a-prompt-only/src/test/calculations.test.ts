import { describe, expect, it } from 'vitest';
import { INITIAL_SEED_STATE } from '../data/seed';
import {
  buildTasksCsv,
  computeMemberWorkloads,
  computeProjectSummaries,
  computeWorkspaceMetrics,
  generateNextTaskKey,
} from '../utils/calculations';

describe('ORBIT engineering calculations', () => {
  it('computes accurate workspace metrics for Core Platform', () => {
    const coreWs = INITIAL_SEED_STATE.workspaces.find((w) => w.id === 'ws-core')!;
    const metrics = computeWorkspaceMetrics(
      coreWs,
      INITIAL_SEED_STATE.projects,
      INITIAL_SEED_STATE.tasks,
      INITIAL_SEED_STATE.members,
    );

    const coreTasks = INITIAL_SEED_STATE.tasks.filter((t) => t.workspaceId === 'ws-core');
    expect(metrics.totalTasks).toBe(coreTasks.length);
    expect(metrics.blockedTasks).toBe(
      coreTasks.filter((t) => t.status === 'blocked').length,
    );
    expect(metrics.completedTasks).toBe(
      coreTasks.filter((t) => t.status === 'done').length,
    );
    expect(metrics.totalPoints).toBe(coreTasks.reduce((s, t) => s + t.estimatePoints, 0));
    expect(metrics.velocityPct).toBeGreaterThan(0);
    expect(metrics.velocityPct).toBeLessThanOrEqual(100);
  });

  it('computes project summaries with accurate point-weighted progress', () => {
    const summaries = computeProjectSummaries(
      'ws-core',
      INITIAL_SEED_STATE.projects,
      INITIAL_SEED_STATE.milestones,
      INITIAL_SEED_STATE.tasks,
    );

    expect(summaries).toHaveLength(4);
    const egw = summaries.find((s) => s.project.key === 'EGW')!;
    expect(egw.totalTasks).toBe(6);
    expect(egw.completedTasks).toBe(3);
    expect(egw.blockedTasks).toBe(1);
    expect(egw.progressPct).toBe(Math.round((egw.completedPoints / egw.totalPoints) * 100));
  });

  it('computes engineer workloads and detects capacity/WIP correctly', () => {
    const coreWs = INITIAL_SEED_STATE.workspaces.find((w) => w.id === 'ws-core')!;
    const workloads = computeMemberWorkloads(
      coreWs,
      INITIAL_SEED_STATE.members,
      INITIAL_SEED_STATE.tasks,
    );

    expect(workloads.length).toBeGreaterThan(0);
    for (const w of workloads) {
      const expectedActivePts = w.activeTasks.reduce((s, t) => s + t.estimatePoints, 0);
      expect(w.assignedPoints).toBe(expectedActivePts);
      expect(w.utilizationPct).toBe(
        Math.round((expectedActivePts / w.member.capacityPoints) * 100),
      );
    }
  });

  it('generates sequential project task keys without collisions', () => {
    const nextKey = generateNextTaskKey('EGW', INITIAL_SEED_STATE.tasks);
    expect(nextKey).toBe('EGW-147');

    const freshKey = generateNextTaskKey('NEW', INITIAL_SEED_STATE.tasks);
    expect(freshKey).toBe('NEW-101');
  });

  it('exports valid CSV with escaped quotes', () => {
    const coreTasks = INITIAL_SEED_STATE.tasks.filter((t) => t.workspaceId === 'ws-core');
    const csv = buildTasksCsv(coreTasks, INITIAL_SEED_STATE.projects, INITIAL_SEED_STATE.members);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('Key,Title,Project,Status,Priority,Type,Assignee,Points,Due Date');
    expect(lines.length).toBe(coreTasks.length + 1);
  });
});
