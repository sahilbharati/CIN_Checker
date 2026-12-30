import type { Status } from './types';

/** Bump whenever a structural rule or code registry changes. Shown in the UI and the CSV export. */
export const RULES_VERSION = '2026-12-30.4';

export const CIN_LENGTH = 21;
export const LLPIN_LENGTH = 8; // 3 letters + hyphen + 4 digits (7 alphanumeric)

export const SEGMENTS = [
  { key: 'listing', label: 'Listing status', start: 1, end: 1 },
  { key: 'activity', label: 'Industry code', start: 2, end: 6 },
  { key: 'state', label: 'State / ROC', start: 7, end: 8 },
  { key: 'year', label: 'Incorporation year', start: 9, end: 12 },
  { key: 'class', label: 'Company type', start: 13, end: 15 },
  { key: 'registration', label: 'ROC registration no.', start: 16, end: 21 },
] as const;

export const HEADLINES: Record<Status, string> = {
  VALID: 'Valid format',
  VALID_WITH_NOTES: 'Valid format · check',
  CODE_UNVERIFIED: 'Valid format · code unverified',
  INVALID: 'Invalid',
};

export const MAX_LINES = 100_000;
export const MAX_INPUT_CHARS = 2_000_000;
export const PAGE_SIZE = 100;

/** Current year in India (Asia/Kolkata), computed without relying on the viewer's timezone. */
export function currentIstYear(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  }).formatToParts(now);
  return Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
}

export const MIN_PLAUSIBLE_YEAR = 1850; // Joint Stock Companies Act, 1850
