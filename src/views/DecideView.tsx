import React, { useState } from 'react';
import { fmt, inr } from '../engine/format';
import { simulateReallocation } from '../engine/snapshot';
import { useGrowthStore } from '../state/useGrowthStore';
import { Card, Tag } from '../components/ui/Primitives';
import type { ReallocationResult } from '../engine/types';

export const DecideView: React.FC = () => {
  const { state, snap } = useGrowthStore();
  const post = snap.phase === 'post-event';
  const [amount, setAmount] = useState('20000');
  const [fromId, setFromId] = useState(snap.campaigns[1]?.id || snap.campaigns[0]?.id || 'C02');
  const [toId, setToId] = useState(snap.campaigns[3]?.id || snap.campaigns[0]?.id || 'C04');
  const [simResult, setSimResult] = useState<ReallocationResult | null>(null);

  const ranked = [...snap.campaigns]
    .filter((c) => c.status === 'active')
    .sort(
      (a, b) =>
        ((post ? a.cost_per_visitor : a.projected_cost_per_visitor) || 1e9) -
        ((post ? b.cost_per_visitor : b.projected_cost_per_visitor) || 1e9)
    );

  const topCpv =
    (post ? ranked[0]?.cost_per_visitor : ranked[0]?.projected_cost_per_visitor) || 1;
  const estExtraFromRemaining =
    snap.pacing.budget.remaining > 0 && ranked[0]
      ? snap.pacing.budget.remaining / (topCpv * state.settings.diminishing)
      : 0;

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <Card title="Priority ranking (cheapest attendee first)">
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-right text-xs font-semibold text-slate-500">
                <th className="px-2 py-2 text-left">#</th>
                <th className="px-2 py-2 text-left">Campaign</th>
                <th className="px-2 py-2">{post ? '₹/visitor' : 'Proj. CPV'}</th>
                <th className="px-2 py-2">Call</th>
                <th className="px-2 py-2 text-left">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ranked.map((c, i) => (
                <tr key={c.id}>
                  <td className="px-2 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-2 py-2 font-medium text-slate-900 whitespace-nowrap">{c.name}</td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {inr(post ? c.cost_per_visitor : c.projected_cost_per_visitor)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <Tag tone={c.recommendation} />
                  </td>
                  <td className="px-2 py-2 text-xs text-slate-500">{c.reasons.join('; ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Budget reallocation simulator">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>Move ₹</span>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="min-h-10 w-28 rounded-lg border border-slate-200 px-2.5 text-sm"
          />
          <span>from</span>
          <select
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="min-h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
          >
            {snap.campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <span>to</span>
          <select
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            className="min-h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
          >
            {snap.campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              setSimResult(
                simulateReallocation(state, [
                  { from: fromId, to: toId, amount: Number(amount) || 0 },
                ])
              )
            }
            className="min-h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
          >
            Simulate
          </button>
        </div>

        {simResult && (
          <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs sm:text-sm text-slate-800">
            {simResult.moves.map((m, i) =>
              m.error ? (
                <div key={i} className="text-rose-700">
                  {m.error}
                </div>
              ) : (
                <div key={i}>
                  {m.from} → {m.to}: −{fmt(m.visitors_lost_est)} / +{fmt(m.visitors_gained_est)}{' '}
                  visitors ⇒{' '}
                  <b>
                    net {(m.net || 0) >= 0 ? '+' : ''}
                    {fmt(m.net)}
                  </b>
                </div>
              )
            )}
          </div>
        )}

        <p className="mt-3 text-xs text-slate-500">
          Uses {post ? 'actual' : 'projected'} cost per visitor with a diminishing-returns factor of{' '}
          {state.settings.diminishing} (Settings). Directional only.
        </p>
      </Card>

      <Card title="Remaining budget">
        <div className="space-y-2 text-xs sm:text-sm text-slate-700">
          <p>
            Approved {inr(snap.pacing.budget.approved)} · spent {inr(snap.pacing.budget.spent)} ·
            remaining <b>{inr(snap.pacing.budget.remaining)}</b>. At the last-14-day run rate,
            projected spend by event end: {inr(snap.pacing.budget.projected_spend_14d_run_rate)}.
          </p>
          <p>
            Unallocated if put into the top-ranked active campaign ({ranked[0]?.name || '–'}): ≈{' '}
            <b>{fmt(estExtraFromRemaining)}</b> extra visitors (estimate).
          </p>
        </div>
      </Card>

      <Card title="Change log">
        <div className="thin-scroll max-h-56 space-y-1.5 overflow-y-auto text-xs text-slate-600">
          {state.log.length ? (
            state.log.map((l, i) => (
              <div key={i}>
                <span className="font-mono text-slate-400">{l.at}</span> — {l.msg}
              </div>
            ))
          ) : (
            <p className="text-slate-400">No changes yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
};
