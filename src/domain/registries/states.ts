import type { EvidenceTier, StateCodeEntry } from '../types';

/**
 * State / ROC codes in CIN positions 7-8.
 * Tier A: attested by a real CIN in MCA Company Master Data (data.gov.in), retrieved 30 Dec 2026.
 * Tier B: corroborated across multiple secondary sources, not yet attested in our MCA sample.
 * See docs/sources.md for source IDs and docs/validation-rules.md §7.
 */
type Row = [
  code: string,
  state: string,
  tier: EvidenceTier,
  sampleCin?: string,
  note?: string,
  effectiveFrom?: string,
  roc?: string,
];

const ROWS: Row[] = [
  ['AN', 'Andaman and Nicobar Islands', 'A', 'U01500AN2024PTC006120'],
  ['AP', 'Andhra Pradesh', 'A', 'U99999AP1966PLC001119', 'Older Telangana companies may also carry AP.'],
  ['AR', 'Arunachal Pradesh', 'A', 'U15419AR1995PTC004419'],
  ['AS', 'Assam', 'A', 'U52100AS2001PTC006592'],
  ['BR', 'Bihar', 'A', 'U00389BR1981PTC002639'],
  ['CH', 'Chandigarh', 'A', 'U63040CH1995PTC016830'],
  ['CT', 'Chhattisgarh', 'A', 'U85110CT2010SGC022089', 'MCA uses CT, not CG (vehicle code). Attested via MCA-derived listings; the data.gov.in resource holds only LLPs for Chhattisgarh (see docs/sources.md).'],
  ['DC', 'Delhi', 'A', 'U62099DC2026PTC469498', 'ROC Delhi-II, bifurcated from ROC Delhi.', '2026-02-16', 'ROC Delhi-II'],
  ['DD', 'Daman and Diu', 'A', 'U52599DD2013PTC004722', 'Now part of Dadra and Nagar Haveli and Daman and Diu.'],
  ['DL', 'Delhi', 'A', 'L45101DL1979PLC009654'],
  ['DN', 'Dadra and Nagar Haveli', 'A', 'U45202DN2006PTC000216', 'Now part of Dadra and Nagar Haveli and Daman and Diu.'],
  ['GA', 'Goa', 'A', 'U85194GA2004PTC003482'],
  ['GJ', 'Gujarat', 'A', 'U27900GJ2025PTC166696'],
  ['HP', 'Himachal Pradesh', 'A', 'U74999HP2018PTC006949'],
  ['HR', 'Haryana', 'A', 'U74999HR2016PTC058578'],
  ['JH', 'Jharkhand', 'A', 'U86100JH2024PTC023458'],
  ['JK', 'Jammu and Kashmir', 'A', 'U62099JK2026PTC019506'],
  ['KA', 'Karnataka', 'A', 'L85110KA1981PLC013115'],
  ['KL', 'Kerala', 'A', 'U24119KL1952PTC000284'],
  ['LD', 'Lakshadweep', 'A', 'U15549LD2022PTC024326'],
  ['LH', 'Ladakh', 'A', 'U31102LH1985PLC000747', 'Older Ladakh companies may still show JK.'],
  ['ME', 'Maharashtra', 'B', undefined, 'ROC Nagpur from 16 Feb 2026; commonly recorded, confirm on MCA.', '2026-02-16', 'ROC Nagpur'],
  ['MH', 'Maharashtra', 'A', 'L17110MH1973PLC019786'],
  ['ML', 'Meghalaya', 'A', 'U22121ML2002PTC006922'],
  ['MN', 'Manipur', 'A', 'U45309MN2016SGC013502'],
  ['MP', 'Madhya Pradesh', 'A', 'U07414MP1988PTC004821'],
  ['MR', 'Maharashtra', 'B', undefined, 'ROC Mumbai-II from 16 Feb 2026; commonly recorded, confirm on MCA.', '2026-02-16', 'ROC Mumbai-II'],
  ['MZ', 'Mizoram', 'A', 'U01100MZ2019PTC013336'],
  ['NL', 'Nagaland', 'A', 'L20211NL1984PLC002149'],
  ['OD', 'Odisha', 'A', 'U01611OD2026PTC052745', 'Newer CINs use OD; older ones may carry OR.'],
  ['OR', 'Odisha', 'A', 'L27203OR1981GOI000920', 'Legacy code still seen on older CINs; newer CINs use OD.'],
  ['PB', 'Punjab', 'A', 'U74901PB2023PTC058755'],
  ['PN', 'Maharashtra', 'A', 'U26956PN2016PTC166400', 'Sub-jurisdiction code for ROC Pune.', undefined, 'ROC Pune'],
  ['PY', 'Puducherry', 'A', 'U24240PY2015PTC003028'],
  ['RJ', 'Rajasthan', 'A', 'U14106RJ2010PTC032259'],
  ['SK', 'Sikkim', 'A', 'U63030SK2016PTC013231'],
  ['TG', 'Telangana', 'A', 'U80900TG2022PTC162957', 'MCA recoded many older AP companies to TG after 2014.'],
  ['TN', 'Tamil Nadu', 'A', 'U14107TN2006PLC058816'],
  ['TR', 'Tripura', 'A', 'U21002TR2026PTC014828'],
  ['TS', 'Telangana', 'A', 'U62013TS2024PTC185411', 'Newer Telangana CINs may carry TS; many older ones carry TG.'],
  ['TZ', 'Tamil Nadu', 'A', 'L15421TZ1983PLC001358', 'Sub-jurisdiction code for ROC Coimbatore.', undefined, 'ROC Coimbatore'],
  ['UP', 'Uttar Pradesh', 'A', 'U31100UP2022PLC163667'],
  ['UR', 'Uttarakhand', 'A', 'U45203UR2008SGC032591', 'Pre-2018 code; newer CINs may show UT.'],
  ['UT', 'Uttarakhand', 'A', 'U46909UT2026PTC020898', 'Newer Uttarakhand code; older CINs use UR.'],
  ['UW', 'Uttar Pradesh', 'A', 'U62099UW2026PTC252762', 'ROC Uttar Pradesh-II (Noida) from 16 Feb 2026.', '2026-02-16', 'ROC Uttar Pradesh-II'],
  ['WB', 'West Bengal', 'A', 'L16005WB1910PLC001985'],
  ['WR', 'West Bengal', 'B', undefined, 'ROC Kolkata-II from 16 Feb 2026; commonly recorded, confirm on MCA.', '2026-02-16', 'ROC Kolkata-II'],
];

export const STATE_CODES: Readonly<Record<string, StateCodeEntry>> = Object.fromEntries(
  ROWS.map(([code, state, tier, sampleCin, note, effectiveFrom, roc]) => [
    code,
    { code, state, tier, sampleCin, note, effectiveFrom, roc },
  ]),
);

/** Codes introduced by MCA notification S.O. 4850(E), effective 16 Feb 2026 (S.O. 6112(E)). */
export const NEW_ROC_CODES: ReadonlySet<string> = new Set(['DC', 'ME', 'MR', 'UW', 'WR']);

/** Helpful hints when a user types a plausible-looking code that MCA does not use for CINs. */
export const CONFUSION_HINTS: Readonly<Record<string, string>> = {
  CG: 'MCA uses CT for Chhattisgarh (CG is the vehicle registration code).',
  LA: 'MCA uses LH for Ladakh (LA is the ISO/vehicle code).',
  UK: 'MCA uses UR (older) or UT for Uttarakhand (UK is the ISO/vehicle code).',
  UA: 'MCA uses UR or UT for Uttarakhand.',
  DH: 'Dadra and Nagar Haveli and Daman and Diu use DN or DD in CINs.',
};
