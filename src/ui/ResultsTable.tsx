import { PAGE_SIZE } from '../domain/rules';
import type { BatchResult, RowResult, Status } from '../domain/types';
import {
  DecodedMeaning,
  HighlightedId,
  IssueList,
  KindLabel,
  NoteList,
  StatusBadge,
  Suggestions,
} from './components';

export type ResultsFilter = 'all' | Status;

export function ResultsTable({
  batch,
  filter,
  page,
  onPage,
  onApplySuggestion,
}: {
  batch: BatchResult;
  filter: ResultsFilter;
  page: number;
  onPage: (p: number) => void;
  onApplySuggestion: (lineNo: number, value: string) => void;
}) {
  const rows = batch.rows;
  const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const slice = shown.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  if (!rows.length) {
    return (
      <div className="table-wrap">
        <div className="empty">
          <span className="big">Nothing to check yet</span>
          Paste CINs or LLPINs above — one per line — and each line gets its own verdict.
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="table-wrap">
        <table>
          <colgroup>
            <col className="c-id" />
            <col className="c-status" />
            <col className="c-mean" />
            <col className="c-issue" />
          </colgroup>
          <thead>
            <tr>
              <th>Identifier</th>
              <th>Verdict</th>
              <th>What it means</th>
              <th>What is wrong / what to check</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((row: RowResult) => {
              const hasDetail = row.errors.length > 0 || row.notes.length > 0 || (row.suggestions?.length ?? 0) > 0;
              return (
              <tr key={row.lineNo}>
                <td data-label="Identifier"><HighlightedId row={row} /></td>
                <td data-label="Verdict" className="status-cell">
                  <StatusBadge status={row.status} />
                  <div className="kind"><KindLabel row={row} /></div>
                </td>
                <td data-label="What it means"><DecodedMeaning row={row} /></td>
                <td data-label="Detail" className={hasDetail ? undefined : 'hide-mobile'}>
                  <IssueList issues={row.errors} />
                  <NoteList notes={row.notes} />
                  <Suggestions row={row} onApply={onApplySuggestion} />
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="pager">
          <span>
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, shown.length)} of{' '}
            {shown.length} {filter === 'all' ? 'entries' : 'matching entries'}
          </span>
          <div className="group">
            <button className="small" disabled={safePage <= 1} onClick={() => onPage(safePage - 1)}>
              ← Previous
            </button>
            <span>
              Page {safePage} / {pageCount}
            </span>
            <button
              className="small"
              disabled={safePage >= pageCount}
              onClick={() => onPage(safePage + 1)}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function FilterChips({
  counts,
  filter,
  onChange,
}: {
  counts: Record<Status, number>;
  filter: ResultsFilter;
  onChange: (f: ResultsFilter) => void;
}) {
  const total = counts.VALID + counts.VALID_WITH_NOTES + counts.CODE_UNVERIFIED + counts.INVALID;
  const items: Array<{ id: ResultsFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: total },
    { id: 'VALID', label: 'Valid', count: counts.VALID },
    { id: 'VALID_WITH_NOTES', label: 'Check', count: counts.VALID_WITH_NOTES },
    { id: 'CODE_UNVERIFIED', label: 'Code unverified', count: counts.CODE_UNVERIFIED },
    { id: 'INVALID', label: 'Invalid', count: counts.INVALID },
  ];
  return (
    <div className="filters">
      <span className="label">Show</span>
      {items.map((it) => (
        <button
          key={it.id}
          className="chip"
          aria-pressed={filter === it.id}
          onClick={() => onChange(it.id)}
        >
          {it.label}
          <span className="count">{it.count}</span>
        </button>
      ))}
    </div>
  );
}
