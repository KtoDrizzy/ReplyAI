/**
 * Lightweight account-scoped saved replies.
 *
 * This browser adapter is a safe fallback and integration starter. Once the
 * newer app's database/auth design is available, it can be replaced by a
 * server-backed repository without changing the ReplyFavorite data shape.
 * Never store incoming private conversation text unless the user explicitly
 * chooses to save that reply.
 */

export interface ReplyFavorite {
  id: string;
  text: string;
  tone?: string;
  intent?: string;
  createdAt: string;
  updatedAt: string;
}

const PREFIX = 'replyai:favorites:v1:';
const MAX_FAVORITES = 200;
const MAX_REPLY_LENGTH = 4000;

function keyFor(userId: string): string | null {
  const id = userId.trim();
  return id && id.length <= 200 ? PREFIX + encodeURIComponent(id) : null;
}

function normalizeFavorite(value: unknown): ReplyFavorite | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.text !== 'string') return null;
  const text = item.text.trim();
  if (!text || text.length > MAX_REPLY_LENGTH) return null;
  const now = new Date().toISOString();
  return {
    id: item.id.slice(0, 100),
    text,
    tone: typeof item.tone === 'string' ? item.tone.slice(0, 40) : undefined,
    intent: typeof item.intent === 'string' ? item.intent.slice(0, 60) : undefined,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
  };
}

function readAll(userId: string): ReplyFavorite[] {
  const key = keyFor(userId);
  if (!key || typeof window === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeFavorite).filter((item): item is ReplyFavorite => item !== null)
      .slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}

function writeAll(userId: string, items: ReplyFavorite[]): boolean {
  const key = keyFor(userId);
  if (!key || typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(items.slice(0, MAX_FAVORITES)));
    return true;
  } catch {
    return false;
  }
}

export function listFavoriteReplies(userId: string): ReplyFavorite[] {
  return readAll(userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function saveFavoriteReply(
  userId: string,
  input: { text: string; tone?: string; intent?: string },
): ReplyFavorite {
  const text = input.text.trim();
  if (!text) throw new Error('A saved reply cannot be empty.');
  if (text.length > MAX_REPLY_LENGTH) throw new Error('That reply is too long to save.');

  const items = readAll(userId);
  const now = new Date().toISOString();
  const favorite: ReplyFavorite = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `reply-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    text,
    tone: input.tone?.slice(0, 40),
    intent: input.intent?.slice(0, 60),
    createdAt: now,
    updatedAt: now,
  };
  if (items.length >= MAX_FAVORITES) throw new Error('Your saved replies are full. Remove one before saving another.');
  if (!writeAll(userId, [favorite, ...items])) throw new Error('Could not save this reply on this device.');
  return favorite;
}

export function deleteFavoriteReply(userId: string, favoriteId: string): boolean {
  return writeAll(userId, readAll(userId).filter((item) => item.id !== favoriteId));
}

export function clearFavoriteReplies(userId: string): boolean {
  const key = keyFor(userId);
  if (!key || typeof window === 'undefined') return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
