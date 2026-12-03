/**
 * Runtime capability checks for graceful feature availability.
 * Detection only: this module never requests permissions or starts hardware.
 */

export interface BrowserCapabilities {
  clipboardWrite: boolean;
  filePicker: boolean;
  share: boolean;
  speechRecognition: boolean;
  speechSynthesis: boolean;
  serviceWorker: boolean;
  secureContext: boolean;
  imageBitmap: boolean;
}

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      clipboardWrite: false,
      filePicker: false,
      share: false,
      speechRecognition: false,
      speechSynthesis: false,
      serviceWorker: false,
      secureContext: false,
      imageBitmap: false,
    };
  }

  const host = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };

  return {
    clipboardWrite: !!navigator.clipboard?.writeText,
    filePicker: typeof document !== 'undefined' && 'createElement' in document,
    share: typeof navigator.share === 'function',
    speechRecognition: !!(host.SpeechRecognition || host.webkitSpeechRecognition),
    speechSynthesis: typeof window.speechSynthesis !== 'undefined',
    serviceWorker: 'serviceWorker' in navigator,
    secureContext: window.isSecureContext === true,
    imageBitmap: typeof createImageBitmap === 'function',
  };
}

/** Copy text with a clear success result; caller owns the user-facing toast. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Native share is user-triggered and gracefully falls back when unavailable. */
export async function shareText(text: string, title = 'ReplyAI'): Promise<boolean> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
  try {
    await navigator.share({ title, text });
    return true;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return false;
    return false;
  }
}
