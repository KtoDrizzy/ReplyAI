import { useState } from 'react';
import { listFavoriteReplies, saveFavoriteReply, deleteFavoriteReply } from '../lib/reply-favorites';
import { saveReplyFeedback, type ReplyFeedbackRating } from '../lib/feedback';
import { shareText } from '../lib/browser-capabilities';

interface Props {
  replies: string[];
  originalMessage: string;
  conversationContext: string;
  styleExamples: string;
  tone: string;
  intent: string;
  userId: string;
}

type Direction = 'shorter' | 'friendlier' | 'confident' | 'natural';

const DIRECTIONS: { id: Direction; label: string }[] = [
  { id: 'shorter', label: 'Shorter' },
  { id: 'friendlier', label: 'Friendlier' },
  { id: 'confident', label: 'More confident' },
  { id: 'natural', label: 'More natural' },
];

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const ReplyCard = ({
  reply,
  index,
  originalMessage,
  conversationContext,
  styleExamples,
  userId,
  tone,
  intent,
}: {
  reply: string;
  index: number;
  originalMessage: string;
  conversationContext: string;
  styleExamples: string;
  userId: string;
  tone: string;
  intent: string;
}) => {
  const [copied, setCopied] = useState(false);
  const [refining, setRefining] = useState<Direction | null>(null);
  const [current, setCurrent] = useState(reply);
  const [error, setError] = useState('');
  const [showActions, setShowActions] = useState(false);
  const [isSaved, setIsSaved] = useState(() => listFavoriteReplies(userId).some((item) => item.text === reply));
  const [feedbackSent, setFeedbackSent] = useState(false);

  const toggleSaved = () => {
    const existing = listFavoriteReplies(userId).find((item) => item.text === current);
    if (existing) {
      deleteFavoriteReply(userId, existing.id);
      setIsSaved(false);
      return;
    }
    try {
      saveFavoriteReply(userId, { text: current, tone, intent });
      setIsSaved(true);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this reply.');
    }
  };

  const handleShare = async () => {
    const shareAvailable = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
    const shared = await shareText(current, 'ReplyAI suggestion');
    if (!shared && !shareAvailable) await handleCopy();
  };

  const sendFeedback = (rating: ReplyFeedbackRating) => {
    const saved = saveReplyFeedback(userId, { rating, reasons: [], tone, intent });
    if (saved) setFeedbackSent(true);
    else setError('Could not save feedback on this device.');
  };

  const handleCopy = async () => {
    const ok = await copyText(current);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } else {
      setError("Couldn't copy automatically — press and hold the reply to copy it manually.");
    }
  };

  const handleRefine = async (direction: Direction) => {
    if (refining) return;
    setError('');
    setRefining(direction);
    try {
      const { supabase, FUNCTIONS_URL } = await import('../lib/supabase');
      const { data: sessionData } = await supabase.auth.getSession();

      const prompt = [
        `The user received this message: "${originalMessage}"`,
        conversationContext ? `Context: ${conversationContext}` : '',
        `The user has this draft reply: "${current}"`,
        `Rewrite the draft reply so it is more ${direction}, keeping the same meaning.`,
        'Return only the rewritten replies.',
      ]
        .filter(Boolean)
        .join('\n');

      const res = await fetch(FUNCTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionData.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          message: prompt,
          tone: direction === 'confident' ? 'Confident' : direction === 'friendlier' ? 'Supportive' : 'Casual',
          conversationContext,
          styleExamples,
          count: 3,
        }),
      });

      let data: unknown = null;
      try {
        data = await res.json();
      } catch {
        // non-JSON error body
      }

      if (!res.ok) {
        const errMsg =
          data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
            ? (data as { error: string }).error
            : `Refining failed (error ${res.status}).`;
        throw new Error(errMsg);
      }

      const replies = (data as { replies?: unknown })?.replies;
      if (!Array.isArray(replies) || typeof replies[0] !== 'string') {
        throw new Error('The AI returned an unexpected response. Please try again.');
      }
      setCurrent(replies[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't refine this reply. Please try again.");
    } finally {
      setRefining(null);
    }
  };

  return (
    <li
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 animate-fade-up"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <p className="text-[15px] leading-relaxed">{current}</p>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className={`h-9 px-4 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
            copied
              ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-400'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="h-9 px-3 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300"
        >
          Share
        </button>
        <button
          type="button"
          onClick={toggleSaved}
          className="h-9 px-3 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300"
        >
          {isSaved ? 'Saved ★' : 'Save ☆'}
        </button>
        <button
          type="button"
          onClick={() => setShowActions((v) => !v)}
          className="h-9 px-3 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {showActions ? 'Less −' : 'Adjust…'}
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2 flex-wrap">
        {feedbackSent ? (
          <span role="status" className="text-xs text-slate-400">Thanks for the feedback.</span>
        ) : (
          <>
            <span className="text-xs text-slate-400">Was this helpful?</span>
            <button type="button" onClick={() => sendFeedback('helpful')} className="text-xs px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700">Yes</button>
            <button type="button" onClick={() => sendFeedback('not-helpful')} className="text-xs px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700">Not quite</button>
          </>
        )}
      </div>

      {showActions && (
        <div className="mt-2 flex gap-2 flex-wrap animate-fade-up">
          {DIRECTIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => void handleRefine(d.id)}
              disabled={refining !== null}
              className="h-8 px-3 rounded-full text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {refining === d.id && <span className="h-3 w-3 rounded-full border-2 border-slate-400 border-t-transparent animate-spin" />}
              {d.label}
            </button>
          ))}
        </div>
      )}
    </li>
  );
};

export const ReplyList = (props: Props) => (
  <section aria-label="Generated replies">
    <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">
      Suggested replies
    </h2>
    <ul className="space-y-3">
      {props.replies.map((reply, i) => (
        <ReplyCard
          key={`${reply}-${i}`}
          reply={reply}
          index={i}
          originalMessage={props.originalMessage}
          conversationContext={props.conversationContext}
          styleExamples={props.styleExamples}
          userId={props.userId}
          tone={props.tone}
          intent={props.intent}
        />
      ))}
    </ul>
    <p className="mt-4 text-xs text-slate-400 text-center">
      Long-press a reply to paste it into Messages, or tap Copy first.
    </p>
  </section>
);
