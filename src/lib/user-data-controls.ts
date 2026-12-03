/**
 * User data controls for ReplyAI's known browser-local feature stores.
 *
 * This deliberately touches only ReplyAI keys belonging to the supplied
 * authenticated user ID. It does not clear all browser storage, cookies,
 * credentials, provider keys, or any server-side records.
 */

const USER_SCOPED_PREFIXES = [
  'replyai:personalization:v1:',
  'replyai:favorites:v1:',
  'replyai:feedback:v1:',
] as const;

function encodedUserId(userId: string): string | null {
  const id = userId.trim();
  if (!id || id.length > 200) return null;
  return encodeURIComponent(id);
}

export interface LocalDataExport {
  exportedAt: string;
  version: 1;
  data: Record<string, unknown>;
}

/** Export only the known local ReplyAI records for this user. */
export function exportLocalUserData(userId: string): LocalDataExport {
  const encoded = encodedUserId(userId);
  if (!encoded || typeof window === 'undefined') {
    return { exportedAt: new Date().toISOString(), version: 1, data: {} };
  }

  const data: Record<string, unknown> = {};
  for (const prefix of USER_SCOPED_PREFIXES) {
    const key = prefix + encoded;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        try {
          data[prefix] = JSON.parse(raw);
        } catch {
          data[prefix] = raw;
        }
      }
    } catch {
      // Continue exporting other available stores.
    }
  }

  return { exportedAt: new Date().toISOString(), version: 1, data };
}

/** Delete only known local ReplyAI records for this user on this device. */
export function deleteLocalUserData(userId: string): boolean {
  const encoded = encodedUserId(userId);
  if (!encoded || typeof window === 'undefined') return false;

  let succeeded = true;
  for (const prefix of USER_SCOPED_PREFIXES) {
    try {
      window.localStorage.removeItem(prefix + encoded);
    } catch {
      succeeded = false;
    }
  }
  return succeeded;
}

/** Download the user's local-only export after an explicit UI action. */
export function downloadLocalUserData(userId: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const payload = exportLocalUserData(userId);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'replyai-local-data.json';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}
