import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { PRIORITY_META, STATUS_META } from '../../utils/calculations';
import type { ProjectHealth, TaskPriority, TaskStatus } from '../../types/orbit';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  leftIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  leftIcon,
  className = '',
  children,
  type = 'button',
  ...rest
}) => (
  <button type={type} className={`orb-btn orb-btn-${variant} ${className}`.trim()} {...rest}>
    {leftIcon}
    {children}
  </button>
);

export const PriorityBadge: React.FC<{ priority: TaskPriority }> = ({ priority }) => {
  const meta = PRIORITY_META[priority];
  return <span className={`orb-badge ${meta.badge}`}>{meta.label}</span>;
};

export const StatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => {
  const meta = STATUS_META[status];
  return <span className={`orb-badge ${meta.badge}`}>{meta.label}</span>;
};

export const HealthBadge: React.FC<{ health: ProjectHealth }> = ({ health }) => {
  const map: Record<ProjectHealth, { label: string; cls: string }> = {
    on_track: { label: 'On Track', cls: 'orb-badge-ok' },
    at_risk: { label: 'At Risk', cls: 'orb-badge-warn' },
    off_track: { label: 'Off Track', cls: 'orb-badge-err' },
  };
  const cfg = map[health];
  return <span className={`orb-badge ${cfg.cls}`}>{cfg.label}</span>;
};

function avatarForeground(hexColor: string): string {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.28 ? '#090d16' : '#ffffff';
}

export const Avatar: React.FC<{ name: string; color?: string; size?: number }> = ({
  name,
  color = '#6366f1',
  size = 26,
}) => {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <span
      title={name}
      aria-label={name}
      style={{
        width: size,
        height: size,
        borderRadius: '999px',
        background: color,
        color: avatarForeground(color),
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: Math.max(10, Math.round(size * 0.4)),
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {initials || '?'}
    </span>
  );
};

export const MetricTile: React.FC<{
  label: string;
  value: string | number;
  sublabel: string;
  tone?: 'neutral' | 'ok' | 'warn' | 'err';
  icon?: React.ReactNode;
  chart?: React.ReactNode;
  onClick?: () => void;
  testId?: string;
}> = ({ label, value, sublabel, tone = 'neutral', icon, chart, onClick, testId }) => {
  const toneColor: Record<string, string> = {
    neutral: 'var(--text-secondary)',
    ok: 'var(--status-ok)',
    warn: 'var(--status-warn)',
    err: 'var(--status-err)',
  };

  return (
    <div
      className="orb-surface"
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      data-testid={testId}
      style={{
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 10,
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {label}
        </span>
        {icon}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <div className="tabular" style={{ fontSize: '1.75rem', fontWeight: 750, lineHeight: 1.1 }}>
            {value}
          </div>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: toneColor[tone], marginTop: 4 }}>
            {sublabel}
          </div>
        </div>
        {chart}
      </div>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div
      className="orb-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="orb-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <h3 className="orb-section-title" style={{ fontSize: '1.1rem' }}>
            {title}
          </h3>
          <Button variant="ghost" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Confirm Delete', onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="orb-backdrop" role="presentation" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="orb-modal" role="alertdialog" aria-modal="true" aria-label={title}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={20} style={{ color: 'var(--status-err)', flexShrink: 0 }} />
          <h3 className="orb-section-title" style={{ fontSize: '1.08rem' }}>
            {title}
          </h3>
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{description}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div
    className="orb-surface"
    style={{
      padding: '32px 20px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      gap: 10,
    }}
  >
    <strong style={{ fontSize: '1rem' }}>{title}</strong>
    <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 440, fontSize: '0.88rem' }}>
      {description}
    </p>
    {actionLabel && onAction && (
      <Button variant="primary" onClick={onAction} style={{ marginTop: 4 }}>
        {actionLabel}
      </Button>
    )}
  </div>
);
