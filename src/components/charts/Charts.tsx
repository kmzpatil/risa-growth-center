import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmt } from '../../engine/format';
import type { WeeklyPoint } from '../../engine/types';

export const WeeklyTrendChart: React.FC<{
  data: WeeklyPoint[];
  series: { key: keyof WeeklyPoint; label: string; color: string }[];
  height?: number;
}> = ({ data, series, height = 220 }) => {
  if (!data.length) {
    return <p className="py-6 text-center text-xs text-slate-500">No data available.</p>;
  }

  const formatted = data.map((d) => ({
    ...d,
    shortWeek: d.week_start.slice(5),
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={formatted} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="shortWeek" tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => fmt(Number(v))} />
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          {series.map((s) => (
            <Line
              key={String(s.key)}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export interface HBarRow {
  name: string;
  value: number | null;
  color?: string;
}

export const HorizontalBarList: React.FC<{
  rows: HBarRow[];
  formatValue: (v: number | null) => string;
  defaultColor?: string;
}> = ({ rows, formatValue, defaultColor = '#2563eb' }) => {
  const max = Math.max(1, ...rows.map((r) => r.value || 0));

  return (
    <div className="space-y-2">
      {rows.map((r) => {
        const pct = Math.min(100, Math.max(0, ((r.value || 0) / max) * 100));
        return (
          <div key={r.name} className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[150px_1fr_76px] items-center gap-x-2.5 gap-y-1">
            <div className="truncate text-xs text-slate-600">{r.name}</div>
            <div className="order-3 col-span-2 sm:order-none sm:col-span-1 h-3.5 w-full overflow-hidden rounded bg-slate-100">
              <div
                className="h-full rounded"
                style={{ width: `${pct.toFixed(1)}%`, backgroundColor: r.color || defaultColor }}
              />
            </div>
            <div className="text-right text-xs font-medium text-slate-900 tabular-nums">
              {formatValue(r.value)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
