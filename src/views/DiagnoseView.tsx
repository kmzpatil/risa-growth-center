import React, { useMemo } from 'react';
import { alerts } from '../engine/advanced';
import { addDays, fmt, inr, pct } from '../engine/format';
import { snapshot } from '../engine/snapshot';
import { useGrowthStore } from '../state/useGrowthStore';
import { Callout, Card } from '../components/ui/Primitives';

export const DiagnoseView: React.FC = () => {
  const { state, snap } = useGrowthStore();
  const post = snap.phase === 'post-event';
  const T = snap.totals;

  const alertData = useMemo(() => alerts(state), [state]);
  const prev = useMemo(() => snapshot(state, addDays(snap.as_of, -7)), [state, snap.as_of]);

  const share = snap.campaigns
    .filter((c) => c.spend > 0)
    .map((c) => ({
      id: c.id,
      name: c.name,
      spend: c.spend / (T.spend || 1),
      out:
        (post ? c.visitors : c.projected_visitors) /
        ((post ? T.visitors : T.projected_visitors) || 1),
    }));

  const dd = snap.campaigns.map((c) => {
    const p = prev.campaigns.find((x) => x.id === c.id);
    return {
      id: c.id,
      name: c.name,
      regs: c.regs - (p?.regs || 0),
      spend: c.spend - (p?.spend || 0),
      cancels: c.cancelled - (p?.cancelled || 0),
      optouts: c.optouts - (p?.optouts || 0),
    };
  });

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <Card title={`Alerts — ${alertData.window}`} className="lg:col-span-2">
        {alertData.alerts.length ? (
          <div className="space-y-2">
            {alertData.alerts.map((a, idx) => (
              <Callout
                key={idx}
                variant={a.severity === 'high' ? 'bad' : a.severity === 'info' ? 'good' : 'info'}
              >
                <b>{a.campaign}</b> · {a.metric.replace(/_/g, ' ')} {a.direction}{' '}
                {a.change != null ? pct(Math.abs(a.change)) : ''}: last 7d {fmt(a.last_7d)} vs{' '}
                {fmt(a.prior_3wk_weekly_avg)}/wk before
              </Callout>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No anomalies in this window.</p>
        )}
        <p className="mt-2.5 text-xs text-slate-500">{alertData.note}</p>
      </Card>

      <Card title={`Spend share vs ${post ? 'visitor' : 'projected visitor'} share`}>
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-right text-xs font-semibold text-slate-500">
                <th className="px-2 py-2 text-left">Campaign</th>
                <th className="px-2 py-2">Spend share</th>
                <th className="px-2 py-2">Outcome share</th>
                <th className="px-2 py-2">Eff. index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {share.map((r) => {
                const idx = r.out / (r.spend || 1);
                return (
                  <tr key={r.id}>
                    <td className="px-2 py-2 text-left font-medium text-slate-800">{r.name}</td>
                    <td className="px-2 py-2 text-right">{pct(r.spend)}</td>
                    <td className="px-2 py-2 text-right">{pct(r.out)}</td>
                    <td
                      className={`px-2 py-2 text-right font-semibold ${
                        idx >= 1 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {idx.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2.5 text-xs text-slate-500">
          Index &gt; 1 means the campaign delivers more attendees than its share of spend.
        </p>
      </Card>

      <Card title="Bottlenecks (stage furthest below portfolio)">
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-right text-xs font-semibold text-slate-500">
                <th className="px-2 py-2 text-left">Campaign</th>
                <th className="px-2 py-2 text-left">Weakest stage</th>
                <th className="px-2 py-2">Campaign</th>
                <th className="px-2 py-2">Portfolio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {snap.campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="px-2 py-2 text-left font-medium text-slate-800">{c.name}</td>
                  <td className="px-2 py-2 text-left text-slate-600">
                    {c.bottleneck ? c.bottleneck.stage : '—'}
                  </td>
                  <td className="px-2 py-2 text-right">
                    {c.bottleneck ? pct(c.bottleneck.campaign_value) : ''}
                  </td>
                  <td className="px-2 py-2 text-right">
                    {c.bottleneck ? pct(c.bottleneck.portfolio_value) : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={`What changed in the last 7 days (to ${snap.as_of})`}>
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-right text-xs font-semibold text-slate-500">
                <th className="px-2 py-2 text-left">Campaign</th>
                <th className="px-2 py-2">+Regs</th>
                <th className="px-2 py-2">+Spend</th>
                <th className="px-2 py-2">+Cancels</th>
                <th className="px-2 py-2">+Opt-outs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {dd.map((r) => (
                <tr key={r.id}>
                  <td className="px-2 py-2 text-left font-medium text-slate-800">{r.name}</td>
                  <td className="px-2 py-2 text-right">{fmt(r.regs)}</td>
                  <td className="px-2 py-2 text-right">{inr(r.spend)}</td>
                  <td className="px-2 py-2 text-right">{fmt(r.cancels)}</td>
                  <td className="px-2 py-2 text-right">{fmt(r.optouts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Evidence vs assumption">
        <div className="space-y-2 text-xs sm:text-sm leading-relaxed text-slate-700">
          <p>
            <b className="text-emerald-700">Evidence (source records):</b> spend, events,
            identified people, registrations, status history, verified admissions.
          </p>
          <p>
            <b className="text-amber-700">Assumptions:</b> show-rate before the event (
            {pct(state.settings.showRate)}), walk-ins ({state.settings.walkins}), budget allocations,
            diminishing-returns factor ({state.settings.diminishing}). Reach is platform-reported per
            day and is <i>not</i> summable to unique people. Attribution = recorded source, not
            causal incrementality.
          </p>
        </div>
      </Card>
    </div>
  );
};
