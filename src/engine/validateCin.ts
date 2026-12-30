import {
  CIN_LENGTH,
  HEADLINES,
  MIN_PLAUSIBLE_YEAR,
  currentIstYear,
} from '../domain/rules';
import { CLASS_CODES, PRIVATE_TYPE_CODES } from '../domain/registries/company-types';
import {
  CONFUSION_HINTS,
  NEW_ROC_CODES,
  STATE_CODES,
} from '../domain/registries/states';
import type { DecodedFields, Issue, Note, Status } from '../domain/types';
import { describeChar, mapRange } from './normalize';

export interface ValidationResult {
  status: Status;
  headline: string;
  errors: Issue[];
  notes: Note[];
  decoded?: DecodedFields;
}

export function validateCin(
  normalized: string,
  rawPositions: (number | null)[],
  now: Date = new Date(),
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

  if (chars.length !== CIN_LENGTH) {
    errors.push(
      issue(
        'LENGTH',
        'Overall length',
        `A CIN is ${CIN_LENGTH} characters. This one is ${chars.length}, ${
          chars.length < CIN_LENGTH ? `${CIN_LENGTH - chars.length} short` : `${chars.length - CIN_LENGTH} too long`
        }.`,
        1,
        Math.max(1, chars.length),
      ),
    );
  }

  const seg = (start: number, end: number) => chars.slice(start - 1, end).join('');
  const ch = (i: number) => chars[i] ?? '';

  // 1. Listing status
  const listing = seg(1, 1);
  if (listing !== 'L' && listing !== 'U') {
    errors.push(issue('LISTING', 'Listing status', `Position 1 must be L (listed) or U (unlisted); found ${describeChar(listing)}.`, 1, 1));
  }

  // 2. Industry code (5 digits)
  const activity = seg(2, 6);
  const badActivity: string[] = [];
  for (let i = 0; i < 5; i++) {
    if (!/[0-9]/.test(ch(i + 1))) badActivity.push(`'${ch(i + 1) || 'missing'}' at position ${i + 2}`);
  }
  if (badActivity.length) {
    errors.push(issue('ACTIVITY', 'Industry code', `Positions 2–6 (industry code) must be five digits; found ${badActivity.join(', ')}.`, 2, 6));
  }

  // 3. State / ROC code (2 ASCII letters)
  const stateCode = seg(7, 8);
  const badState: string[] = [];
  for (let i = 0; i < 2; i++) {
    if (!/[A-Z]/.test(ch(6 + i))) badState.push(describeChar(ch(6 + i)));
  }
  if (badState.length) {
    errors.push(issue('STATE_CHARS', 'State / ROC', `Positions 7–8 (state/ROC) must be two Latin letters; found ${badState.join(', ')}.`, 7, 8));
  }

  // 4. Year of incorporation
  const yearRaw = seg(9, 12);
  const currentYear = currentIstYear(now);
  let year: number | undefined;
  const badYear: string[] = [];
  for (let i = 0; i < 4; i++) {
    if (!/[0-9]/.test(ch(8 + i))) badYear.push(`${describeChar(ch(8 + i))} at position ${i + 9}`);
  }
  if (badYear.length) {
    errors.push(issue('YEAR_CHARS', 'Incorporation year', `Positions 9–12 (incorporation year) must be four digits; found ${badYear.join(', ')}.`, 9, 12));
  } else {
    year = Number(yearRaw);
    if (year === 0) {
      errors.push(issue('YEAR_ZERO', 'Incorporation year', 'Year 0000 is not a valid year of incorporation.', 9, 12));
    } else if (year > currentYear) {
      errors.push(issue('YEAR_FUTURE', 'Incorporation year', `Year ${year} is in the future (current year in India is ${currentYear}).`, 9, 12));
    } else if (year < MIN_PLAUSIBLE_YEAR) {
      notes.push({
        code: 'N3_EARLY_YEAR',
        message: `Year ${year} is before Indian company registration law (${MIN_PLAUSIBLE_YEAR}); confirm the number on MCA.`,
      });
    }
  }

  // 5. Company class (3 ASCII letters)
  const classCode = seg(13, 15);
  const badClass: string[] = [];
  for (let i = 0; i < 3; i++) {
    if (!/[A-Z]/.test(ch(12 + i))) badClass.push(describeChar(ch(12 + i)));
  }
  if (badClass.length) {
    errors.push(issue('CLASS_CHARS', 'Company type', `Positions 13–15 (company type) must be three Latin letters; found ${badClass.join(', ')}.`, 13, 15));
  }

  // 6. ROC registration number (6 digits)
  const registrationNo = seg(16, 21);
  const badReg: string[] = [];
  for (let i = 0; i < 6; i++) {
    if (!/[0-9]/.test(ch(15 + i))) badReg.push(`${describeChar(ch(15 + i))} at position ${i + 16}`);
  }
  if (badReg.length) {
    errors.push(issue('REGISTRATION', 'ROC registration no.', `Positions 16–21 (registration number) must be six digits; found ${badReg.join(', ')}.`, 16, 21));
  } else if (registrationNo === '000000') {
    notes.push({ code: 'N4_ZERO_REG', message: 'All-zero registration number; confirm on MCA master data.' });
  }

  if (errors.length) {
    return { status: 'INVALID', headline: HEADLINES.INVALID, errors, notes };
  }

  // --- Decode & code-registry checks (only when structure passes) ---
  const decoded: DecodedFields = {
    listing: listing as 'L' | 'U',
    listingLabel: listing === 'L' ? 'Listed' : 'Unlisted',
    activityCode: activity,
    stateCode,
    year,
    classCode,
    registrationNo,
  };

  let unverifiedCode = false;

  const stateEntry = STATE_CODES[stateCode];
  if (stateEntry) {
    decoded.stateName = stateEntry.state;
    decoded.stateTier = stateEntry.tier;
    if (stateEntry.tier === 'B') {
      notes.push({ code: 'N6_TIER_B_STATE', message: `State/ROC code ${stateCode} is commonly recorded but not yet attested in our MCA sample — confirm on MCA.` });
    }
  } else {
    unverifiedCode = true;
    const hint = CONFUSION_HINTS[stateCode];
    notes.push({
      code: 'U_STATE',
      message: `State/ROC code '${stateCode}' is not in our evidence-backed registry.${hint ? ` ${hint}` : ' Check MCA master data.'}`,
    });
  }

  const classEntry = CLASS_CODES[classCode];
  if (classEntry) {
    decoded.classLabel = classEntry.label;
    decoded.classTier = classEntry.tier;
    if (classEntry.tier === 'B') {
      notes.push({ code: 'N7_TIER_B_CLASS', message: `Company type '${classCode}' is commonly recorded; published expansions differ — confirm on MCA.` });
    }
  } else {
    unverifiedCode = true;
    const pvtHint = classCode === 'PVT' ? ' MCA uses PTC for a private limited company.' : '';
    notes.push({
      code: 'U_CLASS',
      message: `Company type '${classCode}' is not in our evidence-backed registry.${pvtHint} Check MCA master data.`,
    });
  }

  // Semantic notes (R4: high-signal only)
  if (listing === 'L' && PRIVATE_TYPE_CODES.has(classCode)) {
    notes.push({
      code: 'N1_LISTED_PRIVATE',
      message: 'Marked listed (L) but the company type is private — private companies cannot list shares. Check MCA master data.',
    });
  }
  if (NEW_ROC_CODES.has(stateCode) && year !== undefined && year < 2026) {
    notes.push({
      code: 'N2_NEW_ROC_OLD_YEAR',
      message: `ROC code ${stateCode} came into use on 16 Feb 2026; an older incorporation year may mean this CIN was re-coded. Check MCA master data.`,
    });
  }

  const status: Status = unverifiedCode
    ? 'CODE_UNVERIFIED'
    : notes.length > 0
      ? 'VALID_WITH_NOTES'
      : 'VALID';

  return { status, headline: HEADLINES[status], errors, notes, decoded };
}

