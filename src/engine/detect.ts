import { CIN_LENGTH, LLPIN_LENGTH } from '../domain/rules';
import type { Suggestion } from '../domain/types';

export type Detection =
  | { kind: 'cin'; entityType: 'company' }
  | { kind: 'llpin'; entityType: 'llp' }
  | { kind: 'llpin_attempt'; entityType: 'llp' }
  | { kind: 'unknown'; entityType: 'company' | 'llp' | 'unknown'; suggestions?: Suggestion[] };

const IDENT_CHAR = /[A-Za-z0-9-]/;

const OTHER_IDENTIFIERS = [
  /^(FCRN|FLLPIN)/,
  /^F[0-9]{5}$/,
  /^[A-Z]{5}[0-9]{4}[A-Z]$/,          // PAN
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, // GSTIN
  /^[0-9]{8}$/,                        // DIN / DPIN
];

export function detect(normalized: string): Detection {
  if (/^[A-Z]{3}-[0-9]{4}$/.test(normalized)) return { kind: 'llpin', entityType: 'llp' };
  if (Array.from(normalized).length === CIN_LENGTH) return { kind: 'cin', entityType: 'company' };

  // A complete CIN/LLPIN with one stray punctuation mark (e.g. a trailing comma
  // from a pasted list) is reported as such — not as a generic length error.
  const punctCore = matchPunctuatedCore(normalized);
  if (punctCore) {
    return {
      kind: 'unknown',
      entityType: punctCore.kind === 'cin' ? 'company' : 'llp',
      suggestions: [{ kind: 'extract', label: `Extract ${punctCore.kind.toUpperCase()}`, value: punctCore.core }],
    };
  }

  // Near-CIN lengths get segment-aware length errors instead of a generic shape error
  const len = Array.from(normalized).length;
  const cinLike = /^[A-Z][0-9]{5}[A-Z]{2}/.test(normalized);
  if (len >= 17 && len <= 25 && cinLike) {
    return { kind: 'cin', entityType: 'company' };
  }

  // Recognise other common identifiers before treating short strings as LLPIN attempts
  if (OTHER_IDENTIFIERS.some((re) => re.test(normalized))) {
    return { kind: 'unknown', entityType: 'unknown', suggestions: findSuggestions(normalized) };
  }

  // LLPIN attempt needs a letter AND (a digit or a hyphen) — a bare word like
  // "Company" (a pasted spreadsheet header) is unknown input, not a broken LLPIN.
  if (len >= 6 && len <= LLPIN_LENGTH + 1 && /[A-Z]/.test(normalized) && /[0-9-]/.test(normalized)) {
    return { kind: 'llpin_attempt', entityType: 'llp' };
  }
  return { kind: 'unknown', entityType: 'unknown', suggestions: findSuggestions(normalized) };
}

const CIN_CORE = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
const LLPIN_CORE = /^[A-Z]{3}-[0-9]{4}$/;

/** If the line is one complete CIN/LLPIN plus a single leading/trailing punctuation mark, return the core. */
function matchPunctuatedCore(value: string): { core: string; kind: 'cin' | 'llpin' } | null {
  const m = value.match(/^(?:([,.;:])([A-Z0-9-]{8,21})|([A-Z0-9-]{8,21})([,.;:]))$/);
  if (!m) return null;
  const core = m[2] ?? m[3];
  if (CIN_CORE.test(core)) return { core, kind: 'cin' };
  if (LLPIN_CORE.test(core)) return { core, kind: 'llpin' };
  return null;
}

function findSuggestions(value: string): Suggestion[] | undefined {
  const suggestions: Suggestion[] = [];

  // R3: a single complete identifier embedded in surrounding junk (bounded on both sides).
  // Fresh regexes per call so global-flag lastIndex state can never leak between lines.
  const patterns: Array<{ re: RegExp; kind: 'cin' | 'llpin' }> = [
    { re: /[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}/g, kind: 'cin' },
    { re: /[A-Z]{3}-[0-9]{4}/g, kind: 'llpin' },
  ];
  const candidates: Array<{ match: RegExpExecArray; kind: 'cin' | 'llpin' }> = [];
  for (const { re, kind } of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(value)) !== null) {
      const before = m.index > 0 ? value[m.index - 1] : '';
      const after = m.index + m[0].length < value.length ? value[m.index + m[0].length] : '';
      const boundedBefore = !before || !IDENT_CHAR.test(before);
      const boundedAfter = !after || !IDENT_CHAR.test(after);
      if (boundedBefore && boundedAfter) {
        candidates.push({ match: m, kind });
      }
    }
  }
  if (candidates.length === 1) {
    const c = candidates[0];
    if (c.match[0].length !== value.length) {
      suggestions.push({
        kind: 'extract',
        label: `Extract ${c.kind.toUpperCase()}`,
        value: c.match[0],
      });
    }
  }

  // R3: delimiter-separated list on a single line
  if (/[,;|\t]/.test(value)) {
    const parts = value.split(/[,;|\t]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      suggestions.push({ kind: 'split', label: 'Split into lines', value: parts.join('\n') });
    }
  }

  return suggestions.length ? suggestions : undefined;
}
