import { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Sun,
  Moon,
  Copy,
  Check,
  History,
  Trash2,
  ChevronDown,
  RefreshCw,
  MessageCircle,
  Eye,
  EyeOff,
  X,
  KeyRound,
  ExternalLink,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { TONES, type Tone } from '@/lib/tones';
import { useTheme } from '@/lib/useTheme';
import {
  saveGeneration,
  fetchHistory,
  deleteHistoryEntry,
  generateReplies,
  type GenerateError,
  type HistoryEntry,
} from '@/lib/supabase';

const SAMPLE_MESSAGES = [
  'Hey! Are you free this weekend?',
  'I love you',
  'Sorry I totally forgot to text you back',
  'My boss is driving me crazy today',
  'Thanks so much for your help yesterday!',
  'Want to grab coffee tomorrow morning?',
];

type ErrorState = { kind: GenerateError['kind']; message: string } | null;

function App() {
  const { theme, toggle } = useTheme();
  const [message, setMessage] = useState('');
  const [context, setContext] = useState('');
  const [showContext, setShowContext] = useState(false);
  const [styleSample, setStyleSample] = useState('');
  const [showStyle, setShowStyle] = useState(false);

  useEffect(() => {
    try { setStyleSample(localStorage.getItem('replyai_style_sample') ?? ''); } catch {}
  }, []);

  useEffect(() => {
    try {
      if (styleSample.trim()) localStorage.setItem('replyai_style_sample', styleSample);
      else localStorage.removeItem('replyai_style_sample');
    } catch {}
  }, [styleSample]);
  const [activeTone, setActiveTone] = useState<Tone>('Casual');
  const [replies, setReplies] = useState<string[]>([]);
  const [usedModel, setUsedModel] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [refiningIndex, setRefiningIndex] = useState<number | null>(null);
  const [error, setError] = useState<ErrorState>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const messageTooLong = message.length > 5000;
  const notConfigured = error?.kind === 'not-configured';

  async function handleGenerate() {
    const text = message.trim();
    if (!text || generating) return;
    setGenerating(true);
    setError(null);
    setReplies([]);
    try {
      const result = await generateReplies({
        message: text,
        tone: activeTone,
        context: context.trim(),
        styleSample: styleSample.trim(),
        count: 5,
      });
      setReplies(result.replies);
      setUsedModel(result.model);
      await saveGeneration(text, activeTone, context.trim(), result.replies).catch(() => {
        // History saving is best-effort; suggestions still work if it fails
      });
    } catch (e) {
      const genError = e as GenerateError;
      setError({ kind: genError.kind, message: genError.message });
      setUsedModel(null);
    } finally {
      setGenerating(false);
    }
  }

  async function openHistory() {
    setShowHistory(true);
    setHistoryLoading(true);
    try {
      setHistory(await fetchHistory());
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function removeEntry(id: string) {
    setHistory((h) => h.filter((e) => e.id !== id));
    await deleteHistoryEntry(id).catch(() => undefined);
  }

  async function copyReply(text: string, index: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      // Clipboard unavailable (e.g. insecure context); ignore
    }
  }

  async function refineReply(reply: string, index: number, refinement: string) {
    if (refiningIndex !== null) return;
    setRefiningIndex(index);
    setError(null);
    try {
      const result = await generateReplies({
        message: message.trim(),
        tone: activeTone,
        context: context.trim(),
        styleSample: styleSample.trim(),
        refineReply: reply,
        refinement,
        count: 1,
      });
      if (result.replies[0]) {
        setReplies((current) => current.map((item, i) => i === index ? result.replies[0] : item));
        setUsedModel(result.model);
      }
    } catch (e) {
      const genError = e as GenerateError;
      setError({ kind: genError.kind, message: genError.message });
    } finally {
      setRefiningIndex(null);
    }
  }

  const emptyState = useMemo(
    () => !replies.length && !generating && !error,
    [replies, generating, error],
  );

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3 sm:max-w-2xl">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 shadow-lg shadow-primary-600/25">
              <MessageCircle className="h-5 w-5 text-white" strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight tracking-tight">ReplyAI</h1>
              <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-400">
                Free AI texting assistant
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={openHistory}
              aria-label="Open history"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <History className="h-5 w-5" />
            </button>
            <button
              onClick={toggle}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pb-24 pt-5 sm:max-w-2xl">
        {/* Message input */}
        <section aria-label="Message input">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="message" className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Message you're replying to
            </label>
            <span
              className={`text-xs tabular-nums ${
                messageTooLong ? 'font-semibold text-red-500' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {message.length}/5000
            </span>
          </div>
          <textarea
            id="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleGenerate();
            }}
            rows={3}
            maxLength={5400}
            placeholder="Paste the message you received..."
            className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base leading-relaxed shadow-sm outline-none transition-all placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 dark:border-slate-700 dark:bg-slate-900 dark:placeholder:text-slate-500"
          />

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowContext((v) => !v)}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600"
            >
              {showContext ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              Conversation {context.trim() ? '(added)' : '(optional)'}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showContext ? 'rotate-180' : ''}`}
              />
            </button>
            {SAMPLE_MESSAGES.map((sample) => (
              <button
                key={sample}
                onClick={() => setMessage(sample)}
                className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-100 dark:border-primary-900 dark:bg-primary-900/30 dark:text-primary-300 dark:hover:bg-primary-900/50"
              >
                {sample.length > 26 ? sample.slice(0, 26) + '…' : sample}
              </button>
            ))}
          </div>

          {showContext && (
            <div className="animate-rise mt-3">
              <textarea
                value={context}
                onChange={(e) => setContext(e.target.value)}
                rows={2}
                placeholder="Paste earlier messages here, including who said what. ReplyAI will use them to understand the conversation..."
                className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed outline-none transition-all placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 dark:border-slate-700 dark:bg-slate-900 dark:placeholder:text-slate-500"
              />
            </div>
          )}

          <div className="mt-3">
            <button type="button" onClick={() => setShowStyle((v) => !v)} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <Sparkles className="h-3.5 w-3.5" />
              My texting style {styleSample.trim() ? '(saved)' : '(optional)'}
            </button>
            {showStyle && (
              <div className="animate-rise mt-2">
                <label htmlFor="style-sample" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">Paste a few messages you've written</label>
                <textarea id="style-sample" value={styleSample} onChange={(e) => setStyleSample(e.target.value.slice(0, 3000))} rows={3} maxLength={3000} placeholder="Add examples of how you normally text. ReplyAI will use your wording, punctuation, and style as a guide." className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed outline-none placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 dark:border-slate-700 dark:bg-slate-900 dark:placeholder:text-slate-500" />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Saved only in this browser. Edit or clear it anytime.</p>
              </div>
            )}
          </div>
        </section>

        {/* Tone picker */}
        <section aria-label="Reply tone" className="mt-4">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TONES.map((tone) => (
              <button
                key={tone.id}
                onClick={() => setActiveTone(tone.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-all active:scale-95 ${
                  activeTone === tone.id
                    ? 'border-primary-600 bg-primary-600 text-white shadow-md shadow-primary-600/25'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span aria-hidden>{tone.emoji}</span>
                {tone.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {TONES.find((t) => t.id === activeTone)?.description}
          </p>
        </section>

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={!message.trim() || generating || messageTooLong}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-primary-600/30 transition-all hover:bg-primary-700 hover:shadow-primary-700/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
        >
          {generating ? (
            <>
              <RefreshCw className="h-5 w-5 animate-spin" />
              Writing replies...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              Generate 5 replies
            </>
          )}
        </button>
        {messageTooLong && (
          <p className="mt-2 text-center text-xs text-red-500">
            Message is too long — 5,000 characters maximum.
          </p>
        )}

        {/* Error states */}
        {error && !generating && (
          <div
            role="alert"
            className={`animate-rise mt-5 rounded-2xl border p-4 ${
              notConfigured
                ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
                : 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {notConfigured ? (
                <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold ${
                    notConfigured
                      ? 'text-amber-900 dark:text-amber-200'
                      : 'text-red-900 dark:text-red-200'
                  }`}
                >
                  {notConfigured ? 'AI connection needed' : 'Something went wrong'}
                </p>
                <p
                  className={`mt-1 text-sm leading-relaxed ${
                    notConfigured
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-red-800 dark:text-red-300'
                  }`}
                >
                  {error.message}
                </p>
                {notConfigured && (
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
                  >
                    Get a free Groq key
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Generating skeleton */}
        {generating && (
          <div className="animate-rise mt-6 flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex gap-1.5">
              <span className="typing-dot h-2 w-2 rounded-full bg-primary-500" />
              <span className="typing-dot h-2 w-2 rounded-full bg-primary-500" />
              <span className="typing-dot h-2 w-2 rounded-full bg-primary-500" />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              The AI is reading your message and writing {activeTone.toLowerCase()} replies...
            </p>
          </div>
        )}

        {/* Replies */}
        {!generating && replies.length > 0 && (
          <section aria-label="Generated replies" className="mt-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
              5 {activeTone.toLowerCase()} replies, written for your exact message
            </h2>
            <div className="space-y-2.5">
              {replies.map((reply, i) => (
                <div
                  key={`${activeTone}-${i}-${reply.slice(0, 12)}`}
                  style={{ animationDelay: `${i * 60}ms` }}
                  className="animate-rise group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] leading-relaxed">{reply}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {[
                        { label: 'Shorter', instruction: 'Make it shorter and more concise.' },
                        { label: 'Friendlier', instruction: 'Make it warmer and friendlier.' },
                        { label: 'More confident', instruction: 'Make it more confident and direct without sounding rude.' },
                        { label: 'More natural', instruction: 'Make it sound more natural and conversational.' },
                      ].map((option) => (
                        <button
                          key={option.label}
                          onClick={() => refineReply(reply, i, option.instruction)}
                          disabled={refiningIndex !== null}
                          className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:text-primary-300"
                        >
                          {refiningIndex === i ? 'Updating…' : option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => copyReply(reply, i)}
                    aria-label={copiedIndex === i ? 'Copied' : 'Copy reply'}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-90 ${
                      copiedIndex === i
                        ? 'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-400'
                        : 'bg-slate-100 text-slate-500 hover:bg-primary-100 hover:text-primary-600 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-primary-900/50 dark:hover:text-primary-300'
                    }`}
                  >
                    {copiedIndex === i ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              ))}
            </div>
            <p className="pt-1 text-center text-xs text-slate-400 dark:text-slate-500">
              Tap the copy icon next to a reply to use it
            </p>
          </section>
        )}

        {emptyState && (
          <section className="mt-10 rounded-2xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
            <Sparkles className="mx-auto h-8 w-8 text-primary-500" />
            <h2 className="mt-3 text-base font-semibold">Your replies will appear here</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Paste a message you received, pick a tone, and get five natural-sounding
              suggestions written by a real AI that respond to exactly what was said.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {['No sign-up', 'No subscriptions', 'Free AI included'].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-medium text-primary-700 dark:bg-primary-900/30 dark:text-primary-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>
        )}

        {usedModel && !generating && replies.length > 0 && (
          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400 dark:text-slate-500">
            <RotateCcw className="h-3 w-3" />
            Generated by {usedModel} — a free AI model
          </p>
        )}
      </main>

      {/* History drawer */}
      {showHistory && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-sm"
          onClick={() => setShowHistory(false)}
        >
          <aside
            className="animate-rise flex h-full w-full max-w-sm flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <History className="h-5 w-5 text-primary-600" />
                Recent generations
              </h2>
              <button
                onClick={() => setShowHistory(false)}
                aria-label="Close history"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {historyLoading && (
                <p className="py-8 text-center text-sm text-slate-500">Loading history...</p>
              )}
              {!historyLoading && history.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-500">
                  No saved generations yet. Suggestions you generate are saved here automatically.
                </p>
              )}
              {history.map((entry) => (
                <article
                  key={entry.id}
                  className="animate-pop rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 text-sm font-medium">{entry.message}</p>
                    <button
                      onClick={() => removeEntry(entry.id)}
                      aria-label="Delete entry"
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(entry.created_at).toLocaleString()} ·{' '}
                    {Array.isArray(entry.replies) ? entry.replies.length : 0} replies saved
                  </p>
                  {Array.isArray(entry.replies) && entry.replies.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {entry.replies.slice(0, 3).map((r, ri) => (
                        <li
                          key={ri}
                          className="line-clamp-1 rounded-lg bg-white px-2.5 py-1.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {r}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default App;
