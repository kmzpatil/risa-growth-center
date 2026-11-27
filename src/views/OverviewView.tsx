import React, { useMemo } from 'react';
import { fmt, inr, pct } from '../engine/format';
import { weekly } from '../engine/snapshot';
import { useGrowthStore } from '../state/useGrowthStore';
import { HorizontalBarList, WeeklyTrendChart } from '../components/charts/Charts';
import { Callout, Card, KpiCard } from '../components/ui/Primitives';

export const OverviewView: React.FC = () => {
  const { state, snap } = useGrowthStore();
  const T = snap.totals;
  const P = snap.pacing;
  const post = snap.phase === 'post-event';
  const weeklyData = useMemo(() => weekly(state), [state]);

  const funnelRows = [
    { name: 'Identified external people', value: T.leads },
    { name: 'Registrations', value: T.regs },
    { name: 'Confirmed (latest status)', value: T.confirmed },
    {
      name: post ? 'Verified visitors (attributed)' : 'Projected visitors (confirmed × show)',
      value: post ? T.visitors : T.projected_visitors,
    },
  ];

  const best = snap.campaigns.filter((c) => c.recommendation === 'SCALE');
  const worst = snap.campaigns.filter((c) => c.recommendation === 'CUT');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Verified external visitors"
          value={fmt(P.visitors.actual)}
          sub={`Goal ${fmt(P.visitors.goal)} · projected ${fmt(P.visitors.projected)} (${pct(P.visitors.projected_pct_of_goal)})`}
          fraction={P.visitors.projected / P.visitors.goal}
        />
        <KpiCard
          label="Registrations"
          value={fmt(P.registrations.actual)}
          sub={`Goal ${fmt(P.registrations.goal)} · linear plan ${fmt(P.registrations.expected_by_now_linear)}`}
          fraction={P.registrations.pct_of_goal}
        />
        <KpiCard
          label="Identified people (leads)"
          value={fmt(P.leads.actual)}
          sub={`Goal ${fmt(P.leads.goal)}`}
          fraction={P.leads.pct_of_goal}
        />
        <KpiCard
          label="Marketing spend"
          value={inr(P.budget.spent)}
          sub={`Budget ${inr(P.budget.approved)} · remaining ${inr(P.budget.remaining)}`}
          fraction={P.budget.pct_used}
        />
        <KpiCard
          label={post ? 'Cost per verified visitor' : 'Projected cost / visitor'}
          value={inr(T.blended_cpv)}
          sub={`CPL ${inr(T.cpl)} · cost/reg ${inr(T.cost_per_reg)}`}
        />
        <KpiCard
          label="Show-up rate"
          value={post ? pct(T.reg_to_visit) : 'pre-event'}
          sub={
            post
              ? `Confirmed→visit ${pct(T.confirmed_to_visit)} · walk-ins ${fmt(T.walkin_visitors)}`
              : `Assumed ${pct(state.settings.showRate)} of confirmed (Settings)`
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card title={`Funnel (as of ${snap.as_of})`}>
          <HorizontalBarList rows={funnelRows} formatValue={fmt} defaultColor="#2563eb" />
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Top-of-funnel (anonymous events, not people): {fmt(T.impr)} impressions →{' '}
            {fmt(T.clicks)} clicks (CTR {pct(T.ctr)}) → {fmt(T.sessions)} sessions. Lead→reg{' '}
            {pct(T.lead_to_reg)}
            {post ? `, reg→visit ${pct(T.reg_to_visit)}` : ''}.
          </p>
        </Card>

        <Card title="Weekly trend (leads, registrations, cancellations)">
          <WeeklyTrendChart
            data={weeklyData}
            series={[
              { key: 'leads', label: 'Leads', color: '#2563eb' },
              { key: 'registrations', label: 'Registrations', color: '#059669' },
              { key: 'cancellations', label: 'Cancellations', color: '#dc2626' },
            ]}
          />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card title="What to do now">
          <div className="space-y-2">
            {best.map((c) => (
              <Callout key={c.id} variant="good">
                <b>Scale {c.name}</b> — {c.reasons.join('; ')}
              </Callout>
            ))}
            {worst.map((c) => (
              <Callout key={c.id} variant="bad">
                <b>Cut / restructure {c.name}</b> — {c.reasons.join('; ')}
                {c.bottleneck ? `; bottleneck: ${c.bottleneck.stage}` : ''}
              </Callout>
            ))}
            {P.visitors.projected < P.visitors.goal ? (
              <Callout variant="bad">
                Projected visitors {fmt(P.visitors.projected)} miss the goal by{' '}
                {fmt(P.visitors.goal - P.visitors.projected)}.
              </Callout>
            ) : (
              <Callout variant="good">Projected visitors meet the goal.</Callout>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Rules come from Settings thresholds (scale ≤ {state.settings.scaleCPV}× blended CPV,
            cut ≥ {state.settings.cutCPV}× or opt-out ≥ {pct(state.settings.optoutCut)}).
          </p>
        </Card>

        <Card title={`Cost per ${post ? 'verified' : 'projected'} visitor by campaign`}>
          <HorizontalBarList
            rows={snap.campaigns.map((c) => ({
              name: c.name,
              value: post ? c.cost_per_visitor : c.projected_cost_per_visitor,
              color:
                c.recommendation === 'SCALE'
                  ? '#059669'
                  : c.recommendation === 'CUT'
                    ? '#dc2626'
                    : '#d97706',
            }))}
            formatValue={inr}
          />
        </Card>
      </div>
    </div>
  );
};
