# Architecture

## 1. Principles

1. **Honesty over coverage.** The tool must never claim more than the identifier
   can prove. Unknown codes get *Code unverified*, not a guessed pass; unattested
   industry codes are reported raw, not decoded by guessing NIC editions.
2. **Privacy by construction.** No backend exists. The production CSP
   (`connect-src 'none'`) makes network exfiltration impossible, not just unlikely.
3. **Evidence-versioned rules.** Every structural rule and registry entry is
   frozen in a versioned rulebook (`RULES_VERSION = 2026-12-30.4`) displayed in
   the UI, so a verdict can always be traced to the rules that produced it.
4. **No silent mutation.** Input is never auto-corrected (`O`→`0`, `I`→`1`,
   missing hyphen insertion). We flag, explain, and — only where the intended
   value is unambiguous — offer a one-click, non-destructive suggestion.
5. **Deterministic and testable.** Pure functions in, `RowResult`/`BatchResult`
   out. The same input always yields the same verdict; the golden corpus locks
   behaviour against real MCA records.

## 2. System shape

Single-page Vite + React + TypeScript app, deployed as static assets (Vercel;
any static host works because the base path is relative `./`).

```
┌──────────────────────────── browser ────────────────────────────┐
│  UI (React)                                                     │
│   App ── ResultsTable ── components (badges, highlight, …)      │
│   HelpPanel (rules, tiers, limits — in-app documentation)       │
│        │ calls                                                  │
│        ▼                                                        │
│  engine/  normalize ▸ detect ▸ validateCin / validateLlpin      │
│        │ uses                                                   │
│        ▼                                                        │
│  domain/  rules.ts · registries/states · registries/company-types│
│        │                                                        │
│        ▼        export/  csv.ts (RFC 4180 + injection guard)    │
└─────────────────────────────────────────────────────────────────┘
```

There is deliberately **no server, database, session, analytics or third-party
script/font**. The whole runtime dependency set is React + ReactDOM
(~83 kB gzipped JS for the production bundle).

## 3. Data flow (per line)

```
raw line ─► normalize ─► detect ─► validate ─► RowResult ─► UI / CSV
```

### 3.1 Normalize
Strip BOM/zero-width/NBSP, remove ordinary internal spaces, trim edges, uppercase
ASCII a–z. (No Unicode compatibility normalisation: full-width/Cyrillic lookalikes
are kept as-is and reported by code point.) Every change is
recorded as a normalisation flag (e.g. `NORMALISED`) so "we tidied this" is
visible in the result, never invisible. Lookalike characters (Cyrillic `А`,
full-width digits, …) are **reported with their code point** (`U+0410`), not
silently mapped to the ASCII character they resemble.

### 3.2 Detect (what kind of line is this?)
Ordered, conservative classification:

1. Exact LLPIN shape (`AAA-1234`) → LLPIN path.
2. Length 21 — or near-CIN length 17–25 with prefix `^[A-Z][0-9]{5}[A-Z]{2}` →
   CIN path, so short/long CINs still get segment-level errors.
3. Other-identifier shapes (FCRN/FLLPIN/`F` + 5 digits, PAN, GSTIN, 8-digit DIN)
   → unknown, *before* any LLPIN attempt — so `F06994` is never misread.
4. Length 6–9 containing a letter and a digit or hyphen → LLPIN attempt
   (`AAA1234`, `AAA-123`, …); bare words are unknown input. A complete
   CIN/LLPIN with one stray leading/trailing punctuation mark is rejected
   with an Extract suggestion.
5. Delimiter-joined lines (`,` `;` tab) → rejected with a **Split into lines**
   suggestion; labelled lines (`CIN: …`) → **Extract** suggestion. Suggestions
   rewrite the textarea only on user click — nothing is ever split silently.
6. Otherwise → unknown format with a specific diagnostic.

### 3.3 Validate CIN (21 characters)
Segment-by-segment per `docs/validation-rules.md`:

| Pos | Segment | Rule |
|---|---|---|
| 1 | Listing | `L` or `U` |
| 2–6 | Industry | 5 digits (reported raw) |
| 7–8 | State/ROC | registry lookup with evidence tier |
| 9–12 | Year | 4 digits; future year = error; implausible past year = soft note |
| 13–15 | Company type | registry lookup with evidence tier (`PTC`, not `PVT`) |
| 16–21 | Registration | 6 digits |

All applicable segment errors are reported together (no early length exit), and
`rawPositions` maps every error back to the exact characters in the user's
original line so the UI can highlight them in place.

Semantic soft-checks (notes, never hard errors): `L` + private type; new-2026
ROC code with pre-2026 year; LLPIN prefix beyond the issued series; year < 1850.
Deliberately **dropped** after validation review: state-code post-dates-year and
`U`+`PLC` warnings (both produce false alarms on legitimate re-issued CINs).

### 3.4 Validate LLPIN (`AAA-1234`, 8 chars incl. hyphen)
Three letters + hyphen + four digits. Encodes nothing else; decoded output is
limited to series + serial. A missing hyphen is an error with an "insert hyphen"
suggestion — never an auto-fix.

### 3.5 Batch runner
Validates **every** line (no truncation at small limits), tracks duplicates
(`duplicateOf` points at the first occurrence), and computes per-status counts.
Guards: 100,000 lines / 2,000,000 characters of line content. Checking stops
when either budget is exhausted (`guardHit`) and the UI warns visibly; later
lines are neither shown nor exported.

## 4. Verdict model

Four states, ordered by severity, each with a headline and tone:

1. `VALID` — *Valid format*
2. `VALID_WITH_NOTES` — *Valid format · check*
3. `CODE_UNVERIFIED` — *Valid format · code unverified* (short badge: "Code unverified")
4. `INVALID` — *Invalid*

Rationale (rejected alternative: a single boolean): a boolean forces rare-but-real
CINs whose codes aren't in our evidence into a false "invalid". The four-state
model separates *structure* (always decidable) from *evidence* (sometimes not),
which is the honest answer for a format checker.

## 5. Registries & evidence

`src/domain/registries/` holds state/ROC and company-type codes, each entry
carrying: code, label, tier (A/B), an evidence sample CIN where attested, and
notes/effective dates where relevant (full provenance in `docs/sources.md`).
Tier A = attested by an exact record in official MCA master data
(data.gov.in, retrieved 30 Dec 2026; 84 verified CINs, 30 LLPINs in the fixture
corpus) — with one documented exception: `CT` is attested via MCA-derived
public listings because the data.gov.in resource's Chhattisgarh rows contain
only LLPs (see `docs/sources.md`). Tier B = published sources only → footnoted.
Absent → unverified.

Known data conflict found during research and handled explicitly: one
MCA-published row (`U99999MH9999PLC009974`, year 9999) is itself malformed. It
lives in `knownBadMcaRecords` and is asserted **Invalid** by test — upstream
data is evidence, not gospel.

## 6. Export

CSV download (RFC 4180 quoting, formula-injection guard) containing **all**
checked rows regardless of the on-screen filter/page. The active
`rulesVersion` is shown in the page footer and help panel.

## 7. Security

- Production CSP injected at build time: `default-src 'self'`, `script-src 'self'`,
  `connect-src 'none'`, `object-src 'none'`, `form-action 'none'`.
- No `eval`, no remote assets, no webfonts (system font stack), inline SVG favicon.
- CSV formula-injection neutralisation for spreadsheet safety.
- Input size guards prevent self-DoS tab freezes in normal use.

## 8. Performance

- Debounced (180 ms) live validation; a 12,000-line batch validates in ~1.1 s.
- Results paginate at 100 rows; exports always include everything.
- Bundle: ~262 kB JS / ~11 kB CSS minified (~86 kB gzipped total), no code-splitting
  needed at this size.

## 9. Testing strategy

- **Golden corpus** (`tests/golden-cases.test.ts`, 87 tests): real MCA-verified
  CINs/LLPINs must validate with correct decoded meanings; the known-bad MCA row
  must be Invalid. This is the regression net against both over-strict and
  over-lax rules.
- **Adversarial suite** (`tests/adversarial.test.ts`, 28 tests): error positions,
  `PVT` vs `PTC`, Unicode lookalikes, delimiter/labelled lines, duplicates,
  empty input, 12,000-line bulk, CSV injection.
- CI runs `npm test` + `npm run build` (type-check included) on every push/PR.

The suites caught real bugs during development (near-length detection, an
other-identifier misclassification, the malformed MCA row above); fixes landed
in the engine, and assertions were only corrected where the engine's behaviour
was verified right.

## 10. Deployment

- **Vercel** (primary): `vercel.json` — Vite preset, `dist/` output, security
  headers. Import repo → deploy; pushes to `main` auto-deploy. No env vars.
- **GitHub Pages / any static host**: relative base path makes the same `dist/`
  portable.

## 11. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Users misread "valid format" as "company exists" | Headlines say *Valid format*; persistent disclaimer + in-app limits section; MCA link |
| Registry gaps for rare/new codes | Tiered evidence model; *Code unverified* instead of false invalid |
| MCA code changes over time (new ROCs, re-mapping) | Versioned rules + registries; active version shown in the UI |
| Bulk paste freezes the tab | Size guards with visible notice; debounced validation; pagination |
| Spreadsheet formula injection via exported CSV | Prefix neutralisation, tested |
| Lookalike Unicode characters pass visually | Code-point reporting in error messages |
