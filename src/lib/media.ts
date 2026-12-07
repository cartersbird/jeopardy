import type { ClueMedia, MediaType } from '../types/game';

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (url.pathname === '/watch') {
        const id = url.searchParams.get('v');
        return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
      }
      const segments = url.pathname.split('/').filter(Boolean);
      if (
        (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live') &&
        segments[1] &&
        /^[a-zA-Z0-9_-]{6,20}$/.test(segments[1])
      ) {
        return segments[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

export interface SanitizedMediaResult {
  valid: boolean;
  media?: ClueMedia;
  error?: string;
}

export function sanitizeMediaUrl(
  type: MediaType,
  rawUrl: string,
  alt?: string
): SanitizedMediaResult {
  if (type === 'none') {
    return { valid: true, media: undefined };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a media URL or upload an image.' };
  }

  if (type === 'image' && /^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/i.test(trimmed)) {
    return {
      valid: true,
      media: { type: 'image', url: trimmed, alt: alt?.trim() || undefined },
    };
  }

  if (type === 'audio' && /^data:audio\/(mpeg|mp3|wav|ogg|webm|mp4);/i.test(trimmed)) {
    return {
      valid: true,
      media: { type: 'audio', url: trimmed, alt: alt?.trim() || undefined },
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        error: 'Only http://, https://, or uploaded data:image/audio URLs are allowed.',
      };
    }

    if (type === 'youtube') {
      const videoId = extractYouTubeId(trimmed);
      if (!videoId) {
        return {
          valid: false,
          error: 'Could not extract a valid YouTube video ID from that URL.',
        };
      }
      return {
        valid: true,
        media: {
          type: 'youtube',
          url: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
          alt: alt?.trim() || undefined,
        },
      };
    }

    return {
      valid: true,
      media: {
        type,
        url: parsed.toString(),
        alt: alt?.trim() || undefined,
      },
    };
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Use https://... or upload an image.',
    };
  }
}

export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  maxHeight = 900,
  quality = 0.82
): Promise<string> {
  if (file.type === 'image/svg+xml') {
    const text = await file.text();
    if (text.length <= 120_000) {
      return `data:image/svg+xml;utf8,${encodeURIComponent(text)}`;
    }
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
