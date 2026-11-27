import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { campById, OWNERS } from '../engine/dataset';
import { fmt, inr, pct } from '../engine/format';
import { weekly } from '../engine/snapshot';
import { useGrowthStore } from '../state/useGrowthStore';
import { WeeklyTrendChart } from '../components/charts/Charts';
import { Card, ModalSheet, Tag } from '../components/ui/Primitives';
import type { CampaignStatus } from '../engine/types';

export const CampaignsView: React.FC = () => {
  const { state, snap, saveCampaign } = useGrowthStore();
  const post = snap.phase === 'post-event';
  const [drillId, setDrillId] = useState(snap.campaigns[0]?.id || 'C01');
  const [modalCampId, setModalCampId] = useState<string | null | undefined>(undefined);

  const drillCamp = snap.campaigns.find((c) => c.id === drillId) || snap.campaigns[0];
  const drillWeekly = useMemo(
    () => (drillCamp && !drillCamp.isNew ? weekly(state, drillCamp.id) : []),
    [state, drillCamp]
  );

  return (
    <div className="space-y-4">
      <Card
        title="Campaign performance & management"
        action={
          <button
            type="button"
            onClick={() => setModalCampId(null)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" /> New campaign
          </button>
        }
      >
        {/* Mobile stacked list (flat rows, no nested card borders) */}
        <div className="divide-y divide-slate-100 md:hidden">
          {snap.campaigns.map((c) => (
            <div key={c.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    {c.id} · {c.owner} · {c.status}
                  </div>
                </div>
                <Tag tone={c.recommendation} title={c.reasons.join('; ')} />
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-slate-400">Spend</div>
                  <div className="font-medium tabular-nums">{inr(c.spend)}</div>
                </div>
                <div>
                  <div className="text-slate-400">{post ? 'Visitors' : 'Proj. vis'}</div>
                  <div className="font-medium tabular-nums">{fmt(c.projected_visitors)}</div>
                </div>
                <div>
                  <div className="text-slate-400">{post ? '₹/visitor' : 'Proj. CPV'}</div>
                  <div className="font-medium tabular-nums">
                    {inr(post ? c.cost_per_visitor : c.projected_cost_per_visitor)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Leads</div>
                  <div className="font-medium tabular-nums">{fmt(c.leads)}</div>
                </div>
                <div>
                  <div className="text-slate-400">Regs</div>
                  <div className="font-medium tabular-nums">{fmt(c.regs)}</div>
                </div>
                <div>
                  <div className="text-slate-400">Opt-out</div>
                  <div className="font-medium tabular-nums">{pct(c.optout_rate)}</div>
                </div>
              </div>

              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDrillId(c.id)}
                  className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700"
                >
                  Trend
                </button>
                <button
                  type="button"
                  onClick={() => setModalCampId(c.id)}
                  className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700"
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop sticky-column table */}
        <div className="thin-scroll hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-right text-xs font-semibold text-slate-500">
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left">Campaign</th>
                <th className="px-2.5 py-2">Status</th>
                <th className="px-2.5 py-2 text-left">Owner</th>
                <th className="px-2.5 py-2">Budget</th>
                <th className="px-2.5 py-2">Spend</th>
                <th className="px-2.5 py-2">% used</th>
                <th className="px-2.5 py-2">Leads</th>
                <th className="px-2.5 py-2">CPL</th>
                <th className="px-2.5 py-2">Regs</th>
                <th className="px-2.5 py-2">Lead→Reg</th>
                <th className="px-2.5 py-2">Confirmed</th>
                <th className="px-2.5 py-2">Cancel %</th>
                <th className="px-2.5 py-2">{post ? 'Visitors' : 'Proj. vis'}</th>
                <th className="px-2.5 py-2">Reg→Visit</th>
                <th className="px-2.5 py-2">{post ? '₹/visitor' : 'Proj. CPV'}</th>
                <th className="px-2.5 py-2">Opt-out %</th>
                <th className="px-2.5 py-2">Call</th>
                <th className="px-2.5 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {snap.campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80">
                  <td className="sticky left-0 z-10 bg-white px-3 py-2 text-left">
                    <div className="font-semibold text-slate-900">{c.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {c.id} · {c.channel}
                    </div>
                  </td>
                  <td className="px-2.5 py-2">{c.status}</td>
                  <td className="px-2.5 py-2 text-left whitespace-nowrap">{c.owner}</td>
                  <td className="px-2.5 py-2">{inr(c.budget)}</td>
                  <td className="px-2.5 py-2">{inr(c.spend)}</td>
                  <td className="px-2.5 py-2">{pct(c.budget_used)}</td>
                  <td className="px-2.5 py-2">{fmt(c.leads)}</td>
                  <td className="px-2.5 py-2">{inr(c.cpl)}</td>
                  <td className="px-2.5 py-2">{fmt(c.regs)}</td>
                  <td className="px-2.5 py-2">{pct(c.lead_to_reg)}</td>
                  <td className="px-2.5 py-2">{fmt(c.confirmed)}</td>
                  <td className="px-2.5 py-2">{pct(c.cancel_rate)}</td>
                  <td className="px-2.5 py-2">{fmt(c.projected_visitors)}</td>
                  <td className="px-2.5 py-2">{pct(c.reg_to_visit)}</td>
                  <td className="px-2.5 py-2 font-medium">
                    {inr(post ? c.cost_per_visitor : c.projected_cost_per_visitor)}
                  </td>
                  <td className="px-2.5 py-2">{pct(c.optout_rate)}</td>
                  <td className="px-2.5 py-2">
                    <Tag tone={c.recommendation} title={c.reasons.join('; ')} />
                  </td>
                  <td className="px-2.5 py-2">
                    <button
                      type="button"
                      onClick={() => setModalCampId(c.id)}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-100"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-semibold">
                <td className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left">Total</td>
                <td colSpan={2} />
                <td className="px-2.5 py-2">{inr(snap.totals.budget)}</td>
                <td className="px-2.5 py-2">{inr(snap.totals.spend)}</td>
                <td />
                <td className="px-2.5 py-2">{fmt(snap.totals.leads)}</td>
                <td className="px-2.5 py-2">{inr(snap.totals.cpl)}</td>
                <td className="px-2.5 py-2">{fmt(snap.totals.regs)}</td>
                <td className="px-2.5 py-2">{pct(snap.totals.lead_to_reg)}</td>
                <td className="px-2.5 py-2">{fmt(snap.totals.confirmed)}</td>
                <td />
                <td className="px-2.5 py-2">{fmt(snap.totals.projected_visitors)}</td>
                <td className="px-2.5 py-2">{pct(snap.totals.reg_to_visit)}</td>
                <td className="px-2.5 py-2">{inr(snap.totals.blended_cpv)}</td>
                <td colSpan={3} />
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Leads = identified external people by fixed first-touch campaign. Registrations/visitors use
          the campaign recorded on the registration/check-in. Walk-ins ({fmt(snap.totals.walkin_visitors)}
          ) are unattributed.
        </p>
      </Card>

      <Card
        title="Campaign drill-down"
        action={
          <select
            value={drillId}
            onChange={(e) => setDrillId(e.target.value)}
            className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            {snap.campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        }
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <WeeklyTrendChart
            data={drillWeekly}
            series={[
              { key: 'leads', label: 'Leads', color: '#2563eb' },
              { key: 'registrations', label: 'Registrations', color: '#059669' },
              { key: 'cancellations', label: 'Cancellations', color: '#dc2626' },
            ]}
          />
          <WeeklyTrendChart
            data={drillWeekly}
            series={[{ key: 'spend', label: 'Weekly Spend (₹)', color: '#dc2626' }]}
          />
        </div>
        {drillCamp && (
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            <b>Bottleneck:</b>{' '}
            {drillCamp.bottleneck
              ? `${drillCamp.bottleneck.stage} — ${pct(drillCamp.bottleneck.campaign_value)} vs portfolio ${pct(drillCamp.bottleneck.portfolio_value)}`
              : 'none material vs portfolio'}
            . <b>Tasks:</b>{' '}
            {state.tasks
              .filter((t) => t.camp === drillCamp.id)
              .map((t) => `${t.title} [${t.status}]`)
              .join('; ') || 'none'}
            .
          </p>
        )}
      </Card>

      {modalCampId !== undefined && (
        <CampaignFormModal
          campId={modalCampId}
          onClose={() => setModalCampId(undefined)}
          onSave={(data) => {
            saveCampaign(modalCampId, data);
            setModalCampId(undefined);
          }}
        />
      )}
    </div>
  );
};

const CampaignFormModal: React.FC<{
  campId: string | null;
  onClose: () => void;
  onSave: (data: {
    name?: string;
    channel?: string;
    owner: string;
    budget: number;
    status: CampaignStatus;
    notes: string;
  }) => void;
}> = ({ campId, onClose, onSave }) => {
  const { state } = useGrowthStore();
  const existing = campId ? campById(state, campId) : null;
  const [name, setName] = useState(existing?.name || '');
  const [channel, setChannel] = useState(existing?.channel || '');
  const [owner, setOwner] = useState(existing?.owner || OWNERS[0]);
  const [budget, setBudget] = useState(String(existing?.budget || 0));
  const [status, setStatus] = useState<CampaignStatus>(existing?.status || 'active');
  const [notes, setNotes] = useState(existing?.notes || '');

  const owners = [...new Set([...OWNERS, owner].filter(Boolean))];

  return (
    <ModalSheet open onClose={onClose} title={campId ? `Edit ${existing?.name}` : 'New campaign'}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!campId && !name.trim()) return;
          onSave({
            name: campId ? undefined : name.trim(),
            channel: campId ? undefined : channel.trim() || 'other',
            owner,
            budget: Number(budget) || 0,
            status,
            notes,
          });
        }}
      >
        {!campId && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Channel</label>
              <input
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                placeholder="e.g. whatsapp_groups"
                className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
          </>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Owner</label>
          <select
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            {owners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Planned budget (₹)</label>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CampaignStatus)}
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="active">active</option>
              <option value="paused">paused</option>
              <option value="stopped">stopped</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-slate-200 p-3 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg border border-slate-200 px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-11 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
