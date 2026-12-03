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

function storageKey(userId: string): string | null {
  const id = userId.trim();
  return id && id.length <= 200 ? PREFIX + encodeURIComponent(id) : null;
}

export function saveReplyFeedback(
  userId: string,
  input: Omit<ReplyFeedback, 'id' | 'createdAt'>,
): ReplyFeedback | null {
  const key = storageKey(userId);
  if (!key || typeof window === 'undefined') return null;

  const feedback: ReplyFeedback = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `feedback-${Date.now()}`,
    rating: input.rating,
    reasons: [...new Set(input.reasons)].slice(0, 6),
    tone: input.tone?.slice(0, 40),
    intent: input.intent?.slice(0, 60),
    createdAt: new Date().toISOString(),
  };

  try {
    const previous = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    const items = Array.isArray(previous) ? previous : [];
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
    return value.filter((item): item is ReplyFeedback =>
      !!item && typeof item === 'object' &&
      ((item as ReplyFeedback).rating === 'helpful' || (item as ReplyFeedback).rating === 'not-helpful'),
    ).slice(0, MAX_ITEMS);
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
