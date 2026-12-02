import React, { useEffect } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Flame,
  Info,
  X,
} from 'lucide-react';
import { AccentTone, MemberAvailability, TaskPriority, TaskStatus, TaskType, TeamMember } from '../../types/orbit';
import { TASK_PRIORITY_META, TASK_STATUS_META, TASK_TYPE_META } from '../../utils/calculations';
import { ToastItem } from '../../store/OrbitContext';

export const OrbitLogo: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="orbitGrad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#22D3EE" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="8" fill="url(#orbitGrad)" fillOpacity="0.16" />
    <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7.25" stroke="url(#orbitGrad)" strokeOpacity="0.45" strokeWidth="1.5" />
    <ellipse
      cx="16"
      cy="16"
      rx="10.5"
      ry="4.8"
      transform="rotate(-28 16 16)"
      stroke="url(#orbitGrad)"
      strokeWidth="1.75"
    />
    <circle cx="16" cy="16" r="3.4" fill="url(#orbitGrad)" />
    <circle cx="23.8" cy="11.2" r="1.8" fill="#22D3EE" />
  </svg>
);

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'xs' | 'sm' | 'md';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const BTN_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/40 shadow-sm shadow-indigo-950/30',
  secondary:
    'orbit-elevated orbit-text-primary hover:brightness-110 border orbit-border-strong',
  ghost:
    'bg-transparent orbit-text-secondary hover:orbit-text-primary orbit-hover border border-transparent',
  danger:
    'bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-500/40',
};

const BTN_SIZES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  sm: 'h-8 px-3 text-xs font-medium gap-1.5 rounded-lg',
  md: 'h-9 px-3.5 text-sm font-medium gap-2 rounded-lg',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'sm',
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`}
    {...rest}
  >
    {leftIcon}
    {children}
    {rightIcon}
  </button>
);

export const StatusBadge: React.FC<{ status: TaskStatus; compact?: boolean }> = ({ status, compact }) => {
  const meta = TASK_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.bgClass} ${meta.textClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {compact ? meta.short : meta.label}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: TaskPriority; showLabel?: boolean }> = ({
  priority,
  showLabel = true,
}) => {
  const meta = TASK_PRIORITY_META[priority];
  const Icon =
    priority === 'urgent'
      ? Flame
      : priority === 'high'
        ? ArrowUp
        : priority === 'medium'
          ? ArrowRight
          : ArrowDown;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.badgeClass}`}
      title={`Priority: ${meta.label}`}
    >
      <Icon className="h-3 w-3" />
      {showLabel && meta.label}
    </span>
  );
};

export const TypeBadge: React.FC<{ type: TaskType }> = ({ type }) => {
  const meta = TASK_TYPE_META[type];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
};

const LABEL_TONES: Record<AccentTone, string> = {
  indigo: 'bg-indigo-500/12 text-indigo-400 border-indigo-500/25',
  cyan: 'bg-cyan-500/12 text-cyan-400 border-cyan-500/25',
  emerald: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
  amber: 'bg-amber-500/12 text-amber-400 border-amber-500/25',
  rose: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
  violet: 'bg-violet-500/12 text-violet-400 border-violet-500/25',
  slate: 'bg-slate-500/12 text-slate-400 border-slate-500/25',
};

export const LabelPill: React.FC<{ name: string; color?: AccentTone }> = ({
  name,
  color = 'slate',
}) => (
  <span
    className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10.5px] font-mono ${LABEL_TONES[color]}`}
  >
    #{name}
  </span>
);

const AVAILABILITY_DOT: Record<MemberAvailability, string> = {
  available: 'bg-emerald-400',
  deep_work: 'bg-indigo-400',
  overloaded: 'bg-rose-500',
  pto: 'bg-slate-400',
};

export const Avatar: React.FC<{
  member: Pick<TeamMember, 'name' | 'initials' | 'avatarColor' | 'availability'> | null | undefined;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showAvailability?: boolean;
}> = ({ member, size = 'sm', showAvailability = false }) => {
  const dim =
    size === 'xs'
      ? 'h-5 w-5 text-[9px]'
      : size === 'sm'
        ? 'h-6 w-6 text-[10px]'
        : size === 'md'
          ? 'h-8 w-8 text-xs'
          : 'h-10 w-10 text-sm';

  if (!member) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full border border-dashed orbit-border orbit-text-muted font-medium shrink-0 ${dim}`}
        title="Unassigned"
      >
        ?
      </span>
    );
  }

  return (
    <span className="relative inline-flex shrink-0" title={member.name}>
      <span
        className={`inline-flex items-center justify-center rounded-full font-semibold text-white ring-1 ring-white/15 ${dim}`}
        style={{ backgroundColor: member.avatarColor }}
      >
        {member.initials}
      </span>
      {showAvailability && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-surface)] ${AVAILABILITY_DOT[member.availability]}`}
        />
      )}
    </span>
  );
};

export const ProgressBar: React.FC<{
  value: number;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan';
  heightClass?: string;
}> = ({ value, tone = 'indigo', heightClass = 'h-1.5' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const fill =
    tone === 'emerald'
      ? 'bg-emerald-500'
      : tone === 'amber'
        ? 'bg-amber-500'
        : tone === 'rose'
          ? 'bg-rose-500'
          : tone === 'cyan'
            ? 'bg-cyan-500'
            : 'bg-indigo-500';
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-500/20 ${heightClass}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ${fill}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="orbit-surface rounded-xl p-10 flex flex-col items-center justify-center text-center gap-3">
    <div className="h-11 w-11 rounded-xl orbit-elevated flex items-center justify-center orbit-text-secondary">
      {icon}
    </div>
    <div className="space-y-1 max-w-sm">
      <h3 className="text-sm font-semibold orbit-text-primary">{title}</h3>
      <p className="text-xs orbit-text-secondary leading-relaxed">{description}</p>
    </div>
    {action && <div className="pt-1">{action}</div>}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidthClass = 'max-w-xl', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`orbit-float w-full ${maxWidthClass} rounded-2xl border orbit-border-strong overflow-hidden max-h-[90vh] flex flex-col`}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b orbit-border">
          <div>
            <h2 className="text-base font-semibold orbit-text-primary">{title}</h2>
            {subtitle && <p className="text-xs orbit-text-secondary mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="h-7 w-7 rounded-lg inline-flex items-center justify-center orbit-text-secondary orbit-hover cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  widthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, widthClass = 'max-w-2xl', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title ?? 'Details'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`orbit-float w-full ${widthClass} h-full border-l orbit-border-strong flex flex-col overflow-hidden`}>
        {children}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({ open, onClose, onConfirm, title, description, confirmLabel = 'Confirm', danger = true }) => (
  <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
    <div className="space-y-4">
      <p className="text-sm orbit-text-secondary leading-relaxed">{description}</p>
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  </Modal>
);

export const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'warning'
              ? AlertTriangle
              : t.tone === 'error'
                ? AlertCircle
                : Info;
        const iconColor =
          t.tone === 'success'
            ? 'text-emerald-400'
            : t.tone === 'warning'
              ? 'text-amber-400'
              : t.tone === 'error'
                ? 'text-rose-400'
                : 'text-indigo-400';

        return (
          <div
            key={t.id}
            className="orbit-float pointer-events-auto rounded-xl border orbit-border-strong px-3.5 py-2.5 flex items-start gap-2.5"
          >
            <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold orbit-text-primary">{t.title}</div>
              {t.description && (
                <div className="text-[11px] orbit-text-secondary truncate mt-0.5">{t.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="orbit-text-muted hover:orbit-text-primary cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
