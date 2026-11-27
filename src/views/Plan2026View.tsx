import React, { useMemo } from 'react';
import { planCalc } from '../engine/advanced';
import { fmt, inr, pct } from '../engine/format';
import { useGrowthStore } from '../state/useGrowthStore';
import { Callout, Card, KpiCard } from '../components/ui/Primitives';
import type { PlanChannel } from '../engine/types';

export const Plan2026View: React.FC = () => {
  const { state, setPlanChannelValue, setPlanTopValue, resetPlan } = useGrowthStore();
  const P = useMemo(() => planCalc(state), [state]);
  const T = P.totals;

  const numInput = (i: number, k: keyof PlanChannel, step: number, val: number) => (
    <input
      type="number"
      step={step}
      value={val}
      onChange={(e) => setPlanChannelValue(i, k, Number(e.target.value))}
      className={`rounded-md border border-slate-200 px-1.5 py-1 text-right text-xs tabular-nums ${
        step < 1 ? 'w-16' : 'w-20'
      }`}
    />
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Base attendees"
          value={fmt(T.base.vis)}
          sub={`${(T.base.growth_vs_2025 || 0) >= 0 ? '+' : ''}${pct(T.base.growth_vs_2025)} vs 2025 (${fmt(state.plan.baseline2025)}) · ${inr(T.base.cpv)}/attendee`}
        />
        <KpiCard
          label="Stretch attendees"
          value={fmt(T.stretch.vis)}
          sub={`${pct(T.stretch.growth_vs_2025)} vs 2025 · ${inr(T.stretch.cpv)}/attendee`}
        />
        <KpiCard
          label="Base spend"
          value={inr(T.base.spend)}
          sub={`Budget ${inr(state.plan.budget)} · ${T.base.within_budget ? 'within' : 'OVER by ' + inr(-T.base.budget_gap)}`}
          fraction={T.base.spend / state.plan.budget}
        />
        <KpiCard
          label="Capacity"
          value={`${fmt(T.stretch.peak_day)} / ${fmt(state.plan.perDayCapacity)}`}
          sub={`Stretch peak day vs venue/day · 2-day ceiling ≈ ${fmt(P.two_day_unique_ceiling)}`}
          fraction={T.stretch.peak_day / state.plan.perDayCapacity}
        />
      </div>

      {P.warnings.length ? (
        <Callout variant="bad">
          {P.warnings.map((w, idx) => (
            <div key={idx}>{w}</div>
          ))}
        </Callout>
      ) : (
        <Callout variant="good">
          All base assumptions are at or below 2025 evidence; within budget and capacity.
        </Callout>
      )}

      <Card
        title="2026 Bengaluru funnel model — edit any input (saved)"
        action={
          <button
            type="button"
            onClick={resetPlan}
            className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium hover:bg-slate-50"
          >
            Reset model
          </button>
        }
      >
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-right text-xs font-semibold text-slate-500">
                <th className="sticky left-0 z-10 bg-slate-50 px-2.5 py-2 text-left">Channel</th>
                <th className="px-2 py-2">Leads</th>
                <th className="px-2 py-2">CPL ₹</th>
                <th className="px-2 py-2">Lead→Reg</th>
                <th className="px-2 py-2">Reg→Visit</th>
                <th className="px-2 py-2">Regs</th>
                <th className="px-2 py-2">Visitors</th>
                <th className="px-2 py-2">Spend</th>
                <th className="px-2 py-2">₹/visitor</th>
                <th className="px-2 py-2">vs 2025</th>
                <th className="px-2 py-2 text-left">Evidence check</th>
                <th className="px-2 py-2">2025 actual</th>
                <th className="px-2 py-2">Stretch leads</th>
                <th className="px-2 py-2">Stretch R→V</th>
                <th className="px-2 py-2">Stretch vis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {P.channels.map((c, i) => (
                <tr key={c.ref}>
                  <td className="sticky left-0 z-10 bg-white px-2.5 py-2 text-left font-medium text-slate-900 whitespace-nowrap">
                    {c.name}
                  </td>
                  <td className="px-2 py-2">{numInput(i, 'leads', 1, state.plan.channels[i].leads)}</td>
                  <td className="px-2 py-2">{numInput(i, 'cpl', 1, state.plan.channels[i].cpl)}</td>
                  <td className="px-2 py-2">{numInput(i, 'l2r', 0.01, state.plan.channels[i].l2r)}</td>
                  <td className="px-2 py-2">{numInput(i, 'r2v', 0.01, state.plan.channels[i].r2v)}</td>
                  <td className="px-2 py-2">{fmt(c.base.regs)}</td>
                  <td className="px-2 py-2 font-bold">{fmt(c.base.vis)}</td>
                  <td className="px-2 py-2">{inr(c.base.spend)}</td>
                  <td className="px-2 py-2">{inr(c.base.cpv)}</td>
                  <td
                    className={`px-2 py-2 font-medium ${
                      c.incremental_vs_2025.base >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {c.incremental_vs_2025.base >= 0 ? '+' : ''}
                    {fmt(c.incremental_vs_2025.base)}
                  </td>
                  <td
                    className={`px-2 py-2 text-left text-xs ${
                      c.evidence_flags.length ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {c.evidence_flags.length ? c.evidence_flags.join('; ') : '✓ ≤ 2025'}
                  </td>
                  <td className="px-2 py-2 text-xs text-slate-500 whitespace-nowrap">
                    {inr(c.actual2025.cpl)} · {pct(c.actual2025.lead_to_reg)} ·{' '}
                    {pct(c.actual2025.reg_to_visit)}
                  </td>
                  <td className="px-2 py-2">
                    {numInput(i, 'sLeads', 1, state.plan.channels[i].sLeads)}
                  </td>
                  <td className="px-2 py-2">
                    {numInput(i, 'sR2v', 0.01, state.plan.channels[i].sR2v)}
                  </td>
                  <td className="px-2 py-2">{fmt(c.stretch.vis)}</td>
                </tr>
              ))}
              <tr>
                <td className="sticky left-0 z-10 bg-white px-2.5 py-2 text-left">Walk-ins</td>
                <td colSpan={5} />
                <td className="px-2 py-2">
                  <input
                    type="number"
                    value={state.plan.walkins}
                    onChange={(e) => setPlanTopValue('walkins', Number(e.target.value))}
                    className="w-20 rounded-md border border-slate-200 px-1.5 py-1 text-right text-xs"
                  />
                </td>
                <td colSpan={7} />
                <td className="px-2 py-2">
                  <input
                    type="number"
                    value={state.plan.walkinsStretch}
                    onChange={(e) => setPlanTopValue('walkinsStretch', Number(e.target.value))}
                    className="w-20 rounded-md border border-slate-200 px-1.5 py-1 text-right text-xs"
                  />
                </td>
              </tr>
              <tr>
                <td className="sticky left-0 z-10 bg-white px-2.5 py-2 text-left">
                  Show-up engine spend
                </td>
                <td colSpan={6} />
                <td className="px-2 py-2">
                  <input
                    type="number"
                    value={state.plan.showupSpend}
                    onChange={(e) => setPlanTopValue('showupSpend', Number(e.target.value))}
                    className="w-24 rounded-md border border-slate-200 px-1.5 py-1 text-right text-xs"
                  />
                </td>
                <td colSpan={7} />
              </tr>
              <tr className="bg-slate-50 font-bold">
                <td className="sticky left-0 z-10 bg-slate-50 px-2.5 py-2 text-left">Total</td>
                <td className="px-2 py-2">{fmt(T.base.leads)}</td>
                <td />
                <td className="px-2 py-2">{pct(T.base.regs / (T.base.leads || 1))}</td>
                <td />
                <td className="px-2 py-2">{fmt(T.base.regs)}</td>
                <td className="px-2 py-2">{fmt(T.base.vis)}</td>
                <td className="px-2 py-2">{inr(T.base.spend)}</td>
                <td className="px-2 py-2">{inr(T.base.cpv)}</td>
                <td className="px-2 py-2">+{fmt(T.base.vis - state.plan.baseline2025)}</td>
                <td colSpan={2} />
                <td className="px-2 py-2">{fmt(T.stretch.leads)}</td>
                <td />
                <td className="px-2 py-2">{fmt(T.stretch.vis)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <label className="flex items-center gap-2">
            <span>Budget</span>
            <input
              type="number"
              value={state.plan.budget}
              onChange={(e) => setPlanTopValue('budget', Number(e.target.value))}
              className="min-h-9 w-24 rounded-lg border border-slate-200 px-2 text-slate-900"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>Venue capacity/day</span>
            <input
              type="number"
              value={state.plan.perDayCapacity}
              onChange={(e) => setPlanTopValue('perDayCapacity', Number(e.target.value))}
              className="min-h-9 w-20 rounded-lg border border-slate-200 px-2 text-slate-900"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>Day-1 share</span>
            <input
              type="number"
              step="0.01"
              value={state.plan.day1Share}
              onChange={(e) => setPlanTopValue('day1Share', Number(e.target.value))}
              className="min-h-9 w-20 rounded-lg border border-slate-200 px-2 text-slate-900"
            />
          </label>
        </div>

        <p className="mt-2 text-xs text-slate-500">
          {P.method} Red flags mean a base assumption is more optimistic than what 2025 delivered.
        </p>
      </Card>
    </div>
  );
};
