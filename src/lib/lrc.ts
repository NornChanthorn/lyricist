export interface SyncedLyricLine {
  time: number;
  text: string;
}

const TIMESTAMP_RE = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
const OFFSET_RE = /\[offset:([+-]?\d+)\]/i;
const META_RE = /^\[(ar|ti|al|by|offset|re|ve|length):/i;
const WORD_TIME_RE = /<\d{1,2}:\d{2}(?:\.\d{1,3})?>/g;
const LEADING_TIMESTAMPS_RE = /^(?:\[\d{1,2}:\d{2}(?:\.\d{1,3})?\])+/;

function timestampToSeconds(minutes: string, seconds: string, fraction?: string): number {
  const frac = fraction ? Number(fraction.padEnd(3, "0")) / 1000 : 0;
  return Number(minutes) * 60 + Number(seconds) + frac;
}

export function looksLikeLrc(text: string | null | undefined): boolean {
  if (!text) return false;
  return /\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/.test(text);
}

export function parseLrc(lrc: string | null | undefined): SyncedLyricLine[] {
  if (!lrc?.trim()) return [];

  let offsetSeconds = 0;
  const lines: SyncedLyricLine[] = [];

  for (const raw of lrc.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    const offsetMatch = line.match(OFFSET_RE);
    if (offsetMatch) {
      offsetSeconds = Number(offsetMatch[1]) / 1000;
      continue;
    }

    if (META_RE.test(line) && !LEADING_TIMESTAMPS_RE.test(line)) continue;

    TIMESTAMP_RE.lastIndex = 0;
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    while ((match = TIMESTAMP_RE.exec(line)) !== null) {
      timestamps.push(timestampToSeconds(match[1], match[2], match[3]));
    }

    if (timestamps.length === 0) continue;

    const leading = line.match(LEADING_TIMESTAMPS_RE);
    const textRaw = leading ? line.slice(leading[0].length) : "";
    const text = textRaw.replace(WORD_TIME_RE, "").replace(/\s+/g, " ").trim();

    for (const time of timestamps) {
      lines.push({ time: Math.max(0, time + offsetSeconds), text });
    }
  }

  lines.sort((a, b) => a.time - b.time);
  return lines;
}

export function findActiveLyricIndex(lines: SyncedLyricLine[], currentTime: number): number {
  if (lines.length === 0 || currentTime < lines[0].time) return -1;

  let lo = 0;
  let hi = lines.length - 1;
  let result = 0;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].time <= currentTime) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return result;
}

export function previewOverlapsLyrics(
  lines: SyncedLyricLine[],
  previewDuration: number,
  previewOffset = 0
): boolean {
  if (lines.length === 0 || previewDuration <= 0) return true;
  const windowEnd = previewOffset + previewDuration;
  return lines.some((line) => line.time >= previewOffset && line.time <= windowEnd);
}

function normalizeLyric(text: string): string {
  return text
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Guess where an iTunes-style preview sits in the full song.
 * Prefers the first chorus (most-repeated line block); otherwise ~30% in.
 */
export function estimatePreviewOffset(
  lines: SyncedLyricLine[],
  trackDurationSeconds?: number
): number {
  const meaningful = lines.filter((line) => normalizeLyric(line.text).length >= 4);
  let best: { time: number; score: number } | null = null;

  for (let n = 4; n >= 2; n--) {
    const occurrences = new Map<string, number[]>();

    for (let i = 0; i <= meaningful.length - n; i++) {
      const key = meaningful
        .slice(i, i + n)
        .map((line) => normalizeLyric(line.text))
        .join("|");
      if (key.length < n * 5) continue;
      const times = occurrences.get(key) ?? [];
      times.push(meaningful[i].time);
      occurrences.set(key, times);
    }

    for (const times of occurrences.values()) {
      if (times.length < 2) continue;
      const score = n * times.length;
      if (!best || score > best.score) {
        best = { time: times[0], score };
      }
    }

    if (best && n >= 3) break;
  }

  if (best && best.time >= 12) {
    return best.time;
  }

  if (trackDurationSeconds && trackDurationSeconds > 75) {
    return Math.min(trackDurationSeconds - 35, Math.max(20, trackDurationSeconds * 0.28));
  }

  return 0;
}
