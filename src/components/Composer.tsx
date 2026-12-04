import { useEffect, useRef, useState } from 'react';
import { isVoiceInputSupported, startVoiceInput, type VoiceInputSession } from '../lib/voice-input';
import { REPLY_INTENTS, buildReplyIntentGuidance, type ReplyIntentId } from '../lib/reply-intents';
import { buildPersonalizationGuidance, loadPersonalization } from '../lib/replyai-personalization';
import { TONES, SAMPLE_MESSAGES } from '../lib/api';
import type { Tone, GenerateParams } from '../lib/api';
import { supabase } from '../lib/supabase';
import { Spinner } from './ui';
import type { ActiveContext } from '../App';

interface Props {
  styleExamples: string;
  onGenerated: (replies: string[], ctx: ActiveContext) => void;
  editing: ActiveContext | null;
  userId: string;
}

export const Composer = ({ styleExamples, onGenerated, editing, userId }: Props) => {
  const [message, setMessage] = useState(editing?.message ?? '');
  const [context, setContext] = useState(editing?.context ?? '');
  const [tone, setTone] = useState<Tone>((editing?.tone as Tone) ?? 'Casual');
  const [intent, setIntent] = useState<ReplyIntentId>((editing?.intent as ReplyIntentId) ?? 'natural');
  const [showAdvanced, setShowAdvanced] = useState(Boolean(editing?.context));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recording, setRecording] = useState(false);
  const voiceSession = useRef<VoiceInputSession | null>(null);
  const voiceBase = useRef('');
  const voiceCommitted = useRef('');

  useEffect(() => {
    if (!editing) return;
    setMessage(editing.message);
    setContext(editing.context);
    setTone((editing.tone as Tone) ?? 'Casual');
    setIntent((editing.intent as ReplyIntentId) ?? 'natural');
    setShowAdvanced(Boolean(editing.context));
  }, [editing?.message, editing?.context, editing?.tone, editing?.intent]);

  useEffect(() => () => {
    voiceSession.current?.cancel();
    voiceSession.current = null;
  }, []);

  const startVoice = () => {
    setError('');
    voiceBase.current = message.trim();
    voiceCommitted.current = '';
    try {
      voiceSession.current = startVoiceInput({
        onStart: () => setRecording(true),
        onText: (text, isFinal) => {
          if (isFinal) {
            voiceCommitted.current = [voiceCommitted.current, text].filter(Boolean).join(' ').trim();
          }
          const transcript = [voiceBase.current, voiceCommitted.current, isFinal ? '' : text]
            .filter(Boolean).join(' ').trim();
          setMessage(transcript.slice(0, 4000));
        },
        onEnd: () => {
          setRecording(false);
          voiceSession.current = null;
        },
        onError: (message) => {
          setError(message);
          setRecording(false);
          voiceSession.current = null;
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice typing is unavailable.');
    }
  };

  const stopVoice = () => voiceSession.current?.stop();

  const handleGenerate = async () => {
    setError('');
    if (!message.trim()) {
      setError('Paste the message you want to reply to first.');
      return;
    }
    if (busy) return;

    setBusy(true);
    try {
      const { FUNCTIONS_URL } = await import('../lib/supabase');
      const { data: sessionData } = await supabase.auth.getSession();

      const personalization = loadPersonalization(userId);
      const guidance = [
        `Requested response approach (user preference): ${buildReplyIntentGuidance(intent)}`,
        buildPersonalizationGuidance(personalization),
      ].join('\n\n');
      const availableContextLength = Math.max(0, 3000 - guidance.length - 2);
      const generationContext = [guidance, context.trim().slice(0, availableContextLength)]
        .filter(Boolean).join('\n\n').slice(0, 3000);

      const res = await fetch(FUNCTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionData.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          message: message.trim(),
          tone,
          conversationContext: generationContext,
          styleExamples: styleExamples.trim(),
          count: 5,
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
            : `Couldn't generate replies (error ${res.status}). Please try again.`;
        throw new Error(errMsg);
      }

      const replies = (data as { replies?: unknown })?.replies;
      if (!Array.isArray(replies) || replies.length === 0 || replies.some((r) => typeof r !== 'string')) {
        throw new Error('The AI returned an unexpected response. Please try again.');
      }

      const params: GenerateParams = {
        message: message.trim(),
        tone,
        conversationContext: context.trim(),
        styleExamples: styleExamples.trim(),
      };

      onGenerated(replies as string[], {
        message: params.message,
        tone,
        context: params.conversationContext,
        styleExamples: params.styleExamples,
        intent,
      });

      // Save to history (private to the signed-in user, enforced by the database).
      void supabase.from('reply_history').insert({
        original_message: params.message,
        conversation_context: params.conversationContext || null,
        style_examples: params.styleExamples || null,
        tone,
        replies: replies as string[],
      });
    } catch (err) {
      if (err instanceof TypeError) {
        setError("Couldn't reach the ReplyAI service. Check your internet connection and try again.");
      } else {
        setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg shadow-slate-200/50 dark:shadow-none p-5 animate-fade-up">
      <label htmlFor="incoming" className="block font-semibold mb-2">
        Message you received
      </label>
      <textarea
        id="incoming"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Paste the text you got here…"
        rows={3}
        maxLength={4000}
        className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
      />

      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-xs text-slate-400">Up to 4,000 characters</p>
        {isVoiceInputSupported() && (
          <button
            type="button"
            onClick={recording ? stopVoice : startVoice}
            aria-pressed={recording}
            className={`h-9 px-3 rounded-xl text-sm font-semibold border transition-colors ${
              recording
                ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {recording ? 'Stop voice typing' : '🎙 Voice type'}
          </button>
        )}
      </div>
      {recording && <p role="status" className="mt-2 text-xs text-red-600 dark:text-red-400">Listening… Tap Stop voice typing when finished.</p>}

      <div className="flex gap-2 overflow-x-auto py-2.5 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SAMPLE_MESSAGES.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => setMessage(sample)}
            className="shrink-0 max-w-[220px] truncate text-xs px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            {sample}
          </button>
        ))}
      </div>

      <div className="pt-2">
        <span className="block font-semibold mb-2">Tone</span>
        <div className="grid grid-cols-3 gap-2">
          {TONES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              aria-pressed={tone === t}
              className={`h-10 rounded-xl text-sm font-medium border transition-all ${
                tone === t
                  ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/25'
                  : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4">
        <span className="block font-semibold mb-2">What kind of reply do you want?</span>
        <div className="grid grid-cols-2 gap-2">
          {REPLY_INTENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIntent(item.id)}
              aria-pressed={intent === item.id}
              className={`min-h-10 px-3 py-2 rounded-xl text-left text-xs font-medium border transition-colors ${
                intent === item.id
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        className="mt-4 text-sm font-medium text-blue-600 dark:text-blue-400"
      >
        {showAdvanced ? 'Hide extra details −' : 'Add context or examples +'}
      </button>

      {showAdvanced && (
        <div className="mt-3 space-y-4 animate-fade-up">
          <div>
            <label htmlFor="context" className="block text-sm font-medium mb-1.5">
              What's the situation? <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="context"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="e.g. We've been dating a month, they seemed upset at dinner yesterday…"
              rows={3}
              maxLength={3000}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y text-sm"
            />
          </div>
          <div>
            <label htmlFor="styleNote" className="block text-sm font-medium mb-1.5">
              How do you normally text? <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="styleNote"
              value={styleExamples}
              readOnly
              rows={2}
              placeholder="Save examples in the My Style tab to use them here."
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/50 px-4 py-3 text-sm text-slate-500 dark:text-slate-400 resize-none"
            />
            <p className="text-xs text-slate-400 mt-1">
              Managed in the My Style tab below — saved privately to your account.
            </p>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => void handleGenerate()}
        disabled={busy}
        className="mt-5 w-full h-13 py-3.5 rounded-2xl bg-blue-600 text-white text-base font-semibold flex items-center justify-center gap-2.5 hover:bg-blue-700 active:scale-[0.98] transition disabled:opacity-60 shadow-lg shadow-blue-500/25"
      >
        {busy ? (
          <>
            <Spinner className="h-5 w-5" />
            Writing your replies…
          </>
        ) : (
          'Generate replies'
        )}
      </button>
    </section>
  );
};
