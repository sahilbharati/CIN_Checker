import { RULES_VERSION, SEGMENTS } from '../domain/rules';
import { STATE_CODES } from '../domain/registries/states';
import { CLASS_CODES } from '../domain/registries/company-types';

const tierAStates = Object.values(STATE_CODES).filter((s) => s.tier === 'A');
const tierBStates = Object.values(STATE_CODES).filter((s) => s.tier === 'B');
const tierAClasses = Object.values(CLASS_CODES).filter((c) => c.tier === 'A');
const tierBClasses = Object.values(CLASS_CODES).filter((c) => c.tier === 'B');

type SegmentKey = (typeof SEGMENTS)[number]['key'];

/** Example + plain-English meaning per CIN segment, rendered from SEGMENTS so
 *  this table can never drift from the engine's segment definitions. */
const SEGMENT_DETAILS: Record<SegmentKey, { example: string; meaning: string }> = {
  listing: { example: 'L', meaning: 'L = listed, U = unlisted' },
  activity: { example: '17110', meaning: '5-digit NIC activity code (reported raw; we do not guess the industry)' },
  state: { example: 'MH', meaning: 'Registrar of Companies jurisdiction' },
  year: { example: '1973', meaning: 'Year of incorporation' },
  class: { example: 'PLC', meaning: 'PLC public, PTC private, OPC one-person, NPL/GOI/SGC/PLN others' },
  registration: { example: '019786', meaning: 'Serial number issued by the ROC' },
};

export function HelpPanel() {
  return (
    <details className="help">
      <summary>
        <span className="chev" aria-hidden="true">▸</span>
        How this works, and how far to trust it
        <span className="sub">
          Rules version {RULES_VERSION}
        </span>
      </summary>
      <div className="help-body">
        <h3>What it does</h3>
        <p>
          It checks the <b>format</b> of each identifier and <b>decodes</b> the meaning that the
          identifier itself carries. It tells you, per line, whether the format is valid, whether
          any decoded code needs a human check, and exactly which characters are wrong.
        </p>
        <p>
          It does <b>not</b> confirm that a company exists, that it is active, or that it is listed
          on a stock exchange — the identifier alone cannot prove that. There is no sign-in, no
          account, and nothing you type leaves this page: all checking happens in your browser.
        </p>

        <h3>How a CIN breaks down (21 characters)</h3>
        <table className="tier-table">
          <thead>
            <tr><th>Pos.</th><th>Segment</th><th>Example</th><th>Meaning</th></tr>
          </thead>
          <tbody>
            {SEGMENTS.map((seg) => (
              <tr key={seg.key}>
                <td className="mono">{seg.start === seg.end ? seg.start : `${seg.start}–${seg.end}`}</td>
                <td>{seg.label}</td>
                <td className="mono">{SEGMENT_DETAILS[seg.key].example}</td>
                <td>{SEGMENT_DETAILS[seg.key].meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Example: <code>L17110MH1973PLC019786</code> → listed · industry 17110 · Maharashtra ·
          1973 · public limited · registration 019786.
        </p>
        <p>
          <b>There is no check digit.</b> A CIN cannot be verified by arithmetic, and a
          well-formed CIN is not proof that the company exists. We deliberately do not invent a
          checksum.
        </p>

        <h3>LLPIN format</h3>
        <p>
          An LLPIN is <code>AAA-1234</code>: three letters, a hyphen, four digits (8 characters
          including the hyphen). It encodes <b>nothing else</b> — no state, no year, no company
          type. We report only the series and serial, and we never guess the rest.
        </p>

        <h3>The four verdicts</h3>
        <ul>
          <li><span className="badge ok"><span className="dot" />Valid format</span> — structure is correct and every code is attested in our MCA sample.</li>
          <li><span className="badge warn"><span className="dot" />Valid format · check</span> — structure is correct; something is worth a human glance (for example a listed mark on a private company).</li>
          <li><span className="badge review"><span className="dot" />Code unverified</span> — the format is correct, but a state or company-type code is not yet attested in our evidence, so we will not claim it is right or wrong.</li>
          <li><span className="badge bad"><span className="dot" />Invalid</span> — the format is broken. The message names the exact position and the exact characters.</li>
        </ul>

        <h3>Evidence tiers</h3>
        <p>
          Codes are only labelled when we have evidence. <b>Tier A</b> codes are attested in
          real MCA records or MCA-derived listings (retrieved 30 Dec 2026). <b>Tier B</b> codes appear in
          published sources but are not yet attested in our sample, so they get a footnote instead
          of a silent pass. Unknown codes get <b>Code unverified</b> — never a fake pass.
        </p>
        <table className="tier-table">
          <thead>
            <tr><th>Tier</th><th>State / ROC codes</th><th>Company type codes</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><b>A</b></td>
              <td className="mono">{tierAStates.map((s) => s.code).join(' ')}</td>
              <td className="mono">{tierAClasses.map((c) => c.code).join(' ')}</td>
            </tr>
            <tr>
              <td><b>B</b></td>
              <td className="mono">{tierBStates.map((s) => s.code).join(' ')}</td>
              <td className="mono">{tierBClasses.map((c) => c.code).join(' ')}</td>
            </tr>
          </tbody>
        </table>

        <h3>Known limits, stated plainly</h3>
        <ul>
          <li><b>No live MCA lookup.</b> We do not query MCA or any registry, so we cannot confirm existence, current status, or the current registered office.</li>
          <li><b>Codes can change.</b> A company's CIN can be re-issued when its ROC, state, listing status, type or industry changes. A CIN decoded today may not match an older document.</li>
          <li><b>New ROC codes.</b> DC, UW, MR, ME and WR came into use on 16 Feb 2026 and existing companies were re-mapped, so a new code with an old year can be legitimate.</li>
          <li><b>Industry code reported raw.</b> NIC 2004 and NIC 2008 numbering differ; we show the digits and do not guess the activity.</li>
          <li><b>Input is one identifier per line.</b> Commas and semicolons are rejected, not silently split. We offer a non-destructive “Split into lines” button when we can see a clean split.</li>
        </ul>

        <h3>Sources</h3>
        <p>
          MCA Company Master Data via data.gov.in (dataset updated 13 Oct 2026, 37,38,721 records;
          Government Open Data Licence), MCA instruction kits for SPICe+ Part A and FiLLiP, and
          published CIN/LLPIN format references. Full provenance is in the repository at{' '}
          <code>docs/sources.md</code>.
        </p>
      </div>
    </details>
  );
}
