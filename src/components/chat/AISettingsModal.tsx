import React, { useState } from 'react';
import { ModalSheet } from '../ui/Primitives';
import { useGrowthStore } from '../../state/useGrowthStore';
import type { AIProvider } from '../../engine/types';

export const AISettingsModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { state, setAIConfig } = useGrowthStore();
  const [provider, setProvider] = useState<AIProvider>(state.ai.provider);
  const [key, setKey] = useState(state.ai.key || '');
  const [model, setModel] = useState(state.ai.model || 'gemini-3.5-flash');
  const [baseUrl, setBaseUrl] = useState(state.ai.baseUrl || '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setAIConfig({
      provider,
      key: key.trim(),
      model: model.trim() || 'gemini-3.5-flash',
      baseUrl: baseUrl.trim(),
    });
    onClose();
  };

  return (
    <ModalSheet open={open} onClose={onClose} title="AI analyst connection">
      <form onSubmit={handleSave} className="space-y-3">
        <p className="text-xs leading-relaxed text-slate-500">
          Inside claude.ai the analyst uses Claude automatically. Elsewhere, paste a free Gemini key
          from Google AI Studio (or any OpenAI-compatible key). Your key stays in this browser.
        </p>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Provider</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as AIProvider)}
            className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="gemini">Google Gemini</option>
            <option value="openai">OpenAI-compatible (OpenAI, Groq, OpenRouter…)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">API key</label>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Paste API key…"
            className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Model</label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        {provider === 'openai' && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Base URL (OpenAI-compatible only)
            </label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.openai.com/v1"
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
