import { describe, expect, it } from 'vitest';
import { validateBatch } from '../src/engine';
import fixtureData from './fixtures/mca-verified.json';

const EXPECTED_STATE: Record<string, string> = {
  orissa: 'Odisha',
  pondicherry: 'Puducherry',
  'dadra & nagar haveli': 'Dadra and Nagar Haveli',
};

// Provenance: every record below was retrieved from MCA Company Master Data via
// data.gov.in — EXCEPT U85110CT2010SGC022089 (Chhattisgarh Medical Services
// Corporation). The data.gov.in resource's Chhattisgarh rows contain only LLPs
// (exact-CIN queries return no rows), so that one CIN is attested via
// MCA-derived public listings instead. See docs/sources.md.
describe('MCA-verified golden corpus', () => {
  it('contains real CINs across many state/ROC and class codes', () => {
    expect(fixtureData.cins.length).toBeGreaterThanOrEqual(75);
    expect(fixtureData.stateCodes.length).toBeGreaterThanOrEqual(40);
    expect(fixtureData.classCodes.length).toBeGreaterThanOrEqual(7);
  });

  for (const f of fixtureData.cins) {
    it(`decodes ${f.cin} consistently with MCA master data`, () => {
      const batch = validateBatch(f.cin, { now: new Date('2026-12-30T10:00:00Z') });
      const row = batch.rows[0];
      expect(row.status).not.toBe('INVALID');
      expect(row.entityType).toBe('company');
      expect(row.errors).toEqual([]);
      expect(row.decoded).toBeDefined();
      expect(row.decoded!.activityCode).toBe(f.activity);
      expect(row.decoded!.stateCode).toBe(f.stateCode);
      expect(row.decoded!.stateName).toBeTruthy();
      expect(row.decoded!.year).toBe(f.year);
      expect(row.decoded!.classCode).toBe(f.classCode);
      expect(row.decoded!.classLabel).toBeTruthy();
      expect(row.decoded!.registrationNo).toBe(f.regNo);
      if (f.mcaListing === 'Listed') expect(row.decoded!.listing).toBe('L');
      if (f.mcaListing === 'Unlisted') expect(row.decoded!.listing).toBe('U');
      if (f.mcaState && EXPECTED_STATE[f.mcaState]) {
        expect(row.decoded!.stateName).toBe(EXPECTED_STATE[f.mcaState]);
      }
    });
  }

  for (const f of fixtureData.knownBadMcaRecords) {
    it(`rejects real MCA-published bad record ${f.cin} (year ${f.year})`, () => {
      const row = validateBatch(f.cin, { now: new Date('2026-12-30T10:00:00Z') }).rows[0];
      expect(row.status).toBe('INVALID');
      expect(row.errors[0].code).toBe('YEAR_FUTURE');
      expect(row.entityType).toBe('company');
      expect(row.decoded).toBeUndefined();
    });
  }

  it('accepts all real LLPINs from the MCA dataset as LLPs with no invented fields', () => {
    const batch = validateBatch(fixtureData.llpins.join('\n'));
    expect(batch.rows.length).toBe(fixtureData.llpins.length);
    for (const row of batch.rows) {
      expect(row.status).not.toBe('INVALID');
      expect(row.entityType).toBe('llp');
      expect(row.decoded?.listing).toBeUndefined();
      expect(row.decoded?.stateName).toBeUndefined();
      expect(row.decoded?.year).toBeUndefined();
      expect(row.decoded?.classLabel).toBeUndefined();
    }
  });
});
