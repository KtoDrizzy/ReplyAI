import { useEffect, useState } from 'react';
import { deleteFavoriteReply, listFavoriteReplies, type ReplyFavorite } from '../lib/reply-favorites';
import { shareText } from '../lib/browser-capabilities';

interface Props {
  userId: string;
}

export const SavedReplies = ({ userId }: Props) => {
  const [items, setItems] = useState<ReplyFavorite[]>([]);

  const refresh = () => setItems(listFavoriteReplies(userId));

  useEffect(() => {
    refresh();
  }, [userId]);

  const copy = async (text: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      window.prompt('Copy your saved reply:', text);
    }
  };

  const share = async (text: string) => {
    const shareAvailable = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
    const shared = await shareText(text, 'ReplyAI saved reply');
    if (!shared && !shareAvailable) await copy(text);
  };

  const remove = (id: string) => {
    deleteFavoriteReply(userId, id);
    refresh();
  };

  return (
    <section className="space-y-3 animate-fade-up">
      <div>
        <h2 className="text-xl font-bold">Saved replies</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Keep replies you want to reuse. These are saved only on this device.
        </p>
      </div>
      {items.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
          <p className="text-4xl mb-3" aria-hidden="true">☆</p>
          <p className="font-semibold">No saved replies yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tap Save on any generated reply to keep it here.
          </p>
        </div>
      ) : (
        items.map((item) => (
          <article key={item.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{item.text}</p>
            <p className="mt-2 text-xs text-slate-400">
              {[item.tone, item.intent].filter(Boolean).join(' · ') || 'Saved reply'}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void copy(item.text)} className="h-9 px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold">
                Copy
              </button>
              <button type="button" onClick={() => void share(item.text)} className="h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold">
                Share
              </button>
              <button type="button" onClick={() => remove(item.id)} className="h-9 px-4 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">
                Remove
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );
};
