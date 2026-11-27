import React, { useEffect, useRef, useState } from 'react';
import { Bot, Check, CheckCircle2, ChevronDown, ChevronRight, Send, Settings2, Sparkles, Square, Trash2, Wrench, X, XCircle } from 'lucide-react';
import { resolveProvider, runAnalystTurn, type ClaudeSampleWindow } from '../../ai/providers';
import { useGrowthStore } from '../../state/useGrowthStore';
import type { ChatMessage, PendingProposal, ToolTraceItem } from '../../engine/types';

const CHIPS = [
  'Are we on track for the visitor goal?',
  'Which campaign should we cut, and why?',
  'How many people downloaded the brochure but never registered?',
  'Manual vs scanner check-ins on day 2?',
  'Which bets should we scale right now?',
  'If college partnerships only hit 70% show-up, does the 2026 base still hold?',
  'Move ₹20k from Paid Social to College Partnerships — impact?',
  'Which colleges sent the most attendees?',
];

const CHAT_LS_KEY = 'campusfest_growth_chat_v1';

const ToolTracePills: React.FC<{ traces: ToolTraceItem[] }> = ({ traces }) => {
  const [expanded, setExpanded] = useState(false);
  if (!traces.length) return null;

  return (
    <div className="mb-1.5">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
      >
        <Wrench className="h-3 w-3" />
        <span>
          {traces.length} tool call{traces.length > 1 ? 's' : ''}
        </span>
        {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
      </button>
      {expanded && (
        <div className="mt-1 space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono text-[11px] text-slate-600">
          {traces.map((t, i) => (
            <div key={i} className="break-all">
              <span className="font-semibold text-slate-800">{t.name}</span>(
              {Object.keys(t.args).length ? JSON.stringify(t.args) : ''})
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ProposalCard: React.FC<{
  proposal: PendingProposal;
  onConfirm: () => void;
  onReject: () => void;
}> = ({ proposal, onConfirm, onReject }) => {
  const desc =
    proposal.type === 'create_task'
      ? `Create task: “${proposal.title}”${proposal.campaign_name ? ` · ${proposal.campaign_name}` : ''}${proposal.owner ? ` · ${proposal.owner}` : ''}${proposal.due ? ` · due ${proposal.due}` : ''}`
      : proposal.type === 'update_task_status'
        ? `Set task ${proposal.task_id} → ${proposal.status}`
        : `Update ${proposal.campaign_name || proposal.campaign}: ${[
            proposal.status && `status ${proposal.status}`,
            proposal.budget != null && `budget ₹${proposal.budget}`,
            proposal.owner && `owner ${proposal.owner}`,
          ]
            .filter(Boolean)
            .join(', ')}`;

  return (
    <div className="mt-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-slate-800">
      <div className="flex items-start gap-1.5 font-semibold text-slate-900">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
        <span>Proposed action: {desc}</span>
      </div>
      {proposal.rationale && <div className="mt-1 text-slate-600">Why: {proposal.rationale}</div>}
      {proposal.resolution ? (
        <div className="mt-2 flex items-center gap-1.5 font-medium text-slate-800">
          {proposal.resolution === 'confirmed' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <XCircle className="h-4 w-4 text-rose-600" />
          )}
          <span>{proposal.resolutionMessage}</span>
        </div>
      ) : (
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Check className="h-3.5 w-3.5" /> Confirm
          </button>
          <button
            type="button"
            onClick={onReject}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reject
          </button>
        </div>
      )}
    </div>
  );
};

export const ChatPanel: React.FC<{
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}> = ({ open, onClose, onOpenSettings }) => {
  const { state, applyProposal } = useGrowthStore();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(CHAT_LS_KEY);
      return saved ? (JSON.parse(saved) as ChatMessage[]) : [];
    } catch {
      return [];
    }
  });
  const [proposals, setProposals] = useState<Record<string, PendingProposal>>({});
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [liveTraces, setLiveTraces] = useState<ToolTraceItem[]>([]);
  const [claudeFn, setClaudeFn] = useState<Awaited<
    ReturnType<NonNullable<ClaudeSampleWindow['claude']>['use']>
  > | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const w = window as ClaudeSampleWindow;
    if (w.claude?.use) {
      w.claude
        .use('sample')
        .then((fn) => setClaudeFn(() => fn))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_LS_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, liveTraces, busy, open]);

  const activeProvider = resolveProvider(state.ai, claudeFn);
  const statusText = activeProvider
    ? activeProvider === 'claude'
      ? 'Claude (claude.ai)'
      : activeProvider === 'gemini'
        ? `Gemini · ${state.ai.model}`
        : `OpenAI-compatible · ${state.ai.model}`
    : 'Server proxy (/api/chat) or add key';

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || busy) return;

    const userMsg: ChatMessage = {
      id: `U${Date.now()}`,
      role: 'user',
      text,
    };

    const nextHist = [...messages, userMsg].slice(-20);
    setMessages(nextHist);
    if (!overrideText) setInput('');
    setBusy(true);
    setLiveTraces([]);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const result = await runAnalystTurn({
        history: nextHist,
        state,
        claudeSampleFn: claudeFn,
        signal: ctrl.signal,
        onTrace: (t) => setLiveTraces((prev) => [...prev, t]),
      });

      if (result.proposals.length) {
        setProposals((prev) => {
          const copy = { ...prev };
          result.proposals.forEach((p) => {
            copy[p.id] = p;
          });
          return copy;
        });
      }

      setMessages((prev) => [
        ...prev.slice(-19),
        {
          id: `A${Date.now()}`,
          role: 'assistant',
          text: result.text || '(no answer)',
          traces: result.traces,
          proposalIds: result.proposals.map((p) => p.id),
        },
      ]);
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setMessages((prev) => [
          ...prev,
          { id: `A${Date.now()}`, role: 'assistant', text: 'Stopped.', isError: true },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `A${Date.now()}`,
            role: 'assistant',
            text: `⚠ ${(err as Error).message || String(err)}`,
            traces: liveTraces,
            isError: true,
          },
        ]);
      }
    } finally {
      setBusy(false);
      setLiveTraces([]);
      abortRef.current = null;
    }
  };

  const handleConfirm = (id: string) => {
    const p = proposals[id];
    if (!p || p.resolution) return;
    const res = applyProposal(p);
    setProposals((prev) => ({
      ...prev,
      [id]: { ...p, resolution: 'confirmed', resolutionMessage: res },
    }));
    setMessages((prev) => [
      ...prev.slice(-19),
      { id: `S${Date.now()}`, role: 'user', text: `[System: user CONFIRMED proposal. Result: ${res}]` },
    ]);
  };

  const handleReject = (id: string) => {
    const p = proposals[id];
    if (!p || p.resolution) return;
    setProposals((prev) => ({
      ...prev,
      [id]: { ...p, resolution: 'rejected', resolutionMessage: 'Rejected — nothing changed.' },
    }));
    setMessages((prev) => [
      ...prev.slice(-19),
      {
        id: `S${Date.now()}`,
        role: 'user',
        text: '[System: user REJECTED the proposed action; nothing changed.]',
      },
    ]);
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop for mobile & tablet overlay */}
      <div
        className="fixed inset-0 z-30 bg-slate-950/35 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="AI Growth Analyst"
        className="fixed inset-0 z-40 flex h-dvh w-full flex-col bg-white md:inset-y-0 md:left-auto md:right-0 md:w-[400px] md:border-l md:border-slate-200 md:shadow-2xl lg:sticky lg:top-0 lg:z-10 lg:shadow-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Bot className="h-4 w-4 text-blue-600" />
              <span>AI Growth Analyst</span>
            </div>
            <div className="truncate text-[11px] text-slate-500">{statusText}</div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenSettings}
              title="AI connection settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Settings2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setProposals({});
              }}
              title="Clear conversation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close analyst"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="thin-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          {!messages.length && (
            <div className="rounded-xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-700">
              Hi! I analyse the live campaign data in this app (including your edits). Ask me what’s
              working, why a target is at risk, where to move budget — or ask me to turn a
              recommendation into a task.
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              {m.role === 'assistant' && m.traces && m.traces.length > 0 && (
                <ToolTracePills traces={m.traces} />
              )}
              <div
                className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : m.isError
                      ? 'border border-rose-200 bg-rose-50 text-rose-800'
                      : 'bg-slate-100 text-slate-900'
                }`}
              >
                {m.text}
              </div>
              {m.proposalIds?.map((pid) => {
                const p = proposals[pid];
                if (!p) return null;
                return (
                  <div key={pid} className="w-full max-w-[92%]">
                    <ProposalCard
                      proposal={p}
                      onConfirm={() => handleConfirm(pid)}
                      onReject={() => handleReject(pid)}
                    />
                  </div>
                );
              })}
            </div>
          ))}

          {busy && (
            <div className="flex flex-col items-start">
              {liveTraces.length > 0 && <ToolTracePills traces={liveTraces} />}
              <div className="rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600">
                Analysing…
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="thin-scroll mb-2 flex gap-1.5 overflow-x-auto pb-1">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleSend(c)}
                disabled={busy}
                className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-50"
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={2}
              placeholder="Ask about campaigns, funnel, budget, tasks…"
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            {busy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                title="Stop"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white hover:bg-rose-700"
              >
                <Square className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={!input.trim()}
                title="Send"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            Answers use live app data via tools. Actions need your confirmation.
          </div>
        </div>
      </aside>
    </>
  );
};
