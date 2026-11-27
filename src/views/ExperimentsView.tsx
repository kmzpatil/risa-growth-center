import React, { useMemo } from 'react';
import { experiments } from '../engine/advanced';
import { fmt, pct } from '../engine/format';
import { useGrowthStore } from '../state/useGrowthStore';
import { Card, Tag } from '../components/ui/Primitives';
import type { ExperimentEval } from '../engine/types';

export const ExperimentsView: React.FC = () => {
  const { state, setExperimentThreshold, setSettingValue } = useGrowthStore();
  const data = useMemo(() => experiments(state), [state]);

  const formatVal = (e: ExperimentEval, v: number | null) => {
    if (v == null) return '–';
    if (e.unit === 'pct') return pct(v);
    if (e.unit === 'x') return v.toFixed(2) + '×';
    if (e.unit === 'ratio') return v.toFixed(3);
    return fmt(v);
  };

  return (
    <Card title={`Growth bets — live scale / change / stop verdicts (as of ${data.as_of}, ${data.phase})`}>
      {/* Mobile stacked list */}
      <div className="divide-y divide-slate-100 md:hidden">
        {data.experiments.map((e, i) => (
          <div key={e.id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-slate-900">{e.name}</div>
                {e.proxy && <div className="text-[11px] text-slate-500">proxy metric</div>}
              </div>
              <Tag tone={e.verdict} />
            </div>

            <div className="mt-2 text-xs text-slate-600">{e.label}</div>
            <div className="mt-1 text-lg font-bold text-slate-900">{formatVal(e, e.value)}</div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
              <label className="flex flex-col gap-1 text-slate-500">
                <span>Scale if {e.higher ? '≥' : '≤'}</span>
                <input
                  type="number"
                  step="0.01"
                  value={e.scale}
                  onChange={(ev) => setExperimentThreshold(i, 'scale', Number(ev.target.value))}
                  className="min-h-9 rounded-lg border border-slate-200 px-2 text-slate-900"
                />
              </label>
              <label className="flex flex-col gap-1 text-slate-500">
                <span>Stop if {e.higher ? '<' : '≥'}</span>
                <input
                  type="number"
                  step="0.01"
                  value={e.stop}
                  onChange={(ev) => setExperimentThreshold(i, 'stop', Number(ev.target.value))}
                  className="min-h-9 rounded-lg border border-slate-200 px-2 text-slate-900"
                />
              </label>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {e.calculation}
              {e.guardrail && (
                <>
                  <br />
                  Guardrail: {e.guardrail}
                </>
              )}
            </p>
          </div>
        ))}
      </div>

      {/* Desktop/Tablet table */}
      <div className="thin-scroll hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-right text-xs font-semibold text-slate-500">
              <th className="px-2.5 py-2 text-left">Bet</th>
              <th className="px-2.5 py-2 text-left">Decision metric</th>
              <th className="px-2.5 py-2">Value</th>
              <th className="px-2.5 py-2">Scale if</th>
              <th className="px-2.5 py-2">Stop if</th>
              <th className="px-2.5 py-2">Verdict</th>
              <th className="px-2.5 py-2 text-left">Calculation · guardrail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.experiments.map((e, i) => (
              <tr key={e.id}>
                <td className="px-2.5 py-2.5 text-left font-medium text-slate-900">
                  {e.name}
                  {e.proxy && <div className="text-[11px] font-normal text-slate-400">proxy metric</div>}
                </td>
                <td className="px-2.5 py-2.5 text-left text-slate-600">{e.label}</td>
                <td className="px-2.5 py-2.5 text-right font-bold tabular-nums">
                  {formatVal(e, e.value)}
                </td>
                <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                  {e.higher ? '≥' : '≤'}{' '}
                  <input
                    type="number"
                    step="0.01"
                    value={e.scale}
                    onChange={(ev) => setExperimentThreshold(i, 'scale', Number(ev.target.value))}
                    className="w-20 rounded-md border border-slate-200 px-2 py-1 text-right text-xs"
                  />
                </td>
                <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                  {e.higher ? '<' : '≥'}{' '}
                  <input
                    type="number"
                    step="0.01"
                    value={e.stop}
                    onChange={(ev) => setExperimentThreshold(i, 'stop', Number(ev.target.value))}
                    className="w-20 rounded-md border border-slate-200 px-2 py-1 text-right text-xs"
                  />
                </td>
                <td className="px-2.5 py-2.5 text-right">
                  <Tag tone={e.verdict} />
                </td>
                <td className="max-w-md px-2.5 py-2.5 text-left text-xs text-slate-500">
                  {e.calculation}
                  {e.guardrail && (
                    <>
                      <br />
                      Guardrail: {e.guardrail}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <label className="flex items-center gap-2">
          <span>Assumed partner colleges</span>
          <input
            type="number"
            value={state.settings.partnerColleges}
            onChange={(e) => setSettingValue('partnerColleges', Number(e.target.value))}
            className="min-h-9 w-20 rounded-lg border border-slate-200 px-2 text-slate-900"
          />
        </label>
        <label className="flex items-center gap-2">
          <span>Assumed ambassadors</span>
          <input
            type="number"
            value={state.settings.ambassadors}
            onChange={(e) => setSettingValue('ambassadors', Number(e.target.value))}
            className="min-h-9 w-20 rounded-lg border border-slate-200 px-2 text-slate-900"
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Change the dashboard date to replay any week: verdicts use only data available on that day.
        Thresholds match Slide 3 and persist.
      </p>
    </Card>
  );
};
