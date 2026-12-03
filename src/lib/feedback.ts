/**
 * Minimal reply-quality feedback types and local adapter.
 *
 * Feedback is opt-in. This module never collects message text, generated
 * replies, contact names, screenshots, or account credentials. A future
 * server adapter can preserve this schema after the newer backend is reviewed.
 */

export type ReplyFeedbackRating = 'helpful' | 'not-helpful';
export type ReplyFeedbackReason =
  | 'wrong-tone'
  | 'too-long'
  | 'too-short'
  | 'unnatural'
  | 'missed-context'
  | 'inaccurate'
  | 'other';

export interface ReplyFeedback {
  id: string;
  rating: ReplyFeedbackRating;
  reasons: ReplyFeedbackReason[];
  tone?: string;
  intent?: string;
  createdAt: string;
}

const PREFIX = 'replyai:feedback:v1:';
const MAX_ITEMS = 100;
const VALID_RATINGS: readonly ReplyFeedbackRating[] = ['helpful', 'not-helpful'];
const VALID_REASONS: readonly ReplyFeedbackReason[] = [
  'wrong-tone',
  'too-long',
  'too-short',
  'unnatural',
  'missed-context',
  'inaccurate',
  'other',
];

function storageKey(userId: string): string | null {
  if (typeof userId !== 'string') return null;
  const id = userId.trim();
  return id && id.length <= 200 ? PREFIX + encodeURIComponent(id) : null;
}

function normalizeFeedback(value: unknown): ReplyFeedback | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  if (
    typeof item.id !== 'string' ||
    !item.id ||
    !VALID_RATINGS.includes(item.rating as ReplyFeedbackRating) ||
    typeof item.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(item.createdAt))
  ) return null;

  const reasons = Array.isArray(item.reasons)
    ? [...new Set(item.reasons.filter(
        (reason): reason is ReplyFeedbackReason =>
          typeof reason === 'string' && VALID_REASONS.includes(reason as ReplyFeedbackReason),
      ))].slice(0, 6)
    : [];

  return {
    id: item.id.slice(0, 100),
    rating: item.rating as ReplyFeedbackRating,
    reasons,
    tone: typeof item.tone === 'string' ? item.tone.slice(0, 40) : undefined,
    intent: typeof item.intent === 'string' ? item.intent.slice(0, 60) : undefined,
    createdAt: item.createdAt,
  };
}

export function saveReplyFeedback(
  userId: string,
  input: Omit<ReplyFeedback, 'id' | 'createdAt'>,
): ReplyFeedback | null {
  const key = storageKey(userId);
  if (!key || typeof window === 'undefined' || !input || typeof input !== 'object') return null;
  if (!VALID_RATINGS.includes(input.rating)) return null;

  const reasons = Array.isArray(input.reasons)
    ? [...new Set(input.reasons.filter(
        (reason): reason is ReplyFeedbackReason =>
          typeof reason === 'string' && VALID_REASONS.includes(reason as ReplyFeedbackReason),
      ))].slice(0, 6)
    : [];

  const feedback: ReplyFeedback = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `feedback-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    rating: input.rating,
    reasons,
    tone: typeof input.tone === 'string' ? input.tone.trim().slice(0, 40) : undefined,
    intent: typeof input.intent === 'string' ? input.intent.trim().slice(0, 60) : undefined,
    createdAt: new Date().toISOString(),
  };

  try {
    const previous: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    const items = Array.isArray(previous)
      ? previous.map(normalizeFeedback).filter((item): item is ReplyFeedback => item !== null)
      : [];
    window.localStorage.setItem(key, JSON.stringify([feedback, ...items].slice(0, MAX_ITEMS)));
    return feedback;
  } catch {
    return null;
  }
}

export function listReplyFeedback(userId: string): ReplyFeedback[] {
  const key = storageKey(userId);
  if (!key || typeof window === 'undefined') return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(value)) return [];
    return value.map(normalizeFeedback)
      .filter((item): item is ReplyFeedback => item !== null)
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function clearReplyFeedback(userId: string): boolean {
  const key = storageKey(userId);
  if (!key || typeof window === 'undefined') return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
