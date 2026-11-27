import type { AIConfig, AppState, ChatMessage, PendingProposal, ToolTraceItem } from '../engine/types';
import { buildSystemPrompt } from './systemPrompt';
import { executeTool, TOOLS } from './tools';

export interface ClaudeSampleWindow extends Window {
  claude?: {
    use: (cap: string) => Promise<
      (
        input: string,
        opts: { tools: unknown[]; cache: boolean; modelTier: string }
      ) => Promise<{ text?: string }>
    >;
  };
}

let geminiAuthMode: 'auto' | 'header' | 'query' = 'auto';

export interface AnalystTurnResult {
  text: string;
  traces: ToolTraceItem[];
  proposals: PendingProposal[];
}

export async function runAnalystTurn(params: {
  history: Pick<ChatMessage, 'role' | 'text'>[];
  state: AppState;
  claudeSampleFn: Awaited<ReturnType<NonNullable<ClaudeSampleWindow['claude']>['use']>> | null;
  signal?: AbortSignal;
  onTrace?: (trace: ToolTraceItem) => void;
}): Promise<AnalystTurnResult> {
  const { history, state, claudeSampleFn, signal, onTrace } = params;
  const traces: ToolTraceItem[] = [];
  const proposals: PendingProposal[] = [];

  const runTool = (name: string, args: Record<string, unknown> | undefined) => {
    const trace: ToolTraceItem = { name, args: args || {} };
    traces.push(trace);
    onTrace?.(trace);
    return executeTool(name, args, state, (p) => proposals.push(p));
  };

  const activeProvider = resolveProvider(state.ai, claudeSampleFn);
  const sys = buildSystemPrompt(state.asOf);

  // If no client key is set and not inside claude.ai, try the same-origin /api/chat proxy (Vercel/Netlify).
  if (!activeProvider) {
    const text = await callGeminiProxy(history, state.ai, sys, runTool, signal);
    return { text, traces, proposals };
  }

  if (activeProvider === 'gemini') {
    const text = await callGemini(history, state.ai, sys, runTool, signal);
    return { text, traces, proposals };
  }
  if (activeProvider === 'openai') {
    const text = await callOpenAI(history, state.ai, sys, runTool, signal);
    return { text, traces, proposals };
  }
  if (claudeSampleFn) {
    const text = await callClaude(history, sys, claudeSampleFn, runTool);
    return { text, traces, proposals };
  }

  throw new Error('No AI provider available.');
}

export function resolveProvider(
  ai: AIConfig,
  claudeSampleFn: unknown | null
): 'gemini' | 'openai' | 'claude' | null {
  if (ai.key?.trim() && (ai.provider === 'gemini' || ai.provider === 'openai')) {
    return ai.provider;
  }
  if (claudeSampleFn) return 'claude';
  return null;
}

async function callGeminiProxy(
  hist: Pick<ChatMessage, 'role' | 'text'>[],
  ai: AIConfig,
  sys: string,
  runTool: (name: string, args: Record<string, unknown> | undefined) => unknown,
  signal?: AbortSignal
): Promise<string> {
  const decls = TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }));
  const contents: unknown[] = hist.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));
  const models = [
    ...new Set([ai.model || 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-2.5-flash']),
  ];
  let mi = 0;

  for (let step = 0; step < 10; step++) {
    const geminiBody = {
      systemInstruction: { parts: [{ text: sys }] },
      contents,
      tools: [{ functionDeclarations: decls }],
      generationConfig: { temperature: 0.2 },
    };

    let res: Response;
    while (true) {
      res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'gemini', model: models[mi], body: geminiBody }),
        signal,
      });
      if (res.status === 404 && mi < models.length - 1) {
        mi++;
        continue;
      }
      break;
    }

    if (res.status === 501 || res.status === 404) {
      throw new Error(
        'No AI key configured. Either set GEMINI_API_KEY in your hosting environment variables, or paste your own key in AI settings.'
      );
    }
    if (!res.ok) {
      throw new Error(`Proxy ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }

    const j = (await res.json()) as {
      candidates?: {
        content?: {
          parts?: { text?: string; functionCall?: { name: string; args?: Record<string, unknown> } }[];
        };
      }[];
    };
    const cand = j.candidates?.[0];
    if (!cand?.content) throw new Error('Empty response: ' + JSON.stringify(j).slice(0, 200));
    contents.push(cand.content);
    const parts = cand.content.parts || [];
    const calls = parts.filter((p) => p.functionCall);
    if (!calls.length) return parts.map((p) => p.text || '').join('').trim();

    const out = calls.map((c) => ({
      functionResponse: {
        name: c.functionCall!.name,
        response: { result: runTool(c.functionCall!.name, c.functionCall!.args) },
      },
    }));
    contents.push({ role: 'user', parts: out });
  }

  return 'Stopped after too many tool steps.';
}

async function callGemini(
  hist: Pick<ChatMessage, 'role' | 'text'>[],
  ai: AIConfig,
  sys: string,
  runTool: (name: string, args: Record<string, unknown> | undefined) => unknown,
  signal?: AbortSignal
): Promise<string> {
  const decls = TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }));
  const contents: unknown[] = hist.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));
  const models = [
    ...new Set([ai.model || 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-2.5-flash']),
  ];
  let mi = 0;

  for (let step = 0; step < 10; step++) {
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents,
      tools: [{ functionDeclarations: decls }],
      generationConfig: { temperature: 0.2 },
    });

    let res: Response | undefined;
    while (true) {
      const base = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(models[mi])}:generateContent`;
      if (geminiAuthMode !== 'query') {
        res = await fetch(base, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ai.key.trim() },
          body,
          signal,
        });
      }
      if (
        geminiAuthMode === 'query' ||
        (res && !res.ok && (res.status === 401 || res.status === 400) && geminiAuthMode === 'auto')
      ) {
        const r2 = await fetch(base + '?key=' + encodeURIComponent(ai.key.trim()), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          signal,
        });
        if (r2.ok) {
          geminiAuthMode = 'query';
          res = r2;
        } else if (geminiAuthMode === 'query') {
          res = r2;
        }
      } else if (res?.ok) {
        geminiAuthMode = 'header';
      }

      if (res && res.status === 404 && mi < models.length - 1) {
        mi++;
        continue;
      }
      break;
    }

    if (!res || !res.ok) {
      const txt = res ? (await res.text()).slice(0, 400) : 'No response';
      const status = res?.status ?? 0;
      const hint =
        status === 401 || status === 400
          ? '\n\nCheck AI settings: the key must be a Gemini API key from aistudio.google.com.'
          : status === 403
            ? "\n\nThe key's website restriction blocks this site — add this site URL in Google Cloud → Credentials."
            : '';
      throw new Error(`Gemini ${status}: ${txt}${hint}`);
    }

    const j = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string; functionCall?: { name: string; args?: Record<string, unknown> } }[] } }[];
    };
    const cand = j.candidates?.[0];
    if (!cand?.content) throw new Error('Empty response: ' + JSON.stringify(j).slice(0, 200));
    contents.push(cand.content);
    const parts = cand.content.parts || [];
    const calls = parts.filter((p) => p.functionCall);
    if (!calls.length) return parts.map((p) => p.text || '').join('').trim();

    const out = calls.map((c) => ({
      functionResponse: {
        name: c.functionCall!.name,
        response: { result: runTool(c.functionCall!.name, c.functionCall!.args) },
      },
    }));
    contents.push({ role: 'user', parts: out });
  }

  return 'Stopped after too many tool steps.';
}

async function callOpenAI(
  hist: Pick<ChatMessage, 'role' | 'text'>[],
  ai: AIConfig,
  sys: string,
  runTool: (name: string, args: Record<string, unknown> | undefined) => unknown,
  signal?: AbortSignal
): Promise<string> {
  const tools = TOOLS.map((t) => ({
    type: 'function',
    function: { name: t.name, description: t.description, parameters: t.parameters },
  }));
  const msgs: unknown[] = [{ role: 'system', content: sys }, ...hist.map((m) => ({ role: m.role, content: m.text }))];
  const url = (ai.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions';

  for (let step = 0; step < 10; step++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ai.key },
      body: JSON.stringify({ model: ai.model, messages: msgs, tools, temperature: 0.2 }),
      signal,
    });
    if (!res.ok) throw new Error('API ' + res.status + ': ' + (await res.text()).slice(0, 300));
    const j = (await res.json()) as {
      choices: { message: { content?: string; tool_calls?: { id: string; function: { name: string; arguments?: string } }[] } }[];
    };
    const m = j.choices[0].message;
    msgs.push(m);
    if (!m.tool_calls?.length) return (m.content || '').trim();
    for (const tc of m.tool_calls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.function.arguments || '{}');
      } catch {
        // ignore parse error and pass empty args
      }
      msgs.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: JSON.stringify(runTool(tc.function.name, args)),
      });
    }
  }
  return 'Stopped after too many tool steps.';
}

async function callClaude(
  hist: Pick<ChatMessage, 'role' | 'text'>[],
  sys: string,
  sampleFn: NonNullable<Awaited<ReturnType<NonNullable<ClaudeSampleWindow['claude']>['use']>>>,
  runTool: (name: string, args: Record<string, unknown> | undefined) => unknown
): Promise<string> {
  const transcript = hist
    .slice(0, -1)
    .map((m) => (m.role === 'user' ? 'USER: ' : 'ASSISTANT: ') + m.text)
    .join('\n\n');
  const input =
    sys +
    (transcript ? '\n\nCONVERSATION SO FAR:\n' + transcript : '') +
    '\n\nUSER (answer this, using tools): ' +
    hist[hist.length - 1].text;
  const tools = TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.parameters,
    execute: async (args: Record<string, unknown>) => runTool(t.name, args),
  }));
  const r = await sampleFn(input, { tools, cache: false, modelTier: 'default' });
  return (r.text || '').trim();
}
