import type { BatchResult, RowResult } from '../domain/types';

const COLUMNS = [
  'line_no', 'raw', 'normalized', 'status', 'entity_type', 'listing',
  'activity_code', 'state_code', 'state_name', 'year', 'company_type',
  'registration_no', 'errors', 'notes', 'duplicate',
] as const;

/** Neutralise spreadsheet formula injection (OWASP CSV Injection). */
export function safeCell(value: string | number | boolean | undefined): string {
  let s = value === undefined ? '' : String(value);
  if (/^[\t\r\n]/.test(s) || /^[\s\u3000]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(s)) {
    s = "'" + s;
  }
  return '"' + s.replace(/"/g, '""') + '"';
}

function rowCells(row: RowResult): (string | number | boolean | undefined)[] {
  const d = row.decoded;
  return [
    row.lineNo,
    row.raw,
    row.normalized,
    row.status,
    row.entityType,
    d?.listingLabel ?? (row.entityType === 'llp' ? 'Not applicable: LLPs cannot be listed' : ''),
    d?.activityCode ?? (row.entityType === 'llp' ? 'Not encoded in LLPIN' : ''),
    d?.stateCode ?? (row.entityType === 'llp' ? 'Not encoded in LLPIN' : ''),
    d?.stateName ?? (row.entityType === 'llp' ? 'Not encoded in LLPIN' : d?.stateCode ? `Unverified code ${d.stateCode}` : ''),
    d?.year ?? (row.entityType === 'llp' ? 'Not encoded in LLPIN' : ''),
    d?.classLabel ?? (row.entityType === 'llp' ? 'Not encoded in LLPIN' : d?.classCode ? `Unverified code ${d.classCode}` : ''),
    d?.registrationNo ?? (row.entityType === 'llp' ? 'Not encoded in LLPIN' : ''),
    row.errors.map((e) => e.message).join(' | '),
    row.notes.map((n) => n.message).join(' | '),
    row.duplicate ? 'yes' : '',
  ];
}

export function toCsv(batch: BatchResult): string {
  const lines = [COLUMNS.join(',')];
  for (const row of batch.rows) {
    lines.push(rowCells(row).map(safeCell).join(','));
  }
  // UTF-8 BOM so Excel opens the file as UTF-8 (non-ASCII characters stay intact).
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export function downloadFile(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
