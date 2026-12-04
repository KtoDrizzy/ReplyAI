import { useEffect, useState } from 'react';
import { checkAiStatus } from '../lib/api';
import type { AiStatusResult } from '../lib/api';

const STYLES: Record<string, { dot: string; text: string; label: string }> = {
  connected: {
    dot: 'bg-green-500',
    text: 'text-green-700 dark:text-green-400',
    label: 'AI connected',
  },
  not_configured: {
    dot: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
    label: 'AI not set up yet',
  },
  key_rejected: {
    dot: 'bg-red-500',
    text: 'text-red-600 dark:text-red-400',
    label: 'AI key rejected',
  },
  provider_error: {
    dot: 'bg-red-500',
    text: 'text-red-600 dark:text-red-400',
    label: 'AI unavailable',
  },
  checking: {
    dot: 'bg-slate-400 animate-pulse',
    text: 'text-slate-500 dark:text-slate-400',
    label: 'Checking AI…',
  },
};

export const AiStatusBar = () => {
  const [result, setResult] = useState<AiStatusResult | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [checking, setChecking] = useState(true);

  const refresh = async () => {
    setChecking(true);
    setResult(await checkAiStatus());
    setChecking(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const style = STYLES[result?.status ?? 'checking'];

  return (
    <div className="mb-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between text-left"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${style.dot}`} />
          <span className={`text-sm font-medium truncate ${style.text}`}>{style.label}</span>
        </span>
        <span className="text-xs text-slate-400 shrink-0 ml-2" aria-hidden="true">
          {expanded ? 'Hide' : 'Details'}
        </span>
      </button>
      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {result?.message ?? 'Checking the AI connection…'}
          </p>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={checking}
            className="text-sm font-medium text-blue-600 dark:text-blue-400 disabled:opacity-50"
          >
            {checking ? 'Checking…' : 'Check again'}
          </button>
        </div>
      )}
    </div>
  );
};
