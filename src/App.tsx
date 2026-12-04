import { useEffect, useState } from 'react';
import { Auth } from './components/Auth';
import { Composer } from './components/Composer';
import { ReplyList } from './components/ReplyList';
import { HistoryList } from './components/HistoryList';
import { SavedReplies } from './components/SavedReplies';
import { LocalDataControls } from './components/LocalDataControls';
import { PersonalizationSettings } from './components/PersonalizationSettings';
import { AiStatusBar } from './components/AiStatusBar';
import { Logo } from './components/ui';
import { supabase } from './lib/supabase';
import type { User } from '@supabase/supabase-js';

type Tab = 'compose' | 'history' | 'saved' | 'style';

function useTheme(): [boolean, () => void] {
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('replyai-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('replyai-theme', dark ? 'dark' : 'light');
  }, [dark]);

  return [dark, () => setDark((d) => !d)];
}

export interface ActiveContext {
  message: string;
  tone: string;
  context: string;
  styleExamples: string;
  intent?: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('compose');
  const [dark, toggleTheme] = useTheme();

  const [replies, setReplies] = useState<string[]>([]);
  const [activeContext, setActiveContext] = useState<ActiveContext | null>(null);

  const [savedStyle, setSavedStyle] = useState<string>('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void (async () => {
        setUser(session?.user ?? null);
        setAuthLoading(false);
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setSavedStyle('');
      return;
    }
    void (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('style_examples')
        .eq('id', user.id)
        .maybeSingle();
      setSavedStyle(typeof data?.style_examples === 'string' ? data.style_examples.slice(0, 1200) : '');
    })();
  }, [user]);

  const handleGenerated = (result: string[], ctx: ActiveContext) => {
    setReplies(result);
    setActiveContext(ctx);
    setTab('compose');
  };

  const handleReopen = (entry: {
    original_message: string;
    conversation_context: string | null;
    style_examples: string | null;
    tone: string;
    replies: string[];
  }) => {
    setReplies(entry.replies);
    setActiveContext({
      message: entry.original_message,
      tone: entry.tone,
      context: entry.conversation_context ?? '',
      styleExamples: entry.style_examples ?? '',
      intent: 'natural',
    });
    setTab('compose');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Logo size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'compose', label: 'Reply' },
    { id: 'history', label: 'History' },
    { id: 'saved', label: 'Saved' },
    { id: 'style', label: 'My Style' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <header className="sticky top-0 z-20 bg-white/80 dark:bg-slate-950/80 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-xl mx-auto px-4 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-10 w-10 rounded-full flex items-center justify-center text-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {dark ? '☀️' : '🌙'}
            </button>
            <button
              onClick={() => void supabase.auth.signOut()}
              className="h-10 px-4 rounded-full text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-6 pb-32">
        <AiStatusBar />

        {tab === 'compose' && (
          <div className="space-y-6">
            <Composer
              styleExamples={savedStyle}
              onGenerated={handleGenerated}
              editing={activeContext}
              userId={user.id}
            />
            {replies.length > 0 && activeContext && (
              <ReplyList
                replies={replies}
                originalMessage={activeContext.message}
                conversationContext={activeContext.context}
                styleExamples={activeContext.styleExamples}
                tone={activeContext.tone}
                intent={activeContext.intent ?? 'natural'}
                userId={user.id}
              />
            )}
          </div>
        )}

        {tab === 'history' && <HistoryList onReopen={handleReopen} />}

        {tab === 'saved' && <SavedReplies userId={user.id} />}

        {tab === 'style' && (
          <section className="space-y-4 animate-fade-up">
            <div>
              <h2 className="text-xl font-bold">Your texting style</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Paste a few texts you've sent recently. ReplyAI uses these to sound more like you.
                Only you can see these.
              </p>
            </div>
            <textarea
              value={savedStyle}
              onChange={(e) => setSavedStyle(e.target.value)}
              placeholder={'e.g.\nlol sounds good\nomw!!\ni think im gonna pass tonight, tired af'}
              rows={8}
              maxLength={1200}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
            />
            <button
              onClick={async () => {
                const { error } = await supabase.from('profiles').upsert({
                  id: user.id,
                  style_examples: savedStyle,
                  updated_at: new Date().toISOString(),
                });
                if (!error) {
                  alert('Your style has been saved.');
                } else {
                  alert("Couldn't save your style. Please try again.");
                }
              }}
              className="w-full h-12 rounded-2xl bg-blue-600 text-white font-semibold hover:bg-blue-700 active:scale-[0.98] transition"
            >
              Save my style
            </button>
            <PersonalizationSettings userId={user.id} />
            <LocalDataControls userId={user.id} />
          </section>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-20 bg-white/90 dark:bg-slate-950/90 backdrop-blur border-t border-slate-200 dark:border-slate-800 safe-bottom">
        <div className="max-w-xl mx-auto flex">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                tab === t.id ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
