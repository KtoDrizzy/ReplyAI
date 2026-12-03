/**
 * Browser speech-to-text adapter.
 *
 * The host app owns the microphone permission prompt and must display a clear
 * recording state. Speech recognition availability varies by browser; this
 * helper never records in the background and never stores audio.
 */

interface SpeechRecognitionAlternativeLike { transcript: string; }
interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorLike { readonly error: string; }
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export interface VoiceInputCallbacks {
  onText: (text: string, isFinal: boolean) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface VoiceInputSession {
  stop: () => void;
  cancel: () => void;
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const host = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

export function isVoiceInputSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function startVoiceInput(
  callbacks: VoiceInputCallbacks,
  language = 'en-US',
): VoiceInputSession {
  const Constructor = getSpeechRecognitionConstructor();
  if (!Constructor) throw new Error('Voice typing is not supported in this browser. You can use your keyboard microphone instead.');

  const recognition = new Constructor();
  recognition.lang = language;
  recognition.interimResults = true;
  recognition.continuous = true;

  recognition.onstart = () => callbacks.onStart?.();
  recognition.onresult = (event) => {
    let combined = '';
    let final = true;
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      combined += result[0]?.transcript ?? '';
      if (!result.isFinal) final = false;
    }
    if (combined.trim()) callbacks.onText(combined.trim(), final);
  };
  recognition.onerror = (event) => {
    const messages: Record<string, string> = {
      'not-allowed': 'Microphone permission was denied.',
      'no-speech': 'No speech was detected. Try again.',
      'audio-capture': 'No microphone was available.',
      network: 'Voice typing is temporarily unavailable because of a network problem.',
    };
    callbacks.onError?.(messages[event.error] ?? 'Voice typing stopped unexpectedly.');
  };
  recognition.onend = () => callbacks.onEnd?.();

  recognition.start();
  return {
    stop: () => recognition.stop(),
    cancel: () => recognition.abort(),
  };
}
