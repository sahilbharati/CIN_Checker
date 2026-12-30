export type EntityType = 'company' | 'llp' | 'unknown';

export type Status = 'VALID' | 'VALID_WITH_NOTES' | 'CODE_UNVERIFIED' | 'INVALID';

export type EvidenceTier = 'A' | 'B';

export interface StateCodeEntry {
  code: string;
  state: string;
  roc?: string;
  tier: EvidenceTier;
  sampleCin?: string;
  note?: string;
  effectiveFrom?: string;
}

export interface ClassCodeEntry {
  code: string;
  label: string;
  tier: EvidenceTier;
  sampleCin?: string;
  note?: string;
}

export interface Issue {
  code: string;
  field: string;
  message: string;
  start: number; // 1-based code-point position in normalized string
  end: number;   // inclusive
  rawStart?: number;
  rawEnd?: number;
}

export interface Note {
  code: string;
  message: string;
}

export interface Suggestion {
  kind: 'extract' | 'split';
  label: string;
  value: string;
}

export interface DecodedFields {
  listing?: 'L' | 'U';
  listingLabel?: string;
  activityCode?: string;
  stateCode?: string;
  stateName?: string;
  stateTier?: EvidenceTier;
  year?: number;
  classCode?: string;
  classLabel?: string;
  classTier?: EvidenceTier;
  registrationNo?: string;
  llpinPrefix?: string;
  llpinSerial?: string;
}

export interface RowResult {
  lineNo: number;
  raw: string;
  normalized: string;
  entityType: EntityType;
  status: Status;
  headline: string;
  errors: Issue[];
  notes: Note[];
  decoded?: DecodedFields;
  duplicate: boolean;
  duplicateOf?: number;
  normalisationFlags: string[];
  /** Raw code-point index (0-based) for each normalized character, or null if removed/inserted. */
  rawPositions: (number | null)[];
  suggestions?: Suggestion[];
}

export interface BatchResult {
  rulesVersion: string;
  generatedAt: string;
  totalLines: number;
  entryCount: number;
  guardHit: boolean;
  rows: RowResult[];
  counts: Record<Status, number>;
  duplicateCount: number;
}
