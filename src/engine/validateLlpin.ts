import { HEADLINES, LLPIN_LENGTH } from '../domain/rules';
import type { Issue, Note, Status } from '../domain/types';
import { describeChar, mapRange } from './normalize';
import type { ValidationResult } from './validateCin';

/** Expected upper bound of issued LLPIN prefixes as of Sept 2026 (Tier B, EazyReach). */
const LAST_KNOWN_PREFIX = 'ADC';

export function validateLlpin(
  normalized: string,
  rawPositions: (number | null)[],
  attempt = false,
): ValidationResult {
  const chars = Array.from(normalized);
  const errors: Issue[] = [];
  const notes: Note[] = [];
  const issue = (code: string, field: string, message: string, start: number, end: number): Issue => ({
    code,
    field,
    message,
    start,
    end,
    ...mapRange(rawPositions, start, end),
  });

  const missingHyphen = /^[A-Z]{3}[0-9]{4}$/.test(normalized);
  if (missingHyphen) {
    errors.push(
      issue(
        'LLPIN_HYPHEN',
        'Separator',
        'An LLPIN needs a hyphen after the three letters, like AAA-1234.',
        4,
        4,
      ),
    );
    return {
      status: 'INVALID',
      headline: HEADLINES.INVALID,
      errors,
      notes,
    };
  }

  if (chars.length !== LLPIN_LENGTH) {
    errors.push(
      issue(
        'LLPIN_LENGTH',
        'Overall length',
        `An LLPIN is ${LLPIN_LENGTH} characters including the hyphen (AAA-1234). This one is ${chars.length}.`,
        1,
        Math.max(1, chars.length),
      ),
    );
  }
  for (let i = 0; i < 3; i++) {
    if (!/[A-Z]/.test(chars[i] ?? '')) {
      errors.push(issue('LLPIN_PREFIX', 'Prefix', `Position ${i + 1} must be a Latin letter; found ${describeChar(chars[i] ?? '')}.`, i + 1, i + 1));
    }
  }
  if (chars[3] !== '-') {
    errors.push(issue('LLPIN_SEPARATOR', 'Separator', `Position 4 must be a hyphen (-); found ${describeChar(chars[3] ?? '')}.`, 4, 4));
  }
  for (let i = 4; i < 8; i++) {
    if (!/[0-9]/.test(chars[i] ?? '')) {
      errors.push(issue('LLPIN_SERIAL', 'Serial number', `Position ${i + 1} must be a digit; found ${describeChar(chars[i] ?? '')}.`, i + 1, i + 1));
    }
  }

  if (errors.length || attempt) {
    return { status: 'INVALID', headline: HEADLINES.INVALID, errors, notes };
  }

  const prefix = normalized.slice(0, 3);
  const serial = normalized.slice(4, 8);
  if (prefix > LAST_KNOWN_PREFIX) {
    notes.push({
      code: 'N8_PREFIX',
      message: `Prefix '${prefix}' is beyond the expected issued series (around ${LAST_KNOWN_PREFIX} in late 2026). Confirm on MCA.`,
    });
  }
  if (serial === '0000') {
    notes.push({ code: 'N9_SERIAL', message: 'All-zero serial number; confirm on MCA master data.' });
  }

  const status: Status = notes.length ? 'VALID_WITH_NOTES' : 'VALID';
  return {
    status,
    headline: HEADLINES[status],
    errors,
    notes,
    decoded: {
      // LLPIN encodes nothing else — the UI renders explicit "Not encoded in an LLPIN" labels.
      llpinPrefix: prefix,
      llpinSerial: serial,
    },
  };
}
