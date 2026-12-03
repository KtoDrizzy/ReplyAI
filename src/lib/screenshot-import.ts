/**
 * Screenshot/message image import foundation.
 *
 * OCR is intentionally injected by the host app: the correct OCR provider and
 * deployment constraints must be chosen after the newer project is inspected.
 * This module validates images, reads them locally, and requires user review
 * before extracted text is used. It does not upload images or call an AI API.
 */

export const SCREENSHOT_LIMIT_BYTES = 8 * 1024 * 1024;
export const SUPPORTED_SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'] as const;

export interface ScreenshotAsset {
  file: File;
  previewUrl: string;
  mimeType: string;
  sizeBytes: number;
}

export interface OcrResult {
  text: string;
  confidence?: number;
}

export type OcrAdapter = (asset: ScreenshotAsset, signal?: AbortSignal) => Promise<OcrResult>;

export interface ReviewedScreenshotText {
  text: string;
  userConfirmed: true;
  source: 'screenshot';
}

export function validateScreenshot(file: File): string | null {
  if (!SUPPORTED_SCREENSHOT_TYPES.includes(file.type as (typeof SUPPORTED_SCREENSHOT_TYPES)[number])) {
    return 'Choose a JPG, PNG, WebP, or supported HEIC image.';
  }
  if (file.size === 0) return 'That image is empty.';
  if (file.size > SCREENSHOT_LIMIT_BYTES) return 'Choose an image smaller than 8 MB.';
  return null;
}

export function createScreenshotAsset(file: File): ScreenshotAsset {
  const error = validateScreenshot(file);
  if (error) throw new Error(error);
  return {
    file,
    previewUrl: URL.createObjectURL(file),
    mimeType: file.type,
    sizeBytes: file.size,
  };
}

export function releaseScreenshotAsset(asset: ScreenshotAsset): void {
  URL.revokeObjectURL(asset.previewUrl);
}

/** OCR must be supplied by the host app; no silent third-party upload occurs here. */
export async function extractScreenshotText(
  asset: ScreenshotAsset,
  adapter: OcrAdapter,
  signal?: AbortSignal,
): Promise<OcrResult> {
  if (signal?.aborted) throw new DOMException('Screenshot processing cancelled.', 'AbortError');
  const result = await adapter(asset, signal);
  if (signal?.aborted) throw new DOMException('Screenshot processing cancelled.', 'AbortError');
  const text = result.text.replace(/\u0000/g, '').trim();
  if (!text) throw new Error('No readable text was found. You can type or paste the message instead.');
  return { text, confidence: result.confidence };
}

/** Only call after the user has reviewed and explicitly accepted the OCR text. */
export function confirmScreenshotText(editedText: string): ReviewedScreenshotText {
  const text = editedText.trim();
  if (!text) throw new Error('Review the extracted text before continuing.');
  if (text.length > 12000) throw new Error('The extracted text is too long. Shorten it before continuing.');
  return { text, userConfirmed: true, source: 'screenshot' };
}
