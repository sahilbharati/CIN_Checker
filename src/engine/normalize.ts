/**
 * Tier C input normalisation (docs/validation-rules.md §3).
 * Operates on Unicode code points (Array.from), never UTF-16 units, and keeps a
 * map back to the original raw line so error positions can be highlighted in the
 * user's own text.
 */

export interface NormalizedLine {
  normalized: string;
  rawPositions: (number | null)[];
  flags: string[];
}

const INVISIBLE = new Set(['\uFEFF', '\u200B', '\u200C', '\u200D', '\u00A0']);
const SPACE = ' ';

function isTrimSpace(cp: string): boolean {
  return /^\s$/u.test(cp) || INVISIBLE.has(cp);
}

export function normalizeLine(raw: string): NormalizedLine {
  const rawChars = Array.from(raw);
  const kept: { char: string; rawIndex: number }[] = [];
  let removedSpace = false;
  let removedInvisible = false;
  let uppercased = false;

  for (let i = 0; i < rawChars.length; i++) {
    const ch = rawChars[i];
    if (ch === SPACE) {
      removedSpace = true;
      continue;
    }
    if (INVISIBLE.has(ch)) {
      removedInvisible = true;
      continue;
    }
    if (/\s/u.test(ch)) {
      // Other whitespace (tab etc.) is kept here and trimmed only at the edges below;
      // an internal tab therefore remains as an invalid character with its position.
      kept.push({ char: ch, rawIndex: i });
      continue;
    }
    const up = ch >= 'a' && ch <= 'z' ? String.fromCharCode(ch.charCodeAt(0) - 32) : ch;
    if (up !== ch) uppercased = true;
    kept.push({ char: up, rawIndex: i });
  }

  // Trim leading/trailing whitespace code points that survived (e.g. tabs at edges)
  let start = 0;
  let end = kept.length - 1;
  while (start <= end && isTrimSpace(kept[start].char)) {
    if (!INVISIBLE.has(kept[start].char)) removedSpace = true;
    start++;
  }
  while (end >= start && isTrimSpace(kept[end].char)) {
    if (!INVISIBLE.has(kept[end].char)) removedSpace = true;
    end--;
  }
  const final = kept.slice(start, end + 1);

  const flags: string[] = [];
  if (removedInvisible) flags.push('invisible_removed');
  if (removedSpace) flags.push('spaces_removed');
  if (uppercased) flags.push('uppercased');

  return {
    normalized: final.map((k) => k.char).join(''),
    rawPositions: final.map((k) => k.rawIndex),
    flags,
  };
}

/** Map a 1-based inclusive range in normalized code points to raw code points. */
export function mapRange(
  rawPositions: (number | null)[],
  start: number,
  end: number,
): { rawStart?: number; rawEnd?: number } {
  const first = rawPositions[start - 1];
  const last = rawPositions[end - 1];
  if (first === undefined || first === null) return {};
  if (last === undefined || last === null) return { rawStart: first + 1, rawEnd: first + 1 };
  return { rawStart: first + 1, rawEnd: last + 1 };
}

export function describeChar(ch: string): string {
  if (ch === '') return '(missing)';
  const cp = ch.codePointAt(0) ?? 0;
  const hex = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
  if (cp > 127) return `'${ch}' (${hex}, non-ASCII)`;
  return `'${ch}'`;
}
