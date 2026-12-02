import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface HistoryEntry {
  id: string;
  message: string;
  tone: string;
  context: string | null;
  replies: string[];
  created_at: string;
}

export async function saveGeneration(
  message: string,
  tone: string,
  context: string,
  replies: string[],
): Promise<void> {
  const { error } = await supabase
    .from('reply_history')
    .insert({
      message,
      tone,
      context: context.trim() ? context : null,
      replies,
    });
  if (error) throw error;
}

export async function fetchHistory(limit = 30): Promise<HistoryEntry[]> {
  const { data, error } = await supabase
    .from('reply_history')
    .select('id, message, tone, context, replies, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  const { error } = await supabase.from('reply_history').delete().eq('id', id);
  if (error) throw error;
}

export interface GenerateResult {
  replies: string[];
  model: string;
}

export type GenerateError =
  | { kind: 'not-configured'; message: string }
  | { kind: 'rate-limited'; message: string }
  | { kind: 'request'; message: string };

/**
 * Calls the ReplyAI server function, which talks to the connected AI provider
 * (Groq by default — free tier, no credit card). Returns a typed error instead
 * of throwing so the UI can show honest states.
 */
export async function generateReplies(options: {
  message: string;
  tone: string;
  context: string;
  styleSample?: string;
  refineReply?: string;
  refinement?: string;
  count?: number;
}): Promise<GenerateResult> {
  const { message, tone, context, styleSample = '', refineReply = '', refinement = '', count = 5 } = options;

  let response: Response;
  try {
    response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-replies`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message, tone, context, styleSample, refineReply, refinement, count }),
      },
    );
  } catch {
    throw {
      kind: 'request',
      message: "Couldn't reach the ReplyAI service. Check your connection and try again.",
    } as GenerateError;
  }

  let data: { replies?: unknown; model?: unknown; error?: unknown; code?: unknown } | null = null;
  try {
    data = await response.json();
  } catch {
    // fall through to status-based handling
  }

  if (!response.ok) {
    if (data?.code === 'AI_NOT_CONFIGURED' && typeof data.error === 'string') {
      throw { kind: 'not-configured', message: data.error } as GenerateError;
    }
    if (response.status === 429 && typeof data?.error === 'string') {
      throw { kind: 'rate-limited', message: data.error } as GenerateError;
    }
    throw {
      kind: 'request',
      message:
        typeof data?.error === 'string'
          ? data.error
          : "Couldn't generate replies right now. Please try again.",
    } as GenerateError;
  }

  if (!Array.isArray(data?.replies) || !data.replies.every((x) => typeof x === 'string')) {
    throw {
      kind: 'request',
      message: 'The AI response was in an unexpected format. Please try again.',
    } as GenerateError;
  }

  return {
    replies: (data.replies as string[]).filter(Boolean),
    model: typeof data.model === 'string' ? data.model : 'unknown model',
  };
}
