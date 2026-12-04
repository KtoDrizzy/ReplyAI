export const TONES = [
  'Casual',
  'Funny',
  'Flirty',
  'Confident',
  'Supportive',
  'Serious',
] as const;

export type Tone = (typeof TONES)[number];

export const SAMPLE_MESSAGES = [
  'Hey, what are you doing tonight?',
  "I'm not sure how I feel about this.",
  'We need to talk.',
  'I had a really good time with you.',
  'Why haven\u2019t you answered me?',
];

export interface GenerateParams {
  message: string;
  tone: Tone;
  conversationContext: string;
  styleExamples: string;
}

export type AiStatus =
  | 'checking'
  | 'connected'
  | 'not_configured'
  | 'key_rejected'
  | 'provider_error';

export interface AiStatusResult {
  status: AiStatus;
  message: string;
  provider?: string;
}

export interface HistoryEntry {
  id: string;
  original_message: string;
  conversation_context: string | null;
  style_examples: string | null;
  tone: string;
  replies: string[];
  created_at: string;
}

export async function checkAiStatus(): Promise<AiStatusResult> {
  const { FUNCTIONS_URL, supabase } = await import('./supabase');
  const { data: sessionData } = await supabase.auth.getSession();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(FUNCTIONS_URL, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${sessionData.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY}`,
      },
      signal: controller.signal,
    });

    const data = (await res.json()) as { status?: string; message?: string; provider?: string };

    if (
      data.status === 'connected' ||
      data.status === 'not_configured' ||
      data.status === 'key_rejected' ||
      data.status === 'provider_error'
    ) {
      return {
        status: data.status,
        message: data.message ?? '',
        provider: data.provider,
      };
    }
    return { status: 'provider_error', message: 'The AI service responded in an unexpected way.' };
  } catch {
    return {
      status: 'provider_error',
      message: "Couldn't reach the ReplyAI service. Check your internet connection.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
