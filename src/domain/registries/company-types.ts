import type { ClassCodeEntry, EvidenceTier } from '../types';

/**
 * Company class codes in CIN positions 13-15.
 * Tier A: attested by a real CIN in MCA Company Master Data (data.gov.in), 30 Dec 2026.
 * Tier B: corroborated by several secondary guides; published expansions partly disagree.
 * Note: MCA uses PTC, not PVT. See docs/sources.md.
 */
type Row = [code: string, label: string, tier: EvidenceTier, sampleCin?: string, note?: string];

const ROWS: Row[] = [
  ['GOI', 'Central Government company', 'A', 'L27203OR1981GOI000920'],
  ['GAP', 'Company limited by guarantee (public)', 'B', undefined, 'Commonly recorded; sources differ on the expansion — confirm on MCA.'],
  ['GAT', 'Company limited by guarantee (private)', 'B', undefined, 'Commonly recorded; sources differ on the expansion — confirm on MCA.'],
  ['FLC', 'Subsidiary of a foreign company (public)', 'B', undefined, 'Sources differ on the expansion (foreign subsidiary vs financial leasing) — confirm on MCA.'],
  ['FTC', 'Subsidiary of a foreign company (private)', 'A', 'U72900UR2020FTC010765'],
  ['NPL', 'Section 8 / not-for-profit company', 'A', 'U80901TG2010NPL070999', 'MCA master data shows both Private and Public classes for NPL.'],
  ['OPC', 'One Person Company', 'A', 'U63999DD2023OPC010031'],
  ['PLC', 'Public limited company', 'A', 'L17110MH1973PLC019786'],
  ['PLN', 'Public Nidhi company', 'A', 'U65990MH2020PLN343638'],
  ['PTC', 'Private limited company', 'A', 'U72900KA2010PTC086596', 'MCA uses PTC; PVT is a common error in unofficial guides.'],
  ['SGC', 'State Government company', 'A', 'U40101UP1980SGC005065'],
  ['ULL', 'Unlimited liability company (public)', 'B', undefined, 'Commonly recorded — confirm on MCA.'],
  ['ULT', 'Unlimited liability company (private)', 'B', undefined, 'Commonly recorded — confirm on MCA.'],
];

export const CLASS_CODES: Readonly<Record<string, ClassCodeEntry>> = Object.fromEntries(
  ROWS.map(([code, label, tier, sampleCin, note]) => [code, { code, label, tier, sampleCin, note }]),
);

/** Private-type classes used by semantic warning N1 (listed + private type). */
export const PRIVATE_TYPE_CODES: ReadonlySet<string> = new Set(['PTC', 'OPC', 'GAT', 'ULT', 'FTC']);
