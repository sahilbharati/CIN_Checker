import { describe, expect, it } from 'vitest';
import { validateBatch } from '../src/engine';
import { RULES_VERSION } from '../src/domain/rules';
import { toCsv, safeCell } from '../src/export/csv';

const NOW = new Date('2026-12-30T10:00:00Z');
const check = (text: string) => validateBatch(text, { now: NOW });

describe('Brief examples and well-known real CINs', () => {
  it('decodes the brief example completely', () => {
    const row = check('L17110MH1973PLC019786').rows[0];
    expect(row.status).toBe('VALID');
    expect(row.entityType).toBe('company');
    expect(row.decoded).toMatchObject({
      listing: 'L',
      listingLabel: 'Listed',
      activityCode: '17110',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      year: 1973,
      classCode: 'PLC',
      classLabel: 'Public limited company',
      registrationNo: '019786',
    });
  });

  it('decodes ANI Technologies and Infosys', () => {
    const ani = check('U72900KA2010PTC086596').rows[0];
    expect(ani.decoded).toMatchObject({ listing: 'U', stateName: 'Karnataka', year: 2010, classLabel: 'Private limited company' });
    const infosys = check('L85110KA1981PLC013115').rows[0];
    expect(infosys.decoded).toMatchObject({ listing: 'L', stateName: 'Karnataka', year: 1981, classLabel: 'Public limited company' });
  });
});

describe('Exact error reporting — CIN', () => {
  it('pinpoints a letter O typed for zero in the year', () => {
    const row = check('L17110MH2O20PTC019786').rows[0];
    expect(row.status).toBe('INVALID');
    expect(row.errors.some((e) => e.code === 'YEAR_CHARS' && e.start === 9 && e.end === 12)).toBe(true);
    expect(row.errors[0].message).toContain('position 10');
    expect(row.decoded).toBeUndefined();
  });

  it('reports all broken segments at once', () => {
    const row = check('X17110MH2O20PV12345').rows[0];
    const codes = row.errors.map((e) => e.code);
    expect(codes).toContain('LISTING');
    expect(codes).toContain('YEAR_CHARS');
    expect(codes).toContain('CLASS_CHARS');
    expect(codes).toContain('REGISTRATION');
  });

  it('rejects future and zero years, including a real bad MCA row', () => {
    expect(check('U99999MH9999PLC009974').rows[0].errors[0].code).toBe('YEAR_FUTURE');
    expect(check('U99999MH0000PLC009974').rows[0].errors[0].code).toBe('YEAR_ZERO');
    expect(check('U99999MH2099PLC009974').rows[0].errors[0].code).toBe('YEAR_FUTURE');
  });

  it('reports length error for short and long CINs', () => {
    expect(check('U72900KA2010PTC12345').rows[0].errors[0].code).toBe('LENGTH');
    expect(check('U72900KA2010PTC1234567').rows[0].errors[0].code).toBe('LENGTH');
  });

  it('does not silently accept PVT as a company type', () => {
    const row = check('U72900KA2010PVT123456').rows[0];
    expect(row.status).toBe('CODE_UNVERIFIED');
    expect(row.decoded?.activityCode).toBe('72900');
    expect(row.notes.some((n) => n.message.includes('MCA uses PTC'))).toBe(true);
  });

  it('flags unknown state/class codes as CODE_UNVERIFIED but keeps decoding the rest', () => {
    const row = check('U72900XY2010XYZ123456').rows[0];
    expect(row.status).toBe('CODE_UNVERIFIED');
    expect(row.headline).toBe('Valid format · code unverified');
    expect(row.decoded?.year).toBe(2010);
    expect(row.decoded?.stateName).toBeUndefined();
    expect(row.decoded?.classLabel).toBeUndefined();
    expect(row.notes.map((n) => n.code)).toEqual(expect.arrayContaining(['U_STATE', 'U_CLASS']));
  });

  it('gives confusion hints for common wrong state abbreviations', () => {
    const row = check('U72900CG2010PTC123456').rows[0];
    expect(row.status).toBe('CODE_UNVERIFIED');
    expect(row.notes.some((n) => n.message.includes('MCA uses CT'))).toBe(true);
  });

  it('recognises Tier B codes with notes, not CODE_UNVERIFIED', () => {
    for (const cin of ['U88900ME2026NPL476174', 'U62013MR2023PTC411571', 'U47912WR2026PTC298415']) {
      const row = check(cin).rows[0];
      expect(row.status).toBe('VALID_WITH_NOTES');
      expect(row.decoded?.stateName).toBeTruthy();
    }
  });

  it('treats verified CT, UT, TS and FTC codes as fully valid (promoted 30 Dec 2026)', () => {
    const ct = check('U85110CT2010SGC022089').rows[0];
    expect(ct.status).toBe('VALID');
    expect(ct.decoded?.stateName).toBe('Chhattisgarh');
    expect(check('U46909UT2026PTC020898').rows[0].status).toBe('VALID');
    expect(check('U62013TS2024PTC185411').rows[0].decoded?.stateName).toBe('Telangana');
    const ftc = check('U72900UR2020FTC010765').rows[0];
    expect(ftc.status).toBe('VALID');
    expect(ftc.decoded?.classLabel).toContain('foreign company');
  });

  it('names a trailing comma or full stop instead of a bare length error', () => {
    const comma = check('L17110MH1973PLC019786,').rows[0];
    expect(comma.status).toBe('INVALID');
    expect(comma.errors[0].code).toBe('PUNCTUATION');
    expect(comma.entityType).toBe('company'); // a complete CIN plus stray punctuation
    expect(comma.errors[0].message).toContain("',' at position 22");
    expect(comma.suggestions?.[0].value).toBe('L17110MH1973PLC019786');
    const dot = check('L17110MH1973PLC019786.').rows[0];
    expect(dot.errors[0].code).toBe('PUNCTUATION');
    expect(dot.errors[0].message).toContain("'.' at position 22");
  });

  it('warns on listed + private class and on new ROC code with old year', () => {
    expect(check('L72900MH2010PTC123456').rows[0].notes.map((n) => n.code)).toContain('N1_LISTED_PRIVATE');
    expect(check('U72900DC2020PTC123456').rows[0].notes.map((n) => n.code)).toContain('N2_NEW_ROC_OLD_YEAR');
    expect(check('U72900MH2010PLC123456').rows[0].notes).toEqual([]);
  });

  it('does NOT warn on legitimate re-coded CINs (LH with 1985 year) or unlisted public (U + PLC)', () => {
    const reCoded = check('U31102LH1985PLC000747').rows[0];
    expect(reCoded.status).toBe('VALID');
    const unlistedPublic = check('U72900MH2010PLC123456').rows[0];
    expect(unlistedPublic.status).toBe('VALID');
  });
});

describe('LLPIN rules', () => {
  it('validates AAA-1234 and reports no invented fields', () => {
    const row = check('AAA-1234').rows[0];
    expect(row.status).toBe('VALID');
    expect(row.entityType).toBe('llp');
    expect(row.decoded).toEqual({ llpinPrefix: 'AAA', llpinSerial: '1234' });
  });

  it('normalises lowercase LLPIN with a note', () => {
    const row = check('aab-1234').rows[0];
    expect(row.status).toBe('VALID');
    expect(row.normalized).toBe('AAB-1234');
    expect(row.normalisationFlags).toContain('uppercased');
    expect(row.notes.map((n) => n.code)).toContain('NORMALISED');
  });

  it('rejects a missing hyphen and offers a non-destructive fix', () => {
    const row = check('AAB1234').rows[0];
    expect(row.status).toBe('INVALID');
    expect(row.errors[0].code).toBe('LLPIN_HYPHEN');
    expect(row.suggestions?.[0]).toEqual({ kind: 'extract', label: 'Insert hyphen', value: 'AAB-1234' });
  });
});

describe('Input processing, bulk, duplicates and exports', () => {
  it('skips blank lines but preserves original line numbers', () => {
    const batch = check('\nL17110MH1973PLC019786\n\nAAA-1234\n');
    expect(batch.rows.map((r) => r.lineNo)).toEqual([2, 4]);
    expect(batch.entryCount).toBe(2);
  });

  it('removes BOM, zero-width chars, NBSP and internal spaces with flags', () => {
    const row = check('\uFEFFl 17110MH1973PLC019786\u200B').rows[0];
    expect(row.status).toBe('VALID');
    expect(row.normalized).toBe('L17110MH1973PLC019786');
    expect(row.normalisationFlags).toEqual(expect.arrayContaining(['invisible_removed', 'spaces_removed', 'uppercased']));
    expect(row.raw).toContain('\uFEFF');
  });

  it('never converts Unicode lookalikes and names the code point', () => {
    // Cyrillic А (U+0410) standing in for H in the state code
    const row = check('L17110M\u04101973PLC019786').rows[0];
    expect(row.status).toBe('INVALID');
    expect(row.normalized).toContain('\u0410');
    expect(row.errors.some((e) => e.message.includes('U+0410'))).toBe(true);
  });

  it('reports embedded identifiers and comma-separated lines without extracting automatically', () => {
    const embedded = check('CIN: L17110MH1973PLC019786').rows[0];
    expect(embedded.status).toBe('INVALID');
    expect(embedded.errors[0].code).toBe('EMBEDDED');
    expect(embedded.suggestions?.[0].value).toBe('L17110MH1973PLC019786');

    const delim = check('L17110MH1973PLC019786,AAA-1234').rows[0];
    expect(delim.errors[0].code).toBe('DELIMITER');
    expect(delim.suggestions?.[0].kind).toBe('split');
  });

  it('detects other common identifiers instead of calling them generic garbage', () => {
    expect(check('ABCDE1234F').rows[0].errors[0].code).toBe('PAN');
    expect(check('27AAPFU0939F1ZV').rows[0].errors[0].code).toBe('GSTIN');
    expect(check('03287473').rows[0].errors[0].code).toBe('DIN');
    expect(check('F06994').rows[0].errors[0].code).toBe('FOREIGN');
  });

  it('treats a pasted header word as unknown input, not a broken LLPIN', () => {
    const row = check('Company').rows[0];
    expect(row.entityType).toBe('unknown');
    expect(row.errors[0].code).toBe('SHAPE');
  });

  it('flags duplicates while still validating them fully', () => {
    const batch = check('AAA-1234\nL17110MH1973PLC019786\nAAA-1234');
    expect(batch.duplicateCount).toBe(1);
    expect(batch.rows[2].duplicate).toBe(true);
    expect(batch.rows[2].duplicateOf).toBe(1);
    expect(batch.rows[2].status).toBe('VALID');
  });

  it('validates all 12,000 lines without truncation (R5)', () => {
    const big = Array.from({ length: 12_000 }, () => 'L17110MH1973PLC019786').join('\n');
    const batch = check(big);
    expect(batch.entryCount).toBe(12_000);
    expect(batch.rows.length).toBe(12_000);
    expect(batch.counts.VALID).toBe(12_000);
    expect(batch.guardHit).toBe(false);
    expect(batch.rulesVersion).toBe(RULES_VERSION);
  });

  it('stops at the character guard instead of checking everything forever', () => {
    const line = 'A'.repeat(900_000); // 3 lines ≈ 2.7M chars > 2,000,000 guard
    const batch = check([line, line, line].join('\n'));
    expect(batch.guardHit).toBe(true);
    expect(batch.entryCount).toBe(2); // third line would cross the 2M-char budget
  });

  it('handles empty input cleanly', () => {
    const batch = check('   \n\t\n  ');
    expect(batch.entryCount).toBe(0);
    expect(batch.rows).toEqual([]);
  });

  it('guards CSV cells against spreadsheet formula injection', () => {
    expect(safeCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(safeCell(' +cmd')).toBe('"\' +cmd"');
    expect(safeCell('\tfoo')).toBe('"\'\tfoo"');
    expect(safeCell('L17110MH1973PLC019786')).toBe('"L17110MH1973PLC019786"');
    const csv = toCsv(check('L17110MH1973PLC019786'));
    expect(csv.split('\r\n')[0]).toContain('line_no,raw,normalized,status');
    expect(csv).toContain('"Maharashtra"');
    expect(csv.startsWith('\uFEFFline_no')).toBe(true); // UTF-8 BOM for Excel
    expect(csv).toContain('"019786"'); // registration number as quoted text
  });
});
