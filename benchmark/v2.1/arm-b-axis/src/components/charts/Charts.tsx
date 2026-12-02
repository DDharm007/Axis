import React, { useState } from 'react';
import type { BurndownPoint } from '../../utils/calculations';

export const Sparkline: React.FC<{
  data: number[];
  color?: string;
  label?: string;
}> = ({ data, color = '#6366f1', label = 'Trend sparkline' }) => {
  if (data.length < 2) return null;
  const w = 90;
  const h = 30;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const coords = data.map((v, idx) => {
    const x = 3 + (idx / (data.length - 1)) * (w - 6);
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return { x, y };
  });
  const pts = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const last = coords[coords.length - 1];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
      <circle cx={last.x} cy={last.y} r="3" fill={color} />
    </svg>
  );
};

export const BurndownAreaChart: React.FC<{
  data: BurndownPoint[];
  height?: number;
}> = ({ data, height = 210 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 540;
  const padL = 38;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(10, ...data.map((d) => Math.max(d.ideal, d.actual)));

  const xAt = (i: number) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const yAt = (v: number) => padT + plotH - (v / maxVal) * plotH;

  const idealPts = data.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.ideal).toFixed(1)}`).join(' ');
  const actualPts = data.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.actual).toFixed(1)}`).join(' ');
  const areaPts = `${padL},${padT + plotH} ${actualPts} ${xAt(data.length - 1).toFixed(1)},${padT + plotH}`;

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const active = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Cycle Story Point Burndown Area Chart"
        style={{ width: '100%', height: 'auto', display: 'block' }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="orbBurnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = yAt(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeDasharray="3 4"
              />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)">
                {tick}
              </text>
            </g>
          );
        })}

        <polygon points={areaPts} fill="url(#orbBurnGrad)" />
        <polyline
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          points={idealPts}
        />
        <polyline
          fill="none"
          stroke="#6366f1"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={actualPts}
        />

        {data.map((d, i) => {
          const cx = xAt(i);
          const cy = yAt(d.actual);
          const isHot = hoverIdx === i;
          return (
            <g key={d.label}>
              <text x={cx} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--text-muted)">
                {d.label}
              </text>
              <circle
                cx={cx}
                cy={cy}
                r={isHot ? 5.5 : 3.5}
                fill={isHot ? '#818cf8' : '#6366f1'}
                stroke="var(--bg-surface)"
                strokeWidth="1.5"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}
      </svg>

      {active && (
        <div
          className="orb-surface"
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            padding: '6px 10px',
            borderRadius: 8,
            background: 'var(--bg-overlay)',
            fontSize: '0.78rem',
            display: 'flex',
            gap: 10,
          }}
        >
          <strong>{active.label}</strong>
          <span className="tabular">Actual: {active.actual} pts</span>
          <span className="tabular" style={{ color: 'var(--text-muted)' }}>
            Ideal: {active.ideal} pts
          </span>
        </div>
      )}
    </div>
  );
};

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export const StatusDonutChart: React.FC<{
  segments: DonutSegment[];
  centerLabel: string;
}> = ({ segments, centerLabel }) => {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 48;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
      <svg width="136" height="136" viewBox="0 0 136 136" role="img" aria-label="Task workflow breakdown donut">
        <circle cx="68" cy="68" r={r} fill="none" stroke="var(--bg-elevated)" strokeWidth="14" />
        {total > 0 &&
          segments.map((seg) => {
            if (seg.value === 0) return null;
            const dash = (seg.value / total) * c;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={seg.label}
                cx="68"
                cy="68"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 68 68)"
              />
            );
          })}
        <text x="68" y="65" textAnchor="middle" fontSize="20" fontWeight="750" fill="var(--text-primary)">
          {total}
        </text>
        <text x="68" y="82" textAnchor="middle" fontSize="10" fill="var(--text-muted)">
          {centerLabel}
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 150 }}>
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span
                  style={{ width: 9, height: 9, borderRadius: 99, background: seg.color, display: 'inline-block' }}
                />
                <span>{seg.label}</span>
              </span>
              <span className="tabular" style={{ fontWeight: 650 }}>
                {seg.value} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface ComparisonBarItem {
  label: string;
  value: number;
  color: string;
}

export const ComparisonBarChart: React.FC<{
  items: ComparisonBarItem[];
  ariaLabel: string;
}> = ({ items, ariaLabel }) => {
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const rowH = 30;
  const h = Math.max(80, items.length * rowH + 10);

  return (
    <svg
      viewBox={`0 0 420 ${h}`}
      role="img"
      aria-label={ariaLabel}
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      {items.map((item, idx) => {
        const y = 8 + idx * rowH;
        const barW = Math.round((item.value / maxVal) * 230);
        return (
          <g key={item.label}>
            <text x="4" y={y + 16} fontSize="11.5" fill="var(--text-secondary)">
              {item.label}
            </text>
            <rect x="112" y={y + 5} width="230" height="14" rx="5" fill="var(--bg-elevated)" />
            <rect
              x="112"
              y={y + 5}
              width={Math.max(item.value > 0 ? 8 : 0, barW)}
              height="14"
              rx="5"
              fill={item.color}
            />
            <text x="352" y={y + 16} fontSize="11.5" fontWeight="700" fill="var(--text-primary)">
              {item.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
