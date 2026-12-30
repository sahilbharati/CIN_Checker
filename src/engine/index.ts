import { HEADLINES, MAX_INPUT_CHARS, MAX_LINES, RULES_VERSION } from '../domain/rules';
import type { BatchResult, Issue, RowResult, Status } from '../domain/types';
import { detect } from './detect';
import { describeChar, normalizeLine } from './normalize';
import { validateCin, type ValidationResult } from './validateCin';
import { validateLlpin } from './validateLlpin';

export interface ValidateOptions {
  now?: Date;
}

export function validateBatch(rawText: string, options: ValidateOptions = {}): BatchResult {
  const now = options.now ?? new Date();
  const physicalLines = rawText.split(/\r\n|\n|\r/);
  const totalLines = physicalLines.length;
  const guardHit = rawText.length > MAX_INPUT_CHARS || physicalLines.length > MAX_LINES;

  // Enforce BOTH guards: stop adding entries once the line or character budget is
  // exhausted (guardHit above tells the UI to warn). Blank lines cost no characters
  // of budget beyond their own length, so line numbers stay truthful up to the stop.
  const entries: Array<{ lineNo: number; raw: string }> = [];
  let consumedChars = 0;
  for (let i = 0; i < Math.min(physicalLines.length, MAX_LINES); i++) {
    const raw = physicalLines[i];
    if (consumedChars + raw.length > MAX_INPUT_CHARS) break;
    consumedChars += raw.length;
    const hadContent = Array.from(raw).some((c) => !/^\s$/u.test(c) && c !== '\uFEFF' && c !== '\u200B' && c !== '\u200C' && c !== '\u200D' && c !== '\u00A0');
    if (hadContent) entries.push({ lineNo: i + 1, raw });
  }

  const seen = new Map<string, number>();
  const rows: RowResult[] = entries.map(({ lineNo, raw }) => {
    const { normalized, rawPositions, flags } = normalizeLine(raw);
    const detection = detect(normalized);
    let validation: ValidationResult;

    if (detection.kind === 'cin') {
      validation = validateCin(normalized, rawPositions, now);
    } else if (detection.kind === 'llpin' || detection.kind === 'llpin_attempt') {
      validation = validateLlpin(normalized, rawPositions, detection.kind === 'llpin_attempt');
    } else {
      validation = validateUnknown(normalized, rawPositions, detection.suggestions);
    }

    if (flags.length) {
      const labels: Record<string, string> = {
        invisible_removed: 'invisible characters removed',
        spaces_removed: 'spaces removed',
        uppercased: 'converted to uppercase',
      };
      validation.notes.push({
        code: 'NORMALISED',
        message: 'Input normalised: ' + flags.map((f) => labels[f] ?? f).join(', ') + '.',
      });
    }

    const key = normalized;
    const duplicateOf = seen.get(key);
    if (duplicateOf === undefined) seen.set(key, lineNo);

    return {
      lineNo,
      raw,
      normalized,
      entityType: detection.entityType,
      status: validation.status,
      headline: validation.headline,
      errors: validation.errors,
      notes: validation.notes,
      decoded: validation.decoded,
      duplicate: duplicateOf !== undefined,
      duplicateOf,
      normalisationFlags: flags,
      rawPositions,
      suggestions: detection.kind === 'unknown' ? detection.suggestions : undefined,
    };
  });

  // Do not duplicate the extraction suggestion on a missing-hyphen LLPIN attempt
  for (const row of rows) {
    if (row.entityType === 'llp' && row.errors.some((e) => e.code === 'LLPIN_HYPHEN')) {
      const fixed = row.normalized.slice(0, 3) + '-' + row.normalized.slice(3);
      row.suggestions = [{ kind: 'extract', label: 'Insert hyphen', value: fixed }];
    }
  }

  const counts: Record<Status, number> = { VALID: 0, VALID_WITH_NOTES: 0, CODE_UNVERIFIED: 0, INVALID: 0 };
  for (const row of rows) counts[row.status]++;

  return {
    rulesVersion: RULES_VERSION,
    generatedAt: now.toISOString(),
    totalLines,
    entryCount: entries.length,
    guardHit,
    rows,
    counts,
    duplicateCount: rows.filter((r) => r.duplicate).length,
  };
}

function validateUnknown(
  normalized: string,
  rawPositions: (number | null)[],
  suggestions?: RowResult['suggestions'],
): ValidationResult {
  const chars = Array.from(normalized);
  const len = chars.length;
  const span = { ...(rawPositions[0] !== null && rawPositions[0] !== undefined ? { rawStart: (rawPositions[0] as number) + 1 } : {}), ...(rawPositions[len - 1] !== null && rawPositions[len - 1] !== undefined ? { rawEnd: (rawPositions[len - 1] as number) + 1 } : {}) };
  const issue = (code: string, message: string): Issue => ({
    code,
    field: 'Input',
    message,
    start: 1,
    end: Math.max(1, len),
    ...span,
  });

  const errors: Issue[] = [];
  const first = suggestions?.[0];

  const punct = normalized.match(/^(?:([,.;:])([A-Z0-9-]{8,21})|([A-Z0-9-]{8,21})([,.;:]))$/);
  const punctCore = punct ? (punct[2] ?? punct[3]) : undefined;
  const punctChar = punct ? (punct[1] ?? punct[4]) : undefined;
  if (punct && punctCore && punctChar && (/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(punctCore) || /^[A-Z]{3}-[0-9]{4}$/.test(punctCore))) {
    const kind = punctCore.includes('-') ? 'LLPIN' : 'CIN';
    const where = punct[1] ? 'before' : 'after';
    const pos = punct[1] ? 1 : punctCore.length + 1;
    errors.push(
      issue(
        'PUNCTUATION',
        `Found ${describeChar(punctChar)} at position ${pos}, ${where} a complete ${kind}. Remove the punctuation — one identifier per line.`,
      ),
    );
  } else if (first?.kind === 'extract') {
    errors.push(
      issue(
        'EMBEDDED',
        `Extra characters around what looks like a ${first.value.includes('-') ? 'LLPIN' : 'CIN'}: remove them and check again. Nothing was removed automatically.`,
      ),
    );
  } else if (/[,;|\t]/.test(normalized)) {
    const pos: string[] = [];
    chars.forEach((c, i) => {
      if (/[,;|\t]/.test(c)) pos.push(String(i + 1));
    });
    errors.push(
      issue(
        'DELIMITER',
        `Found ${describeChar(chars[Number(pos[0]) - 1])} at position${pos.length > 1 ? 's' : ''} ${pos.join(', ')}. Enter one identifier per line; commas, semicolons and tabs do not separate entries.`,
      ),
    );
  } else if (/^(FCRN|FLLPIN)/.test(normalized) || /^F[0-9]{5}$/.test(normalized)) {
    errors.push(issue('FOREIGN', 'This looks like a foreign company / foreign LLP registration number (FCRN/FLLPIN). Only Indian CINs and LLPINs are supported in this version.'));
  } else if (/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(normalized)) {
    errors.push(issue('PAN', 'This is a 10-character PAN, not a CIN or LLPIN.'));
  } else if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(normalized)) {
    errors.push(issue('GSTIN', 'This is a 15-character GSTIN, not a CIN or LLPIN.'));
  } else if (/^[0-9]{8}$/.test(normalized)) {
    errors.push(issue('DIN', 'This is an 8-digit DIN/DPIN (an individual director), not a CIN or LLPIN.'));
  } else {
    errors.push(issue('SHAPE', `Expected a 21-character CIN or an LLPIN like AAA-1234; got ${len} character${len === 1 ? '' : 's'}.`));
  }

  return { status: 'INVALID', headline: HEADLINES.INVALID, errors, notes: [], decoded: undefined };
}
