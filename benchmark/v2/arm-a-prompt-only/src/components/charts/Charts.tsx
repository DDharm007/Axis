import React, { useState } from 'react';
import { BurndownPoint } from '../../utils/calculations';

export const Sparkline: React.FC<{
  data: number[];
  color?: string;
  height?: number;
}> = ({ data, color = '#6366f1', height = 28 }) => {
  if (data.length < 2) return null;
  const w = 88;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data.map((v, idx) => {
    const x = (idx / (data.length - 1)) * w;
    const y = height - 3 - ((v - min) / span) * (height - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(' ')}
      />
    </svg>
  );
};

export const BurndownChart: React.FC<{ data: BurndownPoint[]; height?: number }> = ({
  data,
  height = 200,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 520;
  const padL = 34;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(10, ...data.map((d) => Math.max(d.ideal, d.actual)));
  const getX = (i: number) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const getY = (v: number) => padT + plotH - (v / maxVal) * plotH;

  const idealPoints = data.map((d, i) => `${getX(i).toFixed(1)},${getY(d.ideal).toFixed(1)}`).join(' ');
  const actualPoints = data.map((d, i) => `${getX(i).toFixed(1)},${getY(d.actual).toFixed(1)}`).join(' ');
  const areaPoints = `${padL},${padT + plotH} ${actualPoints} ${getX(data.length - 1).toFixed(1)},${padT + plotH}`;

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="burnArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.08"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <polygon points={areaPoints} fill="url(#burnArea)" />

        <polyline
          fill="none"
          stroke="#64748b"
          strokeOpacity="0.6"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          points={idealPoints}
        />

        <polyline
          fill="none"
          stroke="#6366f1"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={actualPoints}
        />

        {data.map((d, i) => {
          const x = getX(i);
          const y = getY(d.actual);
          const isHovered = hoverIdx === i;
          return (
            <g key={d.day}>
              {i % 2 === 0 && (
                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {d.day}
                </text>
              )}
              {isHovered && (
                <line
                  x1={x}
                  x2={x}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="#6366f1"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={isHovered ? 4.5 : 2.5}
                fill={isHovered ? '#22d3ee' : '#6366f1'}
                stroke="#0f141e"
                strokeWidth="1.5"
              />
              <rect
                x={x - plotW / data.length / 2}
                y={padT}
                width={plotW / data.length}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && hoverIdx !== null && (
        <div className="orbit-float absolute top-2 right-2 rounded-lg border orbit-border-strong px-2.5 py-1.5 text-[11px] pointer-events-none">
          <div className="font-mono font-semibold orbit-text-primary">{activePoint.day}</div>
          <div className="flex items-center gap-2 text-indigo-400">
            <span>Remaining:</span>
            <span className="font-mono font-semibold">{activePoint.actual} pts</span>
          </div>
          <div className="flex items-center gap-2 orbit-text-secondary">
            <span>Ideal:</span>
            <span className="font-mono">{activePoint.ideal} pts</span>
          </div>
        </div>
      )}
    </div>
  );
};

export interface VelocityBarDatum {
  label: string;
  planned: number;
  completed: number;
}

export const VelocityTrendChart: React.FC<{ data: VelocityBarDatum[]; height?: number }> = ({
  data,
  height = 200,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 460;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(10, ...data.map((d) => Math.max(d.planned, d.completed)));

  const groupW = plotW / Math.max(1, data.length);
  const barW = Math.min(24, groupW * 0.28);

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, Math.round(maxVal / 2), maxVal].map((tick) => {
          const y = padT + plotH - (tick / maxVal) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.08"
                strokeDasharray="3 3"
              />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                {tick}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = padL + i * groupW + groupW / 2;
          const hPlan = (d.planned / maxVal) * plotH;
          const hComp = (d.completed / maxVal) * plotH;
          const hovered = hoverIdx === i;
          return (
            <g key={d.label} onMouseEnter={() => setHoverIdx(i)} className="cursor-pointer">
              <rect
                x={cx - barW - 2}
                y={padT + plotH - hPlan}
                width={barW}
                height={Math.max(2, hPlan)}
                rx="3"
                fill="#64748b"
                fillOpacity={hovered ? 0.55 : 0.35}
              />
              <rect
                x={cx + 2}
                y={padT + plotH - hComp}
                width={barW}
                height={Math.max(2, hComp)}
                rx="3"
                fill={hovered ? '#22d3ee' : '#6366f1'}
              />
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div className="orbit-float absolute top-2 right-2 rounded-lg border orbit-border-strong px-2.5 py-1.5 text-[11px] pointer-events-none">
          <div className="font-mono font-semibold orbit-text-primary">{data[hoverIdx].label}</div>
          <div className="orbit-text-secondary">
            Planned: <span className="font-mono">{data[hoverIdx].planned} pts</span>
          </div>
          <div className="text-indigo-400">
            Completed: <span className="font-mono font-semibold">{data[hoverIdx].completed} pts</span>
          </div>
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
  centerValue: string | number;
  centerLabel: string;
}> = ({ segments, centerValue, centerLabel }) => {
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const total = segments.reduce((s, d) => s + d.value, 0);
  const radius = 50;
  const stroke = 14;
  const circ = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
          <circle
            cx="65"
            cy="65"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth={stroke}
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.value === 0) return null;
              const dash = (seg.value / total) * circ;
              const dashArray = `${Math.max(2, dash - 2)} ${circ}`;
              const dashOffset = -offset;
              offset += dash;
              const isHovered = hoverLabel === seg.label;
              return (
                <circle
                  key={seg.label}
                  cx="65"
                  cy="65"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? stroke + 3 : stroke}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoverLabel(seg.label)}
                  onMouseLeave={() => setHoverLabel(null)}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xl font-bold font-mono orbit-text-primary">{centerValue}</span>
          <span className="text-[10px] uppercase tracking-wider orbit-text-muted">{centerLabel}</span>
        </div>
      </div>

      <div className="flex-1 w-full grid grid-cols-2 gap-x-4 gap-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHoverLabel(seg.label)}
              onMouseLeave={() => setHoverLabel(null)}
              className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs transition-colors cursor-default ${
                hoverLabel === seg.label ? 'orbit-elevated' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="orbit-text-secondary truncate">{seg.label}</span>
              </div>
              <span className="font-mono font-medium orbit-text-primary shrink-0">
                {seg.value} <span className="orbit-text-muted text-[10px]">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
