"use client";

import { useState } from "react";

export function LineAreaChart({ title, subtitle, data = [], color = "#174D3A" }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const w = 360;
  const h = 140;
  const padX = 24;
  const padY = 18;

  const points = data.map((d, i) => {
    const x = padX + (i / Math.max(1, data.length - 1)) * (w - padX * 2);
    const y = h - padY - (d.value / maxVal) * (h - padY * 2);
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L${points[points.length - 1].x.toFixed(1)},${h - padY} L${points[0].x.toFixed(1)},${h - padY} Z`
      : "";

  const active = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
        </div>
        {active && (
          <span className="rounded-md bg-forest-50 px-2 py-0.5 font-mono text-xs font-semibold text-forest-700">
            {active.label}: {active.value}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mt-3 h-40 w-full overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0.25, 0.5, 0.75, 1].map((t) => {
          const y = h - padY - t * (h - padY * 2);
          return (
            <line
              key={t}
              x1={padX}
              x2={w - padX}
              y1={y}
              y2={y}
              stroke="#E3E8E2"
              strokeDasharray="3 3"
            />
          );
        })}
        {areaPath && <path d={areaPath} fill={color} opacity="0.09" />}
        {linePath && (
          <path d={linePath} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        )}
        {points.map((p, i) => (
          <g key={p.label} onMouseEnter={() => setHoverIdx(i)} className="cursor-pointer">
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 5 : 3.5}
              fill="#FFFFFF"
              stroke={color}
              strokeWidth="2.2"
            />
            <text
              x={p.x}
              y={h - 2}
              textAnchor="middle"
              className="fill-[#68736C] text-[10px] font-medium"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function BarChartCard({ title, subtitle, data = [], color = "#39745A" }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
        </div>
        {hoverIdx !== null && data[hoverIdx] && (
          <span className="rounded-md bg-terra-50 px-2 py-0.5 font-mono text-xs font-semibold text-terra-700">
            {data[hoverIdx].label}: {data[hoverIdx].value}
          </span>
        )}
      </div>

      <div className="mt-5 flex h-36 items-end justify-between gap-2">
        {data.map((item, i) => {
          const pct = Math.max(6, Math.round((item.value / maxVal) * 100));
          return (
            <div
              key={item.label}
              className="flex flex-1 flex-col items-center gap-1.5"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <div className="flex h-28 w-full items-end justify-center">
                <div
                  className="w-full max-w-[34px] rounded-t-md transition-opacity"
                  style={{
                    height: `${pct}%`,
                    backgroundColor: hoverIdx === i ? "#D98B45" : color,
                  }}
                />
              </div>
              <span className="text-[10px] font-medium text-ink-muted">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarList({ title, subtitle, data = [] }) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
      <ul className="mt-4 space-y-3">
        {data.map((item) => (
          <li key={item.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-ink">{item.label}</span>
              <span className="font-mono font-semibold text-forest-700">{item.value}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-forest-50">
              <div
                className="h-full rounded-full bg-forest-600"
                style={{ width: `${Math.round((item.value / maxVal) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
