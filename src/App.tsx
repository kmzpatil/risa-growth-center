import React, { useState } from 'react';
import { MessageSquare, Settings2 } from 'lucide-react';
import { GrowthProvider, useGrowthStore } from './state/useGrowthStore';
import { Tag } from './components/ui/Primitives';
import { ChatPanel } from './components/chat/ChatPanel';
import { AISettingsModal } from './components/chat/AISettingsModal';
import { OverviewView } from './views/OverviewView';
import { CampaignsView } from './views/CampaignsView';
import { DiagnoseView } from './views/DiagnoseView';
import { DecideView } from './views/DecideView';
import { ExperimentsView } from './views/ExperimentsView';
import { Plan2026View } from './views/Plan2026View';
import { TasksView } from './views/TasksView';
import { DataSettingsView } from './views/DataSettingsView';

const TABS = [
  ['overview', 'Overview'],
  ['campaigns', 'Campaigns'],
  ['diagnose', 'Diagnose'],
  ['decide', 'Decide'],
  ['experiments', 'Experiments'],
  ['plan', '2026 Plan'],
  ['tasks', 'Tasks'],
  ['data', 'Data & Settings'],
] as const;

type TabKey = (typeof TABS)[number][0];

const GrowthShell: React.FC = () => {
  const { state, snap, setAsOf } = useGrowthStore();
  const [tab, setTab] = useState<TabKey>('overview');
  const [chatOpen, setChatOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50">
      {/* Top Header */}
      <header className="bg-slate-950 text-white px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight">
              CampusFest Growth Center
            </h1>
            <p className="truncate text-xs text-slate-400">
              Attendee growth, campaign analytics, and AI analyst
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <span>Data as of</span>
              <input
                type="date"
                min="2025-01-15"
                max="2025-04-20"
                value={state.asOf}
                onChange={(e) => setAsOf(e.target.value)}
                className="min-h-9 rounded-lg bg-slate-900 px-2.5 text-xs text-white border border-slate-700 focus:border-blue-500 focus:outline-none"
              />
            </label>

            <Tag tone="STOPPED" className="hidden sm:inline-flex">
              {snap.phase} · {snap.pacing.target_version}
            </Tag>

            <button
              type="button"
              onClick={() => setAiSettingsOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>AI settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Navigation Tabs */}
      <nav
        aria-label="Dashboard sections"
        className="thin-scroll sticky top-0 z-20 flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 sm:px-6"
      >
        {TABS.map(([k, label]) => {
          const active = tab === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`shrink-0 border-b-2 px-3 py-3 text-xs sm:text-sm font-medium transition-colors ${
                active
                  ? 'border-blue-600 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>

      {/* Main Content + Docked Desktop Chat */}
      <div className="flex flex-1 items-start">
        <main className="min-w-0 flex-1 p-3.5 sm:p-5 lg:p-6 pb-24 lg:pb-8">
          {tab === 'overview' && <OverviewView />}
          {tab === 'campaigns' && <CampaignsView />}
          {tab === 'diagnose' && <DiagnoseView />}
          {tab === 'decide' && <DecideView />}
          {tab === 'experiments' && <ExperimentsView />}
          {tab === 'plan' && <Plan2026View />}
          {tab === 'tasks' && <TasksView />}
          {tab === 'data' && <DataSettingsView />}
        </main>

        <ChatPanel
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          onOpenSettings={() => setAiSettingsOpen(true)}
        />
      </div>

      {/* Floating Analyst Button */}
      {!chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-20 inline-flex min-h-12 items-center gap-2 rounded-full bg-blue-600 px-4 text-sm font-semibold text-white shadow-lg hover:bg-blue-700 active:scale-[0.98] transition-transform"
        >
          <MessageSquare className="h-4 w-4" />
          <span>AI Growth Analyst</span>
        </button>
      )}

      <AISettingsModal open={aiSettingsOpen} onClose={() => setAiSettingsOpen(false)} />
    </div>
  );
};

export const App: React.FC = () => (
  <GrowthProvider>
    <GrowthShell />
  </GrowthProvider>
);

export default App;
