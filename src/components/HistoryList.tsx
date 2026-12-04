import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { HistoryEntry } from '../lib/api';

interface Props {
  onReopen: (entry: {
    original_message: string;
    conversation_context: string | null;
    style_examples: string | null;
    tone: string;
    replies: string[];
  }) => void;
}

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export const HistoryList = ({ onReopen }: Props) => {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    const { data, error } = await supabase
      .from('reply_history')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      setError("Couldn't load your history. Pull to refresh or try again later.");
    } else if (data) {
      setEntries(
        data.map((row) => ({
          id: row.id as string,
          original_message: row.original_message as string,
          conversation_context: (row.conversation_context as string | null) ?? null,
          style_examples: (row.style_examples as string | null) ?? null,
          tone: row.tone as string,
          replies: Array.isArray(row.replies) ? (row.replies as string[]) : [],
          created_at: row.created_at as string,
        })),
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setConfirmingDelete(null);
    const { error } = await supabase.from('reply_history').delete().eq('id', id);
    if (error) {
      setError("Couldn't delete that entry. Please try again.");
      void load();
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-red-50 dark:bg-red-950/50 p-5 text-sm text-red-600 dark:text-red-400">
        {error}
        <button type="button" onClick={() => void load()} className="block mt-2 font-medium underline">
          Try again
        </button>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
        <p className="text-4xl mb-3" aria-hidden="true">💬</p>
        <p className="font-semibold">No history yet</p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Replies you generate will be saved here, private to your account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-fade-up">
      <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
        Your past replies
      </h2>
      {entries.map((entry) => (
        <article
          key={entry.id}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                “{entry.original_message}”
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {entry.tone} · {timeAgo(entry.created_at)} · {entry.replies.length} replies
              </p>
            </div>
            {confirmingDelete === entry.id ? (
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDelete(entry.id)}
                  className="h-8 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(null)}
                  className="h-8 px-3 rounded-lg text-xs font-medium text-slate-500"
                >
                  Keep
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(entry.id)}
                aria-label="Delete this entry"
                className="h-8 w-8 shrink-0 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
              >
                ✕
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {entry.replies.slice(0, 2).map((r, i) => (
              <span
                key={i}
                className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 max-w-full truncate"
              >
                {r}
              </span>
            ))}
            {entry.replies.length > 2 && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                +{entry.replies.length - 2} more
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onReopen(entry)}
            className="mt-3 text-sm font-semibold text-blue-600 dark:text-blue-400"
          >
            Open these replies →
          </button>
        </article>
      ))}
    </div>
  );
};
