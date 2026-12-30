import type { ReactNode } from 'react';
import type { Issue, Note, RowResult, Status } from '../domain/types';

export const STATUS_META: Record<Status, { badge: string; tone: 'ok' | 'warn' | 'review' | 'bad' }> = {
  VALID: { badge: 'Valid format', tone: 'ok' },
  VALID_WITH_NOTES: { badge: 'Valid format · check', tone: 'warn' },
  CODE_UNVERIFIED: { badge: 'Code unverified', tone: 'review' },
  INVALID: { badge: 'Invalid', tone: 'bad' },
};

export function StatusBadge({ status }: { status: Status }) {
  const meta = STATUS_META[status];
  return (
    <span className={`badge ${meta.tone}`}>
      <span className="dot" aria-hidden="true" />
      {meta.badge}
    </span>
  );
}

export function KindLabel({ row }: { row: RowResult }) {
  if (row.entityType === 'company') return <span>Company</span>;
  if (row.entityType === 'llp') return <span>LLP</span>;
  return <span>Not recognised</span>;
}

/** Render the normalised identifier with the exact offending characters highlighted. */
export function HighlightedId({ row }: { row: RowResult }) {
  const chars = Array.from(row.normalized);
  const marks = row.errors.map((e) => ({ s: e.start - 1, e: e.end }));
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < chars.length) {
    const mark = marks.find((m) => i >= m.s && i < m.e);
    if (mark) {
      let j = i;
      while (j < chars.length && j < mark.e) j++;
      out.push(<mark key={key++}>{chars.slice(i, j).join('')}</mark>);
      i = j;
    } else {
      out.push(<span key={key++}>{chars[i]}</span>);
      i++;
    }
  }

  const changed = row.normalized !== row.raw.trim() || row.normalisationFlags.length > 0;

  return (
    <div className="id-cell">
      <div className="line-no">Line {row.lineNo}</div>
      <div className="mono">{out.length ? out : <span className="raw-diff">(empty)</span>}</div>
      {changed && (
        <div className="raw-diff">
          You entered: <b>{row.raw === '' ? '(blank)' : row.raw}</b>
        </div>
      )}
      {row.duplicate && (
        <span className="dup">Duplicate of line {row.duplicateOf}</span>
      )}
    </div>
  );
}

function TierTag({ tier }: { tier?: 'A' | 'B' }) {
  // Only uncertain (Tier B) codes carry a visible tag; attested codes need none.
  if (tier !== 'B') return null;
  return (
    <span
      className="tier"
      title="Commonly recorded in published sources, not yet attested in our MCA sample"
    >
      Confirm on MCA
    </span>
  );
}

export function DecodedMeaning({ row }: { row: RowResult }) {
  const d = row.decoded;
  if (!d) {
    return (
      <span className="muted-note">
        Nothing decoded — the format is broken, so the segments cannot be trusted.
      </span>
    );
  }

  if (row.entityType === 'llp') {
    return (
      <div className="mean">
        <div className="row"><span className="k">Listing</span><span className="v plain">Not applicable: LLPs can't be listed</span></div>
        <div className="row"><span className="k">LLPIN series</span><span className="v mono">{d.llpinPrefix}</span></div>
        <div className="row"><span className="k">Serial number</span><span className="v mono">{d.llpinSerial}</span></div>
        <div className="row">
          <span className="k">Other fields</span>
          <span className="v plain">
            An LLPIN encodes no other attributes — no state, year or company type.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mean">
      <div className="row">
        <span className="k">Listing</span>
        <span className="v">{d.listingLabel ?? '—'}</span>
      </div>
      <div className="row">
        <span className="k">State / ROC</span>
        <span className="v">
          {d.stateName ?? <span className="unverified-code">unverified code {d.stateCode}</span>}
          {d.stateCode ? <span className="muted-inline"> ({d.stateCode})</span> : null}
          <TierTag tier={d.stateTier} />
        </span>
      </div>
      <div className="row">
        <span className="k">Incorporated</span>
        <span className="v">{d.year ?? '—'}</span>
      </div>
      <div className="row">
        <span className="k">Company type</span>
        <span className="v">
          {d.classLabel ?? <span className="unverified-code">unverified code {d.classCode}</span>}
          <TierTag tier={d.classTier} />
        </span>
      </div>
      <div className="row">
        <span className="k">Industry code</span>
        <span className="v mono">{d.activityCode ?? '—'}</span>
      </div>
      <div className="row">
        <span className="k">Reg. number</span>
        <span className="v mono">{d.registrationNo ?? '—'}</span>
      </div>
    </div>
  );
}

export function IssueList({ issues }: { issues: Issue[] }) {
  if (!issues.length) return null;
  return (
    <div className="issues">
      {issues.map((e, i) => (
        <div className="issue" key={i}>
          <span className="field">{e.field}:</span> {e.message}
        </div>
      ))}
    </div>
  );
}

export function NoteList({ notes }: { notes: Note[] }) {
  if (!notes.length) return null;
  return (
    <div>
      {notes.map((n, i) => (
        <div className="note" key={i}>{n.message}</div>
      ))}
    </div>
  );
}

export function Suggestions({
  row,
  onApply,
}: {
  row: RowResult;
  onApply: (lineNo: number, value: string) => void;
}) {
  if (!row.suggestions?.length) return null;
  return (
    <div className="suggestions">
      {row.suggestions.map((s, i) => (
        <button
          key={i}
          className="small"
          onClick={() => onApply(row.lineNo, s.value)}
          title="Replaces only this line"
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
