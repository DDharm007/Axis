import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Scale, Users } from 'lucide-react';
import { useOrbit } from '../store/OrbitContext';
import { MemberAvailability } from '../types/orbit';
import { computeMemberWorkload } from '../utils/calculations';
import {
  Avatar,
  Button,
  Drawer,
  Modal,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
} from '../components/ui/Primitives';

const AVAILABILITY_META: Record<MemberAvailability, { label: string; tone: string }> = {
  available: { label: 'Available', tone: 'text-emerald-400' },
  deep_work: { label: 'Deep Work', tone: 'text-indigo-400' },
  overloaded: { label: 'Overloaded', tone: 'text-rose-400' },
  pto: { label: 'PTO', tone: 'text-slate-400' },
};

export const WorkloadPage: React.FC = () => {
  const {
    activeWorkspace,
    workspaceMembers,
    workspaceTasks,
    updateMember,
    updateTask,
    addMember,
    openTask,
    openNewTaskModal,
  } = useOrbit();

  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add Member Form
  const [mName, setMName] = useState('');
  const [mRole, setMRole] = useState('');
  const [mSquad, setMSquad] = useState('Core Systems');
  const [mEmail, setMEmail] = useState('');
  const [mCap, setMCap] = useState(15);
  const [mErr, setMErr] = useState('');

  const workloads = useMemo(
    () =>
      workspaceMembers
        .map((m) => computeMemberWorkload(m, workspaceTasks))
        .sort((a, b) => b.utilizationPct - a.utilizationPct),
    [workspaceMembers, workspaceTasks]
  );

  const totalCap = workloads.reduce((s, w) => s + w.member.weeklyCapacityPoints, 0);
  const totalAllocated = workloads.reduce((s, w) => s + w.allocatedPoints, 0);
  const avgUtil = totalCap > 0 ? Math.round((totalAllocated / totalCap) * 100) : 0;
  const overloadedCount = workloads.filter((w) => w.utilizationPct > 100).length;
  const unassignedCount = workspaceTasks.filter((t) => !t.assigneeId && t.status !== 'done').length;

  const selectedWorkload = workloads.find((w) => w.member.id === selectedMemberId) ?? null;

  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (mName.trim().length < 2 || !mRole.trim()) {
      setMErr('Name and engineering role are required.');
      return;
    }
    const palette = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
    addMember({
      name: mName.trim(),
      role: mRole.trim(),
      squad: mSquad.trim() || 'Platform',
      email: mEmail.trim() || `${mName.trim().toLowerCase().replace(/\s+/g, '.')}@orbit.dev`,
      avatarColor: palette[workspaceMembers.length % palette.length],
      availability: 'available',
      weeklyCapacityPoints: mCap,
      workspaceIds: [activeWorkspace.id],
      timezone: 'UTC+0',
    });
    setMName('');
    setMRole('');
    setMEmail('');
    setMErr('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold orbit-text-primary">Team Workload &amp; Capacity</h2>
          <p className="text-xs orbit-text-secondary">
            Live sprint allocation, availability, and queue rebalancing across {activeWorkspace.name}.
          </p>
        </div>
        <Button variant="primary" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setAddOpen(true)}>
          Add Engineer
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary">Squad Capacity</div>
          <div className="text-2xl font-bold font-mono orbit-text-primary mt-1">
            {totalAllocated}
            <span className="text-sm font-normal orbit-text-muted"> / {totalCap} pts</span>
          </div>
          <div className="text-[11px] orbit-text-muted mt-0.5">{workspaceMembers.length} active engineers</div>
        </div>

        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary">Average Utilization</div>
          <div className="text-2xl font-bold font-mono text-indigo-400 mt-1">{avgUtil}%</div>
          <div className="mt-2">
            <ProgressBar value={Math.min(100, avgUtil)} tone={avgUtil > 95 ? 'amber' : 'indigo'} />
          </div>
        </div>

        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary flex items-center justify-between">
            <span>Overloaded</span>
            {overloadedCount > 0 && <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />}
          </div>
          <div className={`text-2xl font-bold font-mono mt-1 ${overloadedCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {overloadedCount}
          </div>
          <div className="text-[11px] orbit-text-muted mt-0.5">Engineers above 100% cap</div>
        </div>

        <div className="orbit-surface rounded-2xl p-4">
          <div className="text-xs orbit-text-secondary">Unassigned Queue</div>
          <div className="text-2xl font-bold font-mono orbit-text-primary mt-1">{unassignedCount}</div>
          <div className="text-[11px] orbit-text-muted mt-0.5">Open tasks awaiting owner</div>
        </div>
      </div>

      {/* Member Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workloads.map((w) => {
          const barTone =
            w.utilizationPct > 100
              ? 'rose'
              : w.utilizationPct >= 82
                ? 'amber'
                : w.utilizationPct < 40
                  ? 'cyan'
                  : 'emerald';

          return (
            <div key={w.member.id} className="orbit-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar member={w.member} size="lg" showAvailability />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold orbit-text-primary truncate">{w.member.name}</h3>
                    <div className="text-xs orbit-text-secondary truncate">{w.member.role}</div>
                    <div className="text-[11px] font-mono orbit-text-muted mt-0.5">
                      {w.member.squad} · {w.member.timezone}
                    </div>
                  </div>
                </div>

                <select
                  aria-label={`Availability for ${w.member.name}`}
                  value={w.member.availability}
                  onChange={(e) =>
                    updateMember(w.member.id, { availability: e.target.value as MemberAvailability })
                  }
                  className={`h-7 rounded-lg orbit-elevated border orbit-border px-2 text-[11px] font-medium cursor-pointer ${
                    AVAILABILITY_META[w.member.availability].tone
                  }`}
                >
                  {Object.entries(AVAILABILITY_META).map(([k, meta]) => (
                    <option key={k} value={k}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Capacity Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="orbit-text-secondary">
                    Allocated Load:{' '}
                    <strong className="font-mono orbit-text-primary">
                      {w.allocatedPoints} / {w.member.weeklyCapacityPoints} pts
                    </strong>
                  </span>
                  <span
                    className={`font-mono font-semibold ${
                      w.utilizationPct > 100 ? 'text-rose-400' : 'orbit-text-primary'
                    }`}
                  >
                    {w.utilizationPct}%
                  </span>
                </div>
                <ProgressBar value={Math.min(100, w.utilizationPct)} tone={barTone} heightClass="h-2" />
              </div>

              {/* Mini Queue Breakdown */}
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Active', val: w.activeTasks.length, cls: 'orbit-text-primary' },
                  { label: 'Review', val: w.inReviewTasks.length, cls: 'text-cyan-400' },
                  { label: 'Blocked', val: w.blockedTasks.length, cls: w.blockedTasks.length ? 'text-rose-400' : 'orbit-text-muted' },
                  { label: 'Shipped', val: w.completedTasks.length, cls: 'text-emerald-400' },
                ].map((stat) => (
                  <div key={stat.label} className="orbit-elevated rounded-xl py-2 px-1">
                    <div className={`text-sm font-bold font-mono ${stat.cls}`}>{stat.val}</div>
                    <div className="text-[10px] orbit-text-muted">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-1 border-t orbit-border">
                <Button
                  size="xs"
                  variant="ghost"
                  leftIcon={<Scale className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedMemberId(w.member.id)}
                >
                  Inspect &amp; Rebalance ({w.activeTasks.length})
                </Button>
                <Button
                  size="xs"
                  variant="secondary"
                  leftIcon={<Plus className="h-3 w-3" />}
                  onClick={() => openNewTaskModal({ defaultAssigneeId: w.member.id })}
                >
                  Assign Task
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Member Queue Rebalance Drawer */}
      <Drawer
        open={Boolean(selectedWorkload)}
        onClose={() => setSelectedMemberId(null)}
        title={selectedWorkload ? `${selectedWorkload.member.name} Queue` : ''}
      >
        {selectedWorkload && (
          <div className="flex flex-col h-full">
            <div className="px-5 py-4 border-b orbit-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar member={selectedWorkload.member} size="md" showAvailability />
                <div>
                  <h3 className="text-sm font-bold orbit-text-primary">{selectedWorkload.member.name}</h3>
                  <p className="text-xs orbit-text-secondary">
                    {selectedWorkload.allocatedPoints} / {selectedWorkload.member.weeklyCapacityPoints} pts allocated ({selectedWorkload.utilizationPct}%)
                  </p>
                </div>
              </div>
              <Button size="xs" variant="ghost" onClick={() => setSelectedMemberId(null)}>
                Close
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {selectedWorkload.activeTasks.length === 0 ? (
                <div className="orbit-elevated rounded-xl p-6 text-center text-xs orbit-text-muted">
                  No active sprint tasks assigned.
                </div>
              ) : (
                selectedWorkload.activeTasks.map((t) => (
                  <div key={t.id} className="orbit-elevated rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMemberId(null);
                          openTask(t.id);
                        }}
                        className="font-mono text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                      >
                        {t.id}
                      </button>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] orbit-text-muted">{t.storyPoints} pts</span>
                        <PriorityBadge priority={t.priority} showLabel={false} />
                        <StatusBadge status={t.status} compact />
                      </div>
                    </div>
                    <div className="text-xs font-medium orbit-text-primary">{t.title}</div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] orbit-text-muted">Reassign owner:</span>
                      <select
                        value={t.assigneeId ?? ''}
                        onChange={(e) =>
                          updateTask(t.id, { assigneeId: e.target.value || null })
                        }
                        className="h-7 rounded-lg orbit-surface border orbit-border px-2 text-xs orbit-text-primary"
                      >
                        <option value="">Unassigned</option>
                        {workspaceMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Add Engineer Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Team Member"
        subtitle={`Onboard an engineer to ${activeWorkspace.name}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateMember} className="space-y-3.5">
          {mErr && (
            <div className="rounded-lg bg-rose-500/12 border border-rose-500/30 px-3 py-2 text-xs text-rose-400">
              {mErr}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Full Name *</label>
            <input
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              placeholder="e.g., Jordan Vance"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm orbit-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Engineering Role *</label>
            <input
              value={mRole}
              onChange={(e) => setMRole(e.target.value)}
              placeholder="e.g., Senior Distributed Systems Engineer"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-sm orbit-text-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium orbit-text-secondary mb-1">Squad</label>
              <input
                value={mSquad}
                onChange={(e) => setMSquad(e.target.value)}
                className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium orbit-text-secondary mb-1">Weekly Capacity (pts)</label>
              <input
                type="number"
                min={4}
                max={30}
                value={mCap}
                onChange={(e) => setMCap(Math.max(4, Number(e.target.value)))}
                className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-xs font-mono orbit-text-primary"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium orbit-text-secondary mb-1">Email</label>
            <input
              type="email"
              value={mEmail}
              onChange={(e) => setMEmail(e.target.value)}
              placeholder="jordan@orbit.dev"
              className="w-full h-9 rounded-lg orbit-elevated border orbit-border px-3 text-xs orbit-text-primary"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t orbit-border">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" leftIcon={<Users className="h-3.5 w-3.5" />}>
              Add Engineer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
