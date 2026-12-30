import { useEffect, useMemo, useState } from 'react';
import { validateBatch } from '../engine';
import { MAX_INPUT_CHARS, MAX_LINES } from '../domain/rules';
import type { BatchResult } from '../domain/types';
import { downloadFile, toCsv } from '../export/csv';
import { FilterChips, ResultsTable, type ResultsFilter } from './ResultsTable';
import { HelpPanel } from './HelpPanel';

const SAMPLE = [
  'L17110MH1973PLC019786',
  'AAA-1234',
  'U72900KA2010PTC086596',
  'L17110MH2O20PTC019786',
  'U99999MH9999PLC009974',
  'U72900XY2010XYZ123456',
  'U72900KA2010PVT123456',
  'CIN: L85110KA1981PLC013115',
  'L17110MH1973PLC019786,AAA-1234',
  'AAB1234',
].join('\n');


function Stats({ batch }: { batch: BatchResult }) {
  const c = batch.counts;
  const items: Array<{ key: string; label: string; n: number; tone: string }> = [
    { key: 'valid', label: 'Valid format', n: c.VALID, tone: 'ok' },
    { key: 'notes', label: 'Valid · check', n: c.VALID_WITH_NOTES, tone: 'warn' },
    { key: 'review', label: 'Code unverified', n: c.CODE_UNVERIFIED, tone: 'review' },
    { key: 'invalid', label: 'Invalid', n: c.INVALID, tone: 'bad' },
  ];
  return (
    <div className="summary">
      <div className="stat">
        <span className="n">{batch.entryCount}</span>
        <span className="k">Identifiers entered</span>
      </div>
      {items.map((it) => (
        <div className="stat" data-tone={it.tone} key={it.key}>
          <span className="n">{it.n}</span>
          <span className="k">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [input, setInput] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filter, setFilter] = useState<ResultsFilter>('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(input), 180);
    return () => clearTimeout(t);
  }, [input]);

  const batch = useMemo(() => validateBatch(debounced), [debounced]);

  const lineCount = debounced === '' ? 0 : debounced.split(/\r\n|\n|\r/).length;
  const tooLong = debounced.length > MAX_INPUT_CHARS;
  const tooManyLines = lineCount > MAX_LINES;

  // Replace ONLY the line the suggestion belongs to — never the whole list.
  function applySuggestion(lineNo: number, value: string) {
    const lines = input.split(/\r\n|\n|\r/);
    if (lineNo < 1 || lineNo > lines.length) return;
    lines[lineNo - 1] = value;
    const next = lines.join('\n');
    setInput(next);
    setDebounced(next);
    setPage(1);
  }

  const hasRows = batch.rows.length > 0;

  return (
    <div className="app">
      <header className="masthead">
        <div className="brandmark" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M5 12.5l4.6 4.6L19 7.4" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="masthead-text">
          <p className="eyebrow">FileSure</p>
          <h1>CIN &amp; LLPIN Checker</h1>
          <p className="lede">
            Paste company CINs and LLPINs — one per line — and see what each one means, and exactly
            what is wrong with the ones that are not right.
          </p>
          <div className="trust">
            <span><b>No sign-in</b></span>
            <span><b>Nothing uploaded</b> — runs entirely in your browser</span>
            <span><b>Free</b></span>
          </div>
        </div>
      </header>

      <section className="card">
        <div className="field-label">
          <label htmlFor="ids">Your identifiers</label>
          <span className="hint">One per line · CIN (21 characters) or LLPIN (like AAA-1234)</span>
        </div>
        <textarea
          id="ids"
          value={input}
          onChange={(e) => { setInput(e.target.value); setPage(1); }}
          placeholder={'L17110MH1973PLC019786\nAAA-1234\nU72900KA2010PTC086596'}
          spellCheck={false}
          autoComplete="off"
          aria-describedby="input-meta"
        />
        <div className="input-meta" id="input-meta">
          <span>
            {lineCount} line{lineCount === 1 ? '' : 's'} · {debounced.length.toLocaleString('en-IN')} characters
            {' · '}checks as you type
          </span>
          <div className="input-actions">
            <button className="small" onClick={() => { setInput(SAMPLE); setPage(1); }}>
              Try a sample
            </button>
            <button className="small" onClick={() => { setInput(''); setPage(1); }} disabled={!input}>
              Clear
            </button>
          </div>
        </div>
        {(tooLong || tooManyLines || batch.guardHit) && (
          <div className="disclaimer" role="alert">
            This is a very large input. Checking stops at {MAX_LINES.toLocaleString('en-IN')} lines /{' '}
            {MAX_INPUT_CHARS.toLocaleString('en-IN')} characters — only the lines checked so far are
            shown and exported. Consider splitting the work into smaller batches.
          </div>
        )}
      </section>

      {hasRows && <Stats batch={batch} />}

      {hasRows && (
        <FilterChips
          counts={batch.counts}
          filter={filter}
          onChange={(f) => { setFilter(f); setPage(1); }}
        />
      )}

      <div className="results-head">
        <h2>Results</h2>
        {hasRows && (
          <div className="input-actions">
            <button className="small" onClick={() => downloadFile(toCsv(batch), 'cin-llpin-results.csv', 'text/csv')}>
              Download CSV
            </button>
          </div>
        )}
      </div>

      <ResultsTable
        batch={batch}
        filter={filter}
        page={page}
        onPage={setPage}
        onApplySuggestion={applySuggestion}
      />

      <HelpPanel />

      <div className="disclaimer">
        <b>Not a registration check.</b> This tool checks identifier format and decodes the
        meaning carried by the identifier itself. It cannot confirm that a company exists, is
        active, or is listed. For an authoritative check, search the identifier on the{' '}
        <a href="https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS/company-master-info.html" target="_blank" rel="noreferrer">
          MCA master data
        </a>
        . This tool is not legal or financial advice.
      </div>

      <footer>
        <span>FileSure CIN &amp; LLPIN Checker · rules version {batch.rulesVersion}</span>
        <span>
          Open source — code and evidence sources are in the public repository.
        </span>
      </footer>
    </div>
  );
}
