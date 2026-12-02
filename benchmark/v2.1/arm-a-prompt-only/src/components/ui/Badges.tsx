import type { ProjectHealth, ProjectStatus, TaskPriority, TaskStatus, TaskType, TeamMember } from '../../types/orbit';
import { HEALTH_META, PRIORITY_META, STATUS_META, TYPE_META } from '../../utils/calculations';
import { AlertOctagon, Bug, CheckCircle2, Circle, CircleDot, Clock, Flame, Layers, PauseCircle, Sparkles, Wrench } from 'lucide-react';

export function StatusBadge({ status, compact = false }: { status: TaskStatus; compact?: boolean }) {
  const meta = STATUS_META[status];
  const Icon =
    status === 'done'
      ? CheckCircle2
      : status === 'blocked'
        ? AlertOctagon
        : status === 'in_progress'
          ? CircleDot
          : status === 'in_review'
            ? Clock
            : Circle;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ color: meta.color, backgroundColor: meta.bg }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap font-mono-tech"
      style={{ color: meta.color, backgroundColor: meta.bg }}
    >
      {priority === 'urgent' && <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{meta.short}</span>
      <span className="font-sans">{meta.label}</span>
    </span>
  );
}

export function TypeBadge({ type }: { type: TaskType }) {
  const meta = TYPE_META[type];
  const Icon =
    type === 'bug'
      ? Bug
      : type === 'incident'
        ? AlertOctagon
        : type === 'feature'
          ? Sparkles
          : Wrench;

  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap"
      style={{ color: meta.color }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function HealthBadge({ health }: { health: ProjectHealth }) {
  const meta = HEALTH_META[health];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ color: meta.color, backgroundColor: meta.bg }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const map: Record<ProjectStatus, { label: string; color: string; bg: string; icon: typeof Layers }> = {
    active: { label: 'Active', color: '#818CF8', bg: 'rgba(99, 102, 241, 0.14)', icon: Layers },
    planning: { label: 'Planning', color: '#22D3EE', bg: 'rgba(6, 182, 212, 0.14)', icon: Clock },
    paused: { label: 'Paused', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)', icon: PauseCircle },
    completed: { label: 'Completed', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)', icon: CheckCircle2 },
  };
  const m = map[status];
  const Icon = m.icon;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ color: m.color, backgroundColor: m.bg }}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {m.label}
    </span>
  );
}

export function MemberAvatar({
  member,
  size = 'sm',
  showPresence = false,
}: {
  member?: TeamMember;
  size?: 'xs' | 'sm' | 'md';
  showPresence?: boolean;
}) {
  const dims =
    size === 'xs'
      ? 'h-5 w-5 text-[10px]'
      : size === 'sm'
        ? 'h-7 w-7 text-xs'
        : 'h-9 w-9 text-sm';

  if (!member) {
    return (
      <span
        className={`inline-flex ${dims} items-center justify-center rounded-full border border-dashed text-[var(--text-muted)]`}
        style={{ borderColor: 'var(--border-strong)' }}
        title="Unassigned"
      >
        ?
      </span>
    );
  }

  const presenceColor =
    member.presence === 'online'
      ? '#10B981'
      : member.presence === 'focus'
        ? '#6366F1'
        : '#F59E0B';

  return (
    <span className="relative inline-flex shrink-0">
      <span
        className={`inline-flex ${dims} items-center justify-center rounded-full font-semibold text-white select-none`}
        style={{ backgroundColor: member.avatarColor }}
        aria-label={member.name}
      >
        {member.initials}
      </span>
      {showPresence && (
        <span
          className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-surface)]"
          style={{ backgroundColor: presenceColor }}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
