import { useEffect, useState } from 'react';
import {
  DEFAULT_PERSONALIZATION,
  loadPersonalization,
  normalizePersonalization,
  savePersonalization,
  type ReplyAiPersonalization,
} from '../lib/replyai-personalization';

interface Props {
  userId: string;
}

const fieldClass = 'mt-1 w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm';

export const PersonalizationSettings = ({ userId }: Props) => {
  const [preferences, setPreferences] = useState<ReplyAiPersonalization>({ ...DEFAULT_PERSONALIZATION });
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setPreferences(loadPersonalization(userId));
    setNotice('');
  }, [userId]);

  const update = <K extends keyof ReplyAiPersonalization,>(key: K, value: ReplyAiPersonalization[K]) => {
    setPreferences((current) => normalizePersonalization({ ...current, [key]: value }));
    setNotice('');
  };

  const save = () => {
    const ok = savePersonalization(userId, preferences);
    setNotice(ok ? 'Your reply preferences have been saved on this device.' : 'Could not save preferences on this device.');
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
      <div>
        <h3 className="font-semibold">How ReplyAI should write</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Set your default writing preferences. These are saved privately on this device and applied when you generate replies.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-medium">Reply length
          <select className={fieldClass} value={preferences.replyLength} onChange={(e) => update('replyLength', e.target.value as ReplyAiPersonalization['replyLength'])}>
            <option value="short">Short</option><option value="balanced">Balanced</option><option value="detailed">Detailed</option>
          </select>
        </label>
        <label className="text-sm font-medium">Emoji use
          <select className={fieldClass} value={preferences.emojiUse} onChange={(e) => update('emojiUse', e.target.value as ReplyAiPersonalization['emojiUse'])}>
            <option value="none">None</option><option value="occasional">Occasional</option><option value="frequent">Frequent</option>
          </select>
        </label>
        <label className="text-sm font-medium">Formality
          <select className={fieldClass} value={preferences.formality} onChange={(e) => update('formality', e.target.value as ReplyAiPersonalization['formality'])}>
            <option value="casual">Casual</option><option value="balanced">Balanced</option><option value="formal">Formal</option>
          </select>
        </label>
        <label className="text-sm font-medium">Humor
          <select className={fieldClass} value={preferences.humor} onChange={(e) => update('humor', e.target.value as ReplyAiPersonalization['humor'])}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </label>
        <label className="text-sm font-medium col-span-2">Match my texting style
          <select className={fieldClass} value={preferences.styleStrength} onChange={(e) => update('styleStrength', e.target.value as ReplyAiPersonalization['styleStrength'])}>
            <option value="light">Lightly</option><option value="balanced">Balanced</option><option value="strong">Closely</option>
          </select>
        </label>
      </div>
      <div className="space-y-3">
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={preferences.avoidSlang} onChange={(e) => update('avoidSlang', e.target.checked)} className="h-4 w-4 rounded" />
          Avoid slang
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={preferences.avoidExclamationMarks} onChange={(e) => update('avoidExclamationMarks', e.target.checked)} className="h-4 w-4 rounded" />
          Avoid exclamation marks
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={preferences.preferNaturalPunctuation} onChange={(e) => update('preferNaturalPunctuation', e.target.checked)} className="h-4 w-4 rounded" />
          Use natural, conversational punctuation
        </label>
      </div>
      <label className="block text-sm font-medium">Extra instructions (optional)
        <textarea
          value={preferences.customInstructions}
          onChange={(e) => update('customInstructions', e.target.value.slice(0, 500))}
          maxLength={500}
          rows={3}
          placeholder="For example: Keep things direct and don't overdo emojis."
          className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <span className="text-xs text-slate-400 font-normal">{preferences.customInstructions.length}/500</span>
      </label>
      <button type="button" onClick={save} className="w-full h-10 rounded-xl bg-blue-600 text-white text-sm font-semibold">
        Save reply preferences
      </button>
      {notice && <p role="status" className="text-sm text-slate-500 dark:text-slate-400">{notice}</p>}
    </section>
  );
};
