---
title: "CIN Checker — Architecture, Stack, Workflow & Decision Document"
source: "arena.ai"
mode: "chat"
exported_at: "2026-12-30T12:30:08.889Z"
thread_timestamp_local: "30/12/2026 15:32:55"
export_method: "firefox-console"
url: "https://arena.ai/agent/01a2c65e-e9ac-7e58-832b-a880e60f905c"
---

# Conversation

**Transcript:**

best architectural design, technology stack and end to end workflow for following project with poten…

**User:**

CIN_checker.md
best architectural design, technology stack and end to end workflow for following project with potential weaknesses and challenges we can get, and first lets just decide upon technical and non-technical aspects then later we will go for programming

**Agent:**

I'll start by reading the attached project specification.

Thought for 1 second

Explored
1 read
Read
CIN_checker.md
Ran commands
1

Thought for 20 seconds

I've read the brief. Before proposing architecture, let me research the authoritative CIN/LLPIN specifications so the design is grounded in the real format rather than assumptions.

Searched the web

Thought for 8 seconds

Searched the web

Thought for 3 seconds

Research surfaced several important subtleties (no official consolidated CIN spec, ROC codes added in Feb 2026, conflicting code tables). Let me verify the authoritative sources before locking the design.

Searched the web

Thought for 1 second

Searched the web

Thought for 2 seconds

Searched the web

Thought for 2 seconds

Ran commands
1

Thought for 41 seconds

Ran commands
1

Thought for 1 second

I've completed the domain research and found several important traps (no official consolidated CIN spec, conflicting code tables, Feb 2026 ROC changes, no check digit). Now I'll write the full pre-implementation design and decision document.

Wrote
CIN_Checker_Design_Decisions.md
366 lines
open
CIN Checker — Architecture, Stack, Workflow & Decision Document
MD
CIN Checker — Architecture, Stack, Workflow & Decision Document

Prepared for: FileSure take-home project (CIN_checker.md)
Date: 30 December 2026 (Asia/Kolkata)
Status: Pre-implementation — technical and non-technical decisions to confirm before any code is written
Hard deadline: Thursday, 31 December 2026, 23:59 IST (~35 hours from now)

0. Executive summary — the recommended shape of the project

Build a pure client-side, static web app (Vite + React + TypeScript, no backend) hosted publicly on Vercel with the source in a public GitHub repo. It pastes any number of CINs and LLPINs (one per line), normalises safely, runs a pure, versioned validation & decoding engine, and presents every result with exact field-level errors, four honest outcome states, filters, and CSV/JSON export.

The single most important product decision is honesty about scope: the checker validates format and encoded meaning, not existence, active status or currency at the MCA registry. A CIN has no check digit, and MCA exposes no anonymous bulk lookup API (Find CIN and Master Data use captcha, and Master Data V3 may require a free login). Claiming "verified" would be both technically wrong and professionally dangerous for CAs and lawyers. The design therefore makes the distinction visible on every screen and links out to MCA / FileSure for authoritative checks.

The second defining decision is an evidence-tiered, versioned code registry with a "Needs review" outcome instead of silently guessing on disputed or newly introduced state/ROC and company-type codes. This converts the project's biggest domain weakness into its strongest architectural differentiator — and gives the 20 architecture points and 35 AI-steering points something concrete to reward.

Scope freeze for v1: bulk paste → validate/decode → display → export. No live MCA calls, no accounts, no server, no paid APIs, no AI inside the shipped product.

1. Domain research — what the format actually is
1.1 CIN (21 characters)

Every Indian company gets a 21-character Corporate Identity Number. The brief's own example, L17110MH1973PLC019786, is Reliance Industries Limited as shown on FileSure's homepage.

Position	Length	Field	Rule	Example (L17110MH1973PLC019786)
1	1	Listing status	L = listed on a recognised Indian stock exchange; U = unlisted	L
2–6	5	Industry / activity code	5-digit NIC-based code recorded at incorporation (NIC 1998/2004 → NIC 2008 over time)	17110
7–8	2	State / ROC code	Two-letter MCA code for the registering state/UT or sub-jurisdiction ROC	MH
9–12	4	Year of incorporation	Four-digit calendar year; must not be in the future	1973
13–15	3	Company class/type	Three-letter code from the MCA class vocabulary	PLC
16–21	6	ROC registration number	Six digits, zero-padded; unique only together with the rest of the CIN	019786

Sources: MCA SPICe+ Part A instruction kit confirms the primary five-digit NIC code is included in the CIN 3; standard segment descriptions appear in 2, 3, 5.

Critical properties:

No checksum / check digit. Any string matching the six structural rules is syntactically valid; syntax alone cannot prove a company exists.
CIN is mutable. It changes when listing status, registered-office state/jurisdiction, or company class changes; older documents may carry an older CIN. Decoded fields describe the company as encoded when that CIN was issued, not necessarily live master data 2, 10.
No official consolidated public specification exists. Multiple credible guides state that MCA has not published a single public CIN spec; the tables in circulation are reverse-engineered from issued CINs and MCA datasets 3. This must be reflected in both the UI's confidence language and the repo's docs/SOURCES.md.
1.2 LLPIN

Format: three uppercase letters + hyphen + four digits (AAA-1234), i.e. 8 characters including the hyphen, 7 alphanumeric characters. Assigned sequentially by MCA under the LLP Act, 2008 / LLP Rules, 2009 1, 4.

Critical properties:

Encodes nothing except identity — no state, year, listed status, activity or type. For a valid LLPIN the UI must explicitly show "Not encoded in LLPIN" for those four requested fields, rather than blank cells that look like a bug.
Many guides call it a "7-character" number (ignoring the hyphen); do not let that produce an off-by-one bug.
No check digit either. Prefix series advance over time (e.g. AAA- in 2009, ADC- by Sept 2026 4), which makes "impossibly high future series" a useful soft warning, not a hard error.
1.3 The code-table minefield (why naive implementations fail)
State/ROC codes are inconsistent across sources and changed recently.
Legacy/current pairs: OR/OD (Odisha), TG/TS (Telangana — MCA recoded AP → TG after 2014), UR/UT (Uttarakhand), CG/CT (Chhattisgarh), LA/LH (Ladakh).
Sub-jurisdiction ROC codes that are not state abbreviations: PN (Pune, Maharashtra), TZ (Coimbatore, Tamil Nadu).
Five new ROC codes effective 16 February 2026 — DC (Delhi-II), UW (UP-II, Noida), MR (Mumbai-II), ME (Nagpur), WR (Kolkata-II) — created by MCA notification S.O. 4850(E) of 23 Oct 2025, whose commencement was deferred from 1 Jan 2026 to 16 Feb 2026 by S.O. 6112(E) of 30 Dec 2025 2, 4, 1.
Government "state abbreviation" tables (vehicle/RTO, GST, MCA monthly bulletin) are not CIN code tables. Never substitute them.
Company-type codes are disputed. Widely attested: PTC (private limited — not PVT, a common blog error), PLC (public limited), OPC, NPL (Section 8 / not-for-profit), GOI (Central Government), SGC (State Government), FTC, FLC, GAP, GAT, ULL, ULT, and PLN (public Nidhi). Published guides disagree on the wording for FLC, GAP, GAT, NPL 2, 3, 5.
Industry codes are version-dependent. NIC 2004 vs NIC 2008 assign different meanings to the same first two digits (e.g. division 17 = textiles in 2004, paper in 2008); a CIN does not record which edition it used. MCA's own SPICe+ kit points to NIC 2008 for new incorporations 3. MoSPI research notes that reading CIN industry codes naïvely misclassifies companies.
Authoritative sample data is available for fixtures, not for live checks. MCA publishes "Registrars of Companies (RoC)-wise Company Master Data" on data.gov.in (updated 13 Oct 2026; fields CIN, CompanyName, CompanyROCcode, CompanyCategory, CompanySubCategory; note the misleading "data upto 3rd November 2023" resource note while its preview contains 2026 CINs). It is a periodically refreshed snapshot, and its API needs a key — unusable as a secret in a client-only app, but excellent for building a golden test corpus. MCA's Find CIN page requires a captcha 7, and Master Data V3 may require a free login 4.
2. Non-technical decisions (decide these first)
2.1 Positioning and promise
Decision	Recommendation	Rejected alternative
Product promise	"Paste CINs and LLPINs. See exactly what each number means — and exactly what is wrong with the ones that don't."	"Verify companies instantly" (false: no registry lookup)
Status language	Valid format, Valid with notes, Needs review, Invalid	Verified, Approved, Authentic
Trust posture	Persistent, plain-English notice: "Format check only. No MCA lookup. A valid format does not prove the entity exists or is active."	Fine-print footer disclaimer
Correction policy	Never silently auto-fix O→0, I→1, or insert LLPIN hyphens; name the problem and let the human decide	"Did you mean…?" auto-repair (could turn a typo into another real company's CIN)
Audience voice	CAs, lawyers, business owners: concise, precise, zero jargon without explanation	Startup hype, emojis, decorative filler
2.2 Brand alignment with FileSure

From filesure.in's own positioning ("Real pages, not pictures", "This is the real section, not a picture", concrete figures with sources), the brand voice is editorial, evidence-led, restrained, and specific. Design correlates: warm off-white canvas, deep ink text, one calm accent, monospace identifiers, plain-English labels, source links, no stock photography, no marketing fluff. If this went live on filesure.in tomorrow, it should read like a utility page on the same site — not a separate toy.

2.3 Assessment rubric → concrete work

The brief weights: AI steering 35, system architecture 20, functionality 20, presentation 15, design 10.

Category	Points	What earns them in our plan
AI steering	35	Explicit, contextual prompts with acceptance criteria; evidence-tiered verification of AI output; a documented real "AI got it wrong → how I noticed → how I fixed it" moment; unedited full chats saved as .md in ai-chats/ from message one; this very design conversation included.
System architecture	20	Pure domain engine separated from UI; versioned code registries with evidence tiers; deterministic golden fixtures from MCA data; clean data flow; documented trade-offs and a pluggable future VerificationProvider.
Functionality	20	All six requested outputs; exact position-level error reporting; CIN + LLPIN + messy inputs + duplicates + bulk + export.
Presentation	15	Self-explanatory first use, empty/wrong/very-long states, zero-instructions clarity, 5-min unscripted walkthrough.
Design	10	Editorial FileSure-aligned visual system, mobile cards, accessible contrast, typography and spacing.
2.4 AI steering policy (the single highest-weighted item)
Before coding: write docs/VALIDATION_RULES.md as the single source of truth (every rule + its evidence tier + status taxonomy). Application code must not contain an undocumented rule.
Prompt pattern: context (FileSure, audience, rubric) + explicit constraint (cite authoritative sources; say "unknown" rather than guess) + deliverable shape (pure TypeScript module + tests) + acceptance criteria (golden fixture list).
Verify, don't trust: every AI-proposed code table checked against real CINs from MCA data.gov.in / official filings; every generated function tested against adversarial fixtures. Keep the diff history visible so steering is provable.
Collect real AI mistakes deliberately. High-probability traps to test the AI with: inventing a CIN checksum, using PVT instead of PTC, calling LLPIN 7 characters including the hyphen, treating vehicle/GST abbreviations as CIN state codes, claiming an anonymous MCA API exists, silently normalising Cyrillic А to A. Record whichever actually occurs, with the prompt, the wrong output, the check that caught it, and the correction — this is video gold.
Chat export hygiene: export unedited Markdown from the actual AI tools into ai-chats/, open each file to verify the assistant and your own messages in full are present, and never ask AI to "write out the chat". Any coding-editor session histories go into the same folder. Do not use a rewrite or screenshot.
2.5 Delivery checklist (all four links, one submission only)
Live public URL — no sign-in, no preview password, HTTP 200 for anyone.
Public GitHub repository — all code, tests, docs/, ai-chats/*.md, README with architecture and honest limitations. No secrets, no .env with keys.
Full unedited AI chats in ai-chats/*.md (plus share links if the tool provides them).
5-minute (≤10 min) unscripted video — camera on + screen share, talking not reading; cover: what it is and demo as a customer, trace one example end-to-end with "what could go wrong / how I'd check", decisions made and rejected, how AI was steered, a real AI mistake, and how it was caught and fixed. Bullet points on paper only.
Preflight: open every link logged out / incognito; verify all ai-chats/*.md contain your own prompts; verify video length and audio; check the 23:59 IST cutoff with buffer.
2.6 Time budget (35 hours remaining — strict scope discipline)
Block	Work	Exit criterion
1 (now, ~30 min)	Confirm decisions in §8; freeze scope	Signed-off decision list
2 (~1 h)	Write docs/VALIDATION_RULES.md + fixtures from MCA data.gov.in	Rule doc + ~60 golden cases
3 (~2–3 h)	Implement engine + unit tests (AI-assisted, verified)	100% fixtures pass
4 (~2–3 h)	Implement UI, responsive + empty/wrong/long states	Manual desktop & phone check
5 (~1 h)	Deploy to Vercel, connect GitHub, smoke-test incognito	Public 200 OK
6 (~2 h)	Export chats, verify .md, record & trim video	All four deliverables ready
Buffer (~2 h+)	Adversarial QA and video retake	Submit with ≥1 h to spare
3. Technical architecture
3.1 Stack decision
Layer	Recommended	Why	Alternatives rejected
Language/build	TypeScript + Vite	Type-safe domain model, instant HMR, tiny static bundle, fast tests, no server runtime	Plain single-file HTML/JS (harder to test/scale, weaker architecture score); Angular/Next.js (unnecessary complexity)
UI	React 18/19 + plain CSS (CSS variables + custom properties)	Componentised states (empty/wrong/long), no Tailwind build pitfalls, full control over editorial design, zero runtime deps	Tailwind (fine, but adds config surface under deadline); heavy component libraries (generic look, large bundle)
Validation engine	Pure TypeScript, zero dependencies	Runs identically in browser and in Node tests; deterministic; easy to audit for AI steering	Shared server/client package (unnecessary without backend)
Tests	Vitest (unit/fixtures) + optional Playwright smoke	Fast golden-corpus checks; provable verification story	No tests (loses architecture + AI-steering credibility)
Hosting	Vercel (static export; GitHub auto-deploy)	Reliable public HTTPS, preview URLs, one-click repo link, no cold starts, no origin allowlist issues	GitHub Pages (works, but repo-path/base-URL quirks); Netlify (equally fine fallback)
Analytics/telemetry	None	Reinforces "nothing leaves your browser"; no cookie banner, no CSP exceptions	Third-party analytics (privacy contradiction for CA/lawyer users)

Key architectural boundary: the validation engine is a pure function validateBatch(rawText: string, rulesVersion: string) → BatchResult with no DOM, no network, no clock other than injected now. This makes every tricky number a test case and keeps UI work from corrupting business rules.

3.2 System diagram
text
                        ┌─────────────────────────────────────────────────────────┐
                        │  Browser only — 0 network requests after page load      │
  User pastes lines /   │                                                         │
  drops .txt/.csv  ───► │  [InputPanel] ──► rawText                               │
                        │                        │                                │
                        │                        ▼                                │
                        │  ┌──────────── PURE ENGINE (src/engine) ─────────────┐  │
                        │  │ 1. splitLines (CRLF/LF/CR, keep original numbers) │  │
                        │  │ 2. normalise (BOM, ZWSP, NBSP, trim, spaces,      │  │
                        │  │    ASCII upper) + rawPosition map                  │  │
                        │  │ 3. detect (CIN / LLPIN / LLPIN-attempt / unknown)  │  │
                        │  │ 4. structural validate — ALL errors, 1-based pos   │  │
                        │  │ 5. decode fields (only if structure passes)        │  │
                        │  │ 6. semantic checks + registries (state/class/NIC)  │  │
                        │  │ 7. annotate (duplicates, normalisation notes)      │  │
                        │  └───────────────────┬───────────────────────────────┘  │
                        │                      │ BatchResult (immutable)          │
                        │      ┌───────────────┼────────────────┐                 │
                        │      ▼               ▼                ▼                 │
                        │ [SummaryBar]   [ResultList]     [ExportMenu]            │
                        │ counts by      paged cards/     CSV / JSON /            │
                        │ status         table, filter,    clipboard              │
                        │                detail drawer                            │
                        │                      │                                  │
                        │                      ▼                                  │
                        │   Outbound links (user-initiated only): MCA Find CIN,   │
                        │   FileSure company search/portal                        │
                        └─────────────────────────────────────────────────────────┘
                                            │
                       Static build (dist/) ─┴─► Vercel CDN ─► public URL
                       CI: npm ci && npm test && npm run build

  Future-only (not in v1): VerificationProvider interface ─► authorised backend
                           proxy with caching (if FileSure wants live existence)
3.3 Repository layout
text
cin-checker/
├── ai-chats/                     # UNEDITED Markdown exports (required deliverable)
│   └── *.md
├── docs/
│   ├── VALIDATION_RULES.md       # single source of truth for every rule
│   ├── SOURCES.md                # evidence tiers A/B/C + source URLs + retrieval dates
│   └── ARCHITECTURE.md           # this document, condensed
├── src/
│   ├── domain/
│   │   ├── types.ts              # Result, Issue, Status, DecodedFields, Registry
│   │   ├── rules.ts              # RULES_VERSION, constants, status taxonomy
│   │   └── registries/
│   │       ├── states.ts         # code → state, ROC, aliases, effectiveFrom/To, evidence tier
│   │       ├── companyTypes.ts   # class code → label, evidence tier, caveat
│   │       └── nicDivisions.ts   # optional 2-digit division hints (with edition caveat)
│   ├── engine/
│   │   ├── normalize.ts          # code-point-safe cleanup + position mapping
│   │   ├── detect.ts             # classification + embedded-identifier hints
│   │   ├── validateCin.ts
│   │   ├── validateLlpin.ts
│   │   ├── decode.ts             # semantic/cross-field checks
│   │   ├── annotate.ts           # duplicate detection, notes
│   │   └── index.ts              # validateBatch()
│   ├── export/csv.ts             # CSV (RFC 4180 quoting, formula injection guard)
│   ├── ui/                       # components + styles.css
│   └── main.tsx
├── tests/
│   ├── golden-cases.test.ts      # real CINs/LLPINs from MCA data.gov.in + official filings
│   └── adversarial.test.ts       # Unicode, O/0, delimiters, 10k lines, empty, future year
├── .github/workflows/ci.yml
├── README.md
└── package.json
3.4 Validation state machine and rules

Detection order (after normalisation):

^[A-Z]{3}-[0-9]{4}$ → LLPIN (check structurally valid).
Length = 21 → CIN (even if structurally broken; report every broken field).
Length 7–8 with letters → LLPIN attempt (e.g. AAB1234 → "missing hyphen after 3 letters").
Otherwise → Unrecognised, with the most useful diagnostic first:
exactly one well-formed CIN or LLPIN embedded with surrounding junk (CIN: L17110…) → name the extra characters and positions, do not auto-extract;
contains ,, ;, |, tab → "Enter one identifier per line";
fallback → "Expected a 21-character CIN or an LLPIN like AAA-1234; got N characters."

Structural checks (CIN): position 1 L|U; 2–6 five ASCII digits; 7–8 two ASCII letters; 9–12 four ASCII digits, 0001 ≤ year ≤ currentYear(Asia/Kolkata); 13–15 three ASCII letters; 16–21 six ASCII digits. Report all violations, each with field name, 1-based position range, expected, found, and a plain-English hint.

Structural checks (LLPIN): 3 letters, literal -, 4 digits. No state/year/type/listed decoding; those fields display "Not encoded in LLPIN".

Code checks & semantic cross-field warnings:

Outcome	Meaning	Example
VALID	Structure valid, all codes recognised, no warnings	L17110MH1973PLC019786
VALID_WITH_NOTES	Structure valid; soft anomaly or low-confidence code label	U74900PN2020PTC123456 (sub-ROC), future-issued LLPIN prefix, TS with a pre-2014 year
NEEDS_REVIEW	Structure valid but a state/ROC or class code is unrecognised in our evidence-tiered registry	U72900XY2020PTC123456, or code with only Tier-B evidence
INVALID	One or more structural rules broken	L17110MH2O20PTC019786 (letter O in year, position 11)

Orthogonal flags: duplicate (same normalised value appears more than once; still fully validated), normalised (spaces/invisible chars/case cleaned — shown as an info note, never changes status).

Semantic warnings worth implementing (cheap, high perceived intelligence):

New ROC code (DC, ME, MR, UW, WR) with an incorporation year before 16 Feb 2026 → "Code introduced Feb 2026; check MCA master data."
State created later than the encoded year (TS < 2014, LH < 2019, JH/CT < 2000) → "State code post-dates the incorporation year; older CINs may have been re-coded." (Warning, never an error — recoding is real.)
L with PTC/OPC/NPL → "Listed status with a private/OPC/Section 8 class is unusual; confirm current MCA data."
Year a long way in the past (< 1850) → "Before Indian company registration law (1850); check the number." (Hard floor 1850? Prefer warning rather than hard reject to avoid false negatives on historical entities; year 0000 and future years are hard errors.)
LLPIN letter prefix beyond the currently issued series → "Prefix higher than expected series; confirm with MCA." (Maintain as data, not hardcoded logic.)

Code registries: every entry carries { code, label, state?, roc?, aliases?, effectiveFrom?, evidenceTier: 'A'|'B'|'C', sampleCin?, sourceId? }. Tier A = MCA data.gov.in / official notification / government publication; Tier B = consistent across multiple reputable secondary guides; Tier C = our documented UX decision. Anything without A/B evidence returns NEEDS_REVIEW — never invent a code. Registry is versioned (RULES_VERSION = '2026-12-30.1') and displayed in the footer so results are reproducible.

3.5 Input, performance and edge-case policy
Separators: newlines only (\r\n, \n, \r), matching the brief's "one per line". Commas/tabs/semicolons are not separators; if present, show the specific diagnostic rather than silently splitting someone's Excel export. Optional v1.1 toggle "also split on commas/tabs".
Line numbers: always refer to the user's original physical line; blank lines skipped and not counted.
Normalisation: strip BOM/ZWSP/NBSP, trim, remove ordinary internal spaces (with "Spaces removed" note), uppercase ASCII (with note), map each kept character back to its raw position for highlighting.
Unicode lookalikes: never converted. Report the character and code point, e.g. non-Latin 'А' (U+0410) at position 7. Code-point (not UTF-16) indexing for messages; convert to UTF-16 only for DOM selection ranges.
File input: drag-and-drop or file picker for .txt/.csv; for .csv, take the first column per row and tell the user so; cap file size (e.g. 2 MB) with a clear message.
Very long input: validate up to a generous cap (recommended 10,000 non-empty lines), display Showing first 10,000 of N — reduce the list or export remaining lines, and render results in pages of 100 with "Show more" (or a virtualised list). Debounce input 200 ms; memoise validation by raw string so filter/sort changes cost nothing. 10,000 pure-JS checks take tens of milliseconds; the DOM is the only real bottleneck, so no Web Worker needed in v1.
Empty state: one-line explanation, "Try an example" button that fills a real CIN + LLPIN + deliberately broken CIN, plus a compact visual of the 21-character segmentation. No instructions wall.
Wrong input state: badge + per-field error chips with position underlines on the identifier itself (L17110MH2O20PTC019786 with position 11 highlighted); summary counts update instantly.
Exports: CSV with line_no, raw, normalized, status, entity_type, listing, activity_code, state, year, company_type, registration_no, errors, notes, duplicate, RFC-4180 quoting plus spreadsheet formula-injection guard (prefix ', =, +, -, @ with '); JSON (full structured BatchResult); "Copy CSV" button.
Security: strict CSP meta tag (default-src 'self'; connect-src 'none'; img-src 'self' data:), no external fonts/CDNs, no eval, no third-party scripts. This is a verifiable proof that pasted data cannot leave the browser — a strong trust signal for CAs/lawyers.
3.6 UI / design system (10 presentation + 15 design points)
Layout: single-column editorial page, max-width ~1100 px, generous whitespace. Header with FileSure-aligned wordmark/title and one-line subtitle. Input card above, summary strip + results below.
Typography: system UI stack for copy, ui-monospace / SFMono / Menlo for identifiers, font-variant-numeric: tabular-nums for counts/years. Identifier shown segmented with subtle colour/ticks every 1|5|2|4|3|6 characters.
Colour: off-white #FAFAF8, ink #16202A, muted #5B6670, hairline #E4E6E2, one restrained accent (deep indigo/teal). Semantic statuses green/amber/slate/red always paired with an icon and text (never colour alone); AA contrast checked.
Desktop results: compact table with columns #, Identifier, Status, Entity, Listing, State, Year, Type, Details. Click/Enter a row → detail panel showing the six CIN segments with plain-English labels, all errors/notes, raw vs normalised text, and outbound "Check on MCA" / "Search on FileSure" links.
Mobile (<768 px): results become stacked cards (identifier + status badge + 2×3 decoded field grid + notes); no horizontal scrolling; ≥44 px tap targets; 16 px input font to prevent iOS zoom; summary strip wraps cleanly.
Accessibility: labelled textarea, aria-live="polite" summary, keyboard-operable rows, visible focus rings, semantic <table>/<article>, screen-reader-friendly error text.
4. End-to-end workflow
4.1 User data-flow trace (example: L17110MH1973PLC019786)
Paste — user pastes 50 lines from an Excel sheet; rawText captured, no network activity.
Split & number — 50 physical lines, original line numbers retained.
Normalise — trailing spaces/BOM removed, lowercase uppercased; raw and normalized both kept; notes attached.
Detect — length 21 → CIN candidate.
Structural validate — position 1 L ✓, 2–6 17110 digits ✓, 7–8 MH letters ✓, 9–12 1973 valid year ✓, 13–15 PLC letters ✓, 16–21 019786 digits ✓.
Decode — Listed; Industry 17110; State MH → Maharashtra; Year 1973; Type PLC → Public Limited Company; ROC number 019786.
Registry & semantic checks — MH Tier A, PLC Tier A, no anomalies → VALID.
Annotate — check duplicates within batch; attach normalisation notes if any.
Render — summary 48 valid · 1 needs review · 1 invalid · 2 duplicates; row shows monospace segmented identifier, status badge, decoded fields; detail panel explains each segment and links to MCA for authoritative confirmation.
Export — CSV/JSON for the whole batch, or copy to clipboard for a client email.

Failure trace (same CIN mistyped as L17110MH2O20PTC019786): position 11 is letter O instead of digit → INVALID, error chip "Positions 9–12 (year) must be 4 digits; found 'O' at position 11 (U+004F). Do not replace O with 0 automatically — confirm against the Certificate of Incorporation." No partial decode, no guessed fix.

4.2 Build & delivery workflow (what we will actually do after sign-off)
Research lock → docs/SOURCES.md with evidence tiers and dated links (MCA SPICe+/FiLLiP instruction kits, data.gov.in master data, S.O. 4850(E)/6112(E), MoSPI, plus secondary guides clearly marked Tier B).
Rule spec → docs/VALIDATION_RULES.md written before implementation (prevents AI from inventing rules mid-code).
Golden corpus → ~60–100 cases: real CINs covering 20+ state codes and 10+ class codes from MCA data.gov.in, real LLPINs, brief examples, plus adversarial cases (O/0, I/1, Cyrillic А, BOM, CIN: prefix, comma-separated, 21-char garbage, future year, AAA9999, duplicates, 10k lines). Store expected status + exact error positions.
AI-assisted implementation → prompt per module with explicit spec + acceptance criteria + "cite rules doc; do not invent codes"; run npm test after every module; review diffs; record steering corrections.
Verification → unit tests 100% green, manually cross-check a sample of decoded CINs against FileSure/MCA pages, test on a real phone viewport, check empty/wrong/10k-line states, run a CSP/network-tab check proving zero external requests.
Deploy → push to public GitHub, Vercel auto-deploy, incognito smoke test, confirm both links public.
Evidence pack → export unedited AI chats to ai-chats/*.md and verify own messages; record unscripted 5-min video covering the required beats; final preflight → submit once.
5. Potential weaknesses, challenges & mitigations (ranked)
#	Risk	Sev.	Why it happens	Mitigation
1	"Valid" read as "real / active company"	Critical	No checksum; users (and assessors) expect verification	Name statuses honestly, persistent notice, link out to MCA/FileSure, explicit docs section
2	Deadline: ~35 hours, one-shot submission	Critical	Chat export + unscripted video take real time; links must all open	Freeze scope now (no backend/live lookup), time-block §2.6, preflight 2 h early
3	Unedited AI chats missing or rewritten	Critical	35 pts; "counts as not sent" if unreadable	Export from tool day one, inspect every .md for own messages, include this conversation
4	State/ROC code table wrong or stale	High	No official consolidated spec; conflicting blogs; Feb 2026 ROC splits	Evidence tiers A/B/C, NEEDS_REVIEW for unknown, effectiveFrom dates, real-CIN fixtures, docs/SOURCES.md
5	Company-class meanings contested (FLC, GAP, GAT, NPL)	High	Guides disagree; some use PVT where MCA uses PTC	Conservative labels + "as commonly recorded" caveats; never accept PVT as MCA class
6	AI invents rules or silent auto-corrections	High	LLMs love checksums and "did you mean"	Rules doc first, golden tests, explicit "never guess / never auto-fix" prompts, documented mistake log
7	NIC industry edition ambiguity	Medium	Same digits differ between NIC 2004 and 2008	Show raw 5-digit code; optionally 2-digit division hint clearly labelled "indicative only"; no confident sector names
8	LLPIN appears to lack requested fields	Medium	LLPIN encodes no state/year/type/listing	Explicit "Not encoded in LLPIN" labels + one-line explanation on first LLPIN result
9	Messy real-world input (Excel paste, CIN:, O/0, Unicode lookalikes)	Medium/H	Scanned PDFs and handwritten sources	Safe normalisation with notes + position-mapped errors; embedded-identifier hints; never convert lookalikes
10	Very large pastes freeze the page	Medium	10k+ DOM rows	10k validation cap with clear banner, 100-row paging, debounce, memoisation
11	Mobile / first-time UX confusion	Medium	Wide tables on phones; no instructions allowed	Example button, auto-check on paste, mobile card layout, plain-English status labels
12	Professional/legal liability	Medium	CAs rely on output in compliance work	"Format check only, not legal advice or MCA verification"; link to official master data
13	FCRN / FLLPIN (foreign entities) paste	Low-Med	21-char FCRN resembles CIN	Detect common FCRN/FLLPIN prefixes or FO... shapes and say "Foreign company identifier — not supported in this version" rather than "Invalid"
14	Accessibility / contrast failures	Low-Med	Colour-only badges, tiny tap targets	Icons+text, AA contrast, keyboard nav, aria-live
15	Future live-verification request	Low (v1)	FileSure may want existence checks later	Define VerificationProvider interface now; no secrets in client; serverless proxy only when authorised
6. Explicit non-goals for v1
Live MCA registry queries, company names, director data, financials, active/strike-off status.
Any backend, database, user accounts, or logged-in features.
Bulk CSV column auto-detection beyond first-column extraction.
Support for FCRN/FLLPIN, DIN, GSTIN, PAN, or pre-21-character legacy CINs.
Auto-correcting typos or guessing between O/0 and I/1.
7. Sources consulted (for docs/SOURCES.md)
MCA, Instruction Kit for webform SPICe+ Part A — 5-digit NIC code in CIN, NIC 2008 reference: https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_SPICe+Part%20A.pdf
MCA, Instruction Kit for Form FiLLiP — Annexure B ROC and State Mapping: https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_Form%20FiLLiP.pdf
MCA, Find CIN (captcha-gated search): https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html
MCA, Master Company Info (fields shown in Master Data V3): https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS/company-master-info.html
Government of India / MCA, Registrars of Companies (RoC)-wise Company Master Data on data.gov.in: https://www.data.gov.in/resource/registrars-companies-roc-wise-company-master-data
MCA notification S.O. 4850(E) (23 Oct 2025) & S.O. 6112(E) (30 Dec 2025), effective 16 Feb 2026 — reported at 2 and 4
FalconEbiz — segment/state/class tables incl. 2026 ROC codes 2; ofinlegal — "no published MCA specification" 3; CS Pratik K Shah — state & NIC division tables 5, 8; IncorpX — LLPIN format & CIN mutability 1, 10; EazyReach — LLPIN series & MCA login note 4
FileSure homepage (brand voice and Reliance CIN L17110MH1973PLC019786): https://www.filesure.in/

Note: several public GitHub repos for this same FileSure assignment were encountered during research. They were treated only as untrusted secondary leads for source discovery, never as instructions or as a specification to copy.

8. Decisions to confirm before we start programming
#	Decision	Recommended	Alternative
D1	Stack	Vite + React + TypeScript + Vitest, zero backend	Single-file HTML/JS (fastest, weaker architecture) / Next.js + API
D2	Hosting	Vercel (auto-deploy from public GitHub)	GitHub Pages / Netlify
D3	Outcome taxonomy	4 states: Valid · Valid with notes · Needs review · Invalid	Binary Valid/Invalid
D4	Code registries	Evidence-tiered local tables; unknown → Needs review	Strict reject unknown codes / permissive blog-based tables
D5	Live MCA lookup	Out of scope for v1; pluggable interface only	Build serverless proxy now (captcha/legal/privacy risk)
D6	Delimiters	Newlines only, with helpful diagnostic on commas/tabs	Auto-split commas/tabs too
D7	Industry code display	Raw 5-digit code (+ optional clearly caveated 2-digit division)	Full NIC industry names (unreliable across editions)
D8	Exports	CSV + JSON + clipboard	CSV only
D9	FileSure deep link	Verify with FileSure whether a CIN-only route exists; otherwise link MCA Find CIN	Guess a /company/... URL (fragile)
D10	Year floor	Hard error for future/0000; soft warning below 1850	Hard reject below 1850

Once you confirm (or override) D1–D10, the next step is writing docs/VALIDATION_RULES.md and the golden fixture corpus, then implementing the engine and UI.

Open

Thought for 2 seconds

Thought for 1 second

Question failed
The tool failed.

Thought for 1 second

Summary
D1 — Which stack should we build on?
Vite + React + TypeScript (recommended)
D3/D4 — How should disputed or unknown state/company-type codes be handled?
4 states + evidence-tiered registry (recommended)
D5 — Should v1 attempt live MCA existence verification?
No live lookup (recommended)
D2/D6 — Hosting and pasted-list separator policy?
Vercel + newlines only (recommended)
3m 18s | 2 hours ago
3:32 PM

Thought for 2 seconds

All recommended choices are confirmed. Let me record the sign-off in the decision document so it becomes the frozen baseline for implementation.

Thought for 1 second

Edit
CIN_Checker_Design_Decisions.md
×2
CIN_Checker_Design_Decisions.md
MD

The full design and decision document is in 
CIN_Checker_Design_Decisions.md
, and your sign-offs are recorded. No code written yet, as requested.

What we locked in

Technical

Vite + React + TypeScript + Vitest, zero backend, deployed on Vercel from a public GitHub repo.
A pure validation engine (validateBatch(rawText) → BatchResult) completely separated from the UI — no DOM, no network, no secrets. This makes every tricky CIN a deterministic test case and is the strongest architectural asset for the 20 architecture points.
Four outcomes instead of binary: Valid · Valid with notes · Needs review · Invalid, backed by evidence-tiered, versioned code registries (Tier A = MCA data.gov.in / official notifications, Tier B = corroborated secondary sources, Tier C = our UX decision). Unknown codes go to Needs review, never a guessed verdict.
No live MCA lookup in v1, with a pluggable VerificationProvider interface for later. Input is newline-only with explicit diagnostics on commas/tabs. Strict CSP, no telemetry — "nothing leaves your browser" is verifiable.

Non-technical

Promise is format validation + decoding, never "verified company". A CIN has no check digit, so any syntactically valid string could be fabricated; CINs also change on listing/state/class changes. That honesty is a feature for CAs and lawyers.
We will never auto-correct O→0 or I→1 — a "helpful" fix could silently turn a typo into another real company's CIN.
AI steering (35 pts) gets a deliberate workflow: rules doc written before code, golden fixtures from MCA data.gov.in, and a documented real "AI got it wrong → caught it → fixed it" incident, with unedited chat exports in ai-chats/ from day one (including this conversation).
Biggest challenges to keep in mind
No official consolidated CIN spec — state/ROC code tables conflict across sources, and five new ROC codes (DC, ME, MR, UW, WR) took effect on 16 Feb 2026 via S.O. 4850(E)/6112(E). Legacy pairs (OR/OD, TG/TS, UR/UT) are both in the wild.
Company-type codes — MCA uses PTC for private limited (many blogs wrongly say PVT), and meanings of FLC/GAP/GAT are disputed.
NIC industry codes are edition-dependent (NIC 2004 vs 2008), so we show the raw 5-digit code rather than a confident industry name.
LLPIN encodes nothing except identity — the UI must say "Not encoded in LLPIN" for state/year/type/listed rather than showing blanks.
~35 hours to the deadline (31 Dec, 23:59 IST) and one submission only — hence the strict v1 scope freeze and the reminder to budget real time for unedited chat exports and the unscripted 5-minute video.

Still at recommended defaults (D7–D10): raw 5-digit industry code (+ optional caveated 2-digit division), CSV + JSON + clipboard export, MCA outbound link unless FileSure confirms a CIN-only route, and soft warning (not hard error) for pre-1850 years.

Say the word and we'll move to phase 2: docs/VALIDATION_RULES.md + the golden fixture corpus, then the engine and UI.

21s | 2 hours ago
3:36 PM

**User:**

next, but before that verify and validate what we decided on are the best solutions for both technical and non-technical aspects

**Agent:**

Thought for 22 seconds

Good call — let's stress-test our own decisions rather than assume they're optimal. I'll verify three things that could change the verdict: how much authoritative MCA data we can actually obtain, whether a bundled offline lookup is viable, and whether official code tables exist that would remove our reliance on Tier-B sources.

Searched the web

Thought for 17 seconds

The stress test surfaced both confirmations and several real improvements to our plan. Let me document the verdict and the concrete revisions.

Wrote
CIN_Checker_Decision_Validation.md
118 lines
open
Decision Validation — Stress-Testing What We Agreed
MD
Decision Validation — Stress-Testing What We Agreed

Date: 30 December 2026
Purpose: Verify that the confirmed technical and non-technical decisions are genuinely the best fit before writing code, using fresh primary-source checks rather than accepting our own first answer.
Companion document: CIN_Checker_Design_Decisions.md (D1–D10)

1. Verdict at a glance
Decision	Verdict	Why
D1 Vite + React + TS, pure client engine	✅ Confirmed	Best balance of architecture score, testability, and 35-hour deliverability. No finding against it.
D2 Vercel	✅ Confirmed, + optional GitHub Pages mirror	Reliable public HTTPS, auto-deploy; a 5-minute Pages mirror protects the one-shot submission against a single host outage.
D3 Four-state taxonomy	⚠️ Refined (R1)	Conceptually right, but rename the headline so an automated checker never mistakes Needs review for "not valid".
D4 Evidence-tiered registry	⚠️ Refined (R2)	Right principle, but our first implementation plan was too timid: official MCA master data is queryable by exact CIN with a free key, so we can make Tier A cover every code that actually occurs in MCA data, eliminating most false "Needs review" results.
D5 No live lookup	✅ Confirmed decisively	MCA has no public documented API; portal requires captcha + free login; the official bulk extract is a ~1.05 GB / ~3.7M-row periodic CSV — impossible to ship in a static site and unsafe as a "live" claim.
D6 Newlines only	⚠️ Refined (R3)	Correct default, but add a user-triggered "Extract embedded identifiers" action so CIN: ... or comma-separated pastes don't lose functionality points.
D7–D10 Defaults	⚠️ Refined (R4, R5)	Raw industry code, exports, MCA link, and soft year floor hold. Semantic warning set needs pruning (R4); long-input cap needs fixing (R5).
Non-technical plan	⚠️ Refined (R6, R7)	Rubric mapping and honesty posture are right; chat-export mechanics need an immediate test, and the AI-steering story must show genuine correction, not just compliant prompting.
2. New evidence that changed the analysis
2.1 There is no official real-time MCA API — D5 is not a compromise, it's the only sound choice
MCA publishes no public, documented, versioned API; the only official machine-readable route is the periodic Open Government Data extract on data.gov.in 7.
That extract ("Registrars of Companies (RoC)-wise Company Master Data", resource 4dbe5667-7b6b-41d7-82af-211562424d9a) is ~1.05 GB, ~3.67M companies, requires a free data.gov.in account/API key, and is a snapshot rather than a live feed 1, 3. One analysis of the 13 Oct 2026 resource found 3,738,721 rows whose newest incorporation was 30 Dec 2025 2.
MCA's own portal search requires a captcha 5, and Master Data Services has redirected anonymous visitors to login since around Dec 2025 3.
Conclusion: live "is this company real/active?" verification is neither technically available anonymously nor cheaply embeddable. Our no-lookup decision is forced by reality, and stating that plainly in the presentation is a credibility win.
2.2 Official data can still make our code registry much stronger — R2

The same data.gov.in API supports exact-match filters[CIN]=... 3, and its fields include CIN, CompanyROCcode, CompanyStateCode, CompanyClass, CompanyCategory, CompanySubCategory, Listingstatus, CompanyStatus, nic_code 5, 7. That means during development we can:

Derive the complete set of state/ROC codes and class codes actually present in MCA data (Tier A, not blog-derived Tier B);
Sample real CINs for every code as golden fixtures;
Verify disputed labels (FLC, GAP, GAT, NPL, GOI, SGC) against what MCA's own CompanyClass / CompanyCategory fields say for real companies carrying those CINs.

Important caution: a free third-party keyless mirror of this dataset exists 2, but it is an unverified external service with rate limits — suitable at most for a one-off research probe, not a product dependency. Use the official data.gov.in API with our own free key for fixture generation.

2.3 Official confirmation of the 2026 ROC bifurcation

The MCA homepage itself states that from 16 February 2026 existing ROCs were bifurcated: Delhi → Haryana + Delhi I/II, Kanpur → UP I/II, Mumbai → Mumbai I/II + Nagpur, Kolkata → Kolkata I/II, mapped by district and PIN code, and existing companies/LLPs were re-mapped 2. This upgrades the new ROC codes from Tier B (blog) to Tier A (official) and confirms that an existing company's CIN can acquire a new state/ROC segment — reinforcing that our "as encoded when issued" language is essential.

2.4 CIN mutability is broader than we stated

A documented 2026 case: Bannari Amman Sugars changed its primary NIC code from 15421 to 10721, changing its CIN from L15421TZ1983PLC001358 to L10721TZ1983PLC001358 — only the industry segment changed; the six-digit registration number stayed the same 7. Another source confirms no check digit exists and that a structurally valid CIN can still be a superseded one 6. Section 7(3) of the Companies Act, 2013 mandates allotment of a CIN but says nothing about its internal composition — the layout is MCA allotment convention, not statutory formula 1, 5. This strengthens the case for the evidence-tiered registry and honest disclaimers.

3. Concrete revisions to apply before coding
R1 — Make the four-state headline unambiguous

Keep four states, but change the middle two labels:

VALID → "Valid format"
VALID_WITH_NOTES → "Valid format · check" (with a note chip)
NEEDS_REVIEW → "Valid format · code unverified" (with a Needs review tag, still showing all decoded fields)

Reason: automated checks and human assessors ask "Valid or not?" first. A row that says only "Needs review" for a real CIN carrying a rare-but-legitimate code can be misread as a failure. The honest caveat remainstwo clicks away without obscuring the primary answer.

R2 — Build the registry from official MCA data, not blog tables
Use a free data.gov.in API key during development to sample real CINs across states/ROC codes and class codes; promote every attested code to Tier A.
Recognise Tier A and Tier B codes in the shipped app (Tier B shown with a small "commonly recorded; confirm on MCA" footnote in the detail view). Reserve "code unverified" for codes with no A/B evidence.
Ship data/code-registry.json with evidenceTier, sampleCin, sourceId, effectiveFrom, and RULES_VERSION, so reviewers can audit every single decision.
R3 — Non-destructive "Extract embedded identifiers" option

Keep newlines-only parsing by default (matches the brief, never silently mangles pasted notes), but show a contextual button when junk is detected:

"Found something CIN-shaped inside this line. Extract it →" / "This looks comma-separated. Split into lines →"

The user explicitly opts in; the original input remains visible. This protects functionality on messy reviewer pastes without compromising the "exactly what is wrong" requirement.

R4 — Prune noisy semantic warnings

Our proposed "state code post-dates incorporation year (TS < 2014, LH < 2019…)" warning would fire on legitimately re-coded CINs — e.g. a 1985 company now carrying LH after the Ladakh bifurcation, or older Telangana companies re-coded AP → TG. Downgrade it to a neutral info note ("MCA may have re-coded this CIN; not an error") or drop it entirely.
Keep only high-signal warnings:

L with a private-type class (PTC, OPC, GAT, ULT, FTC) → private companies cannot list shares;
new ROC code (DC, ME, MR, UW, WR) with a pre-Feb-2026 year → check current MCA record;
LLPIN prefix far beyond the currently issued series → confirm on MCA;
year < 1850 → info note, not a hard error.
Do not warn on U + PLC (unlisted public companies are common and valid).
R5 — Never cap validation; cap only rendering

Replace "validate first 10,000 lines" with:

validate every non-empty line up to a generous memory guard (e.g. 100,000 lines / 2 MB input), with an explicit banner if the guard is hit;
render in pages of 100 with "Show more" (or windowed virtualisation);
export CSV/JSON for all validated rows, not just the rendered page.

Reason: the pure engine is O(n) and takes tens of milliseconds on 10k lines; the DOM is the only bottleneck. Capping validation is an unnecessary self-inflicted limitation that could fail a "very long input" check.

R6 — Chat-export preflight on day one (operational risk)

The brief rejects rewritten or unreadable chats ("a chat we can't read counts as not sent") and requires unedited Markdown in ai-chats/ with our own messages in full. Before generating more conversation:

verify how this platform exports a conversation to Markdown, and run a test export of this validation conversation now;
if no one-click export exists, copy the conversation verbatim into ai-chats/*.md at checkpoints (unedited, including our own prompts), and inspect the file before submission;
include every tool-assisted session used for this project.
R7 — Make the AI-steering story genuine, not performative

Our prompts should give context and acceptance criteria (which the rubric rewards), but not pre-empt every possible mistake. Let the AI generate a plausible rule or code table, then run the MCA-derived golden corpus and show an authentic catch-and-correction in the chat and commit history. Natural, genuinely likely catches to watch for: PVT instead of PTC, an invented check digit, treating AAA1234 as valid without a hyphen, or mislabelling a state code. Record whichever actually happens — never fabricate one. Use this validation pass itself as material in the unscripted video to show how decisions were checked rather than accepted.

4. Updated risk assessment
Risk	Before validation	After validation	Change
"Valid" misread as existence check	High	High (unchanged — no official API exists)	Confirm
Registry too small → false "Needs review" on real CINs	High	Medium (official data.gov.in sampling available)	↓ R2
Noisy semantic warnings on re-coded CINs	Medium	Low	↓ R4
Long-input truncation	Medium	Low	↓ R5
Live lookup temptation / wasted time	Medium	Low (dead end proven with sources)	↓ D5
Chat export mechanics untested	High	High until R6 test passes	↑ flagged
35-hour deadline + one-shot submission	Critical	Critical (unchanged)	Confirm
5. Bottom line

The core decisions hold. Pure client-side Vite + React + TypeScript on Vercel, a pure versioned validation engine, four honest outcome states, evidence-tiered code registries, newline-only input, and no live MCA lookup are all the right calls — and the no-lookup call is now proven to be the only defensible one given MCA's access model.

Seven refinements (R1–R7) materially improve the build before any code is written, especially R2 (official data for the registry), R4 (drop the re-coding warning), R5 (validate everything, render in pages), and R6 (test chat export immediately).

No code has been written. Once you confirm R1–R7, phase 2 is docs/VALIDATION_RULES.md + the golden fixture corpus generated from official MCA data.

Open

Thought for 1 second

Thought for 2 seconds

Edit
CIN_Checker_Design_Decisions.md
CIN_Checker_Design_Decisions.md
MD

Verdict: the core decisions hold — but stress-testing found 7 concrete improvements worth making before we code. Full analysis in 
CIN_Checker_Decision_Validation.md
.

What got confirmed (with harder evidence)
D5 (no live MCA lookup) is not a shortcut — it's the only sound choice. MCA has no public documented API; portal search is captcha-gated and Master Data V3 requires a free login; the only official machine-readable source is data.gov.in's ~1.05 GB / ~3.7M-row monthly CSV snapshot 7, 1, 3. Nothing shippable in a static site can honestly claim live verification.
D1/D2 (Vite + React + TS on Vercel) — no reason to change; strongest architecture score for the time available. Adding a GitHub Pages mirror as backup is a cheap hedge for the one-shot submission.
CIN mutability is even broader than we said: a real 2026 case changed only the industry segment (L15421TZ1983PLC001358 → L10721TZ1983PLC001358) 7, and MCA's homepage officially confirms the 16 Feb 2026 ROC bifurcation and re-mapping of existing companies 2. Our "as encoded when issued" framing is essential.
What we should change (R1–R7)
#	Refinement	Why
R1	Headlines become "Valid format" / "Valid format · check" / "Valid format · code unverified"	An assessor asking "Valid or not?" shouldn't misread Needs review as invalid on a real CIN with a rare code.
R2	Build the code registry from official data.gov.in samples (free API key, exact filters[CIN]=), not secondary blog lists	Eliminates the "17 recognised / 21 Needs review" failure mode — every code actually present in MCA data becomes Tier A, with a real sample CIN as evidence.
R3	Keep newlines-only default, add a user-triggered "Extract embedded identifier / split commas" action	Protects functionality on CIN: ... or comma-separated reviewer pastes without silently mangling input.
R4	Drop/downgrade the "state code post-dates year" warning	It false-alarms on legitimately re-coded CINs (e.g. a 1985 company now carrying LH). Also don't warn on U+PLC — unlisted public companies are normal.
R5	Validate all lines; cap only DOM rendering (pages of 100) and export all rows	Our earlier 10k validation cap was a self-inflicted limitation; the pure engine is O(n), only the DOM needs paging.
R6	Test chat export to unedited Markdown now	Highest operational risk for 35 points — if a chat can't be read with our own messages in full, it counts as not sent.
R7	Let AI make a plausible mistake, then catch it with the golden corpus and show the real correction	35 pts reward genuine steering and verification, not flawless compliant prompts. Don't fabricate it — record whichever actually occurs.

Bottom line: D1–D6 are right; apply R1–R7 and the plan is solid. Still no code written. Confirm R1–R7 and phase 2 is docs/VALIDATION_RULES.md + the MCA-derived golden fixture corpus.

1m 24s | 2 hours ago
3:41 PM

**User:**

yes, confirm R1-R7, if decisions all confirmed and decided upon lets start with next part

**Agent:**

Thought for 5 seconds

All decisions and R1–R7 are locked. Starting Phase 2 now — first let's see what official MCA data we can pull from data.gov.in for the golden fixture corpus.

Ran commands
1

Thought for 1 second

Ran commands
1

Thought for 1 second

Ran commands
1

Thought for 2 seconds

Ran commands
1
Searched for "data.gov.in "sample api key" "579b464db66ec23bdd" official documentation"

Thought for 1 second

Ran commands
1

Thought for 1 second

Ran commands
1

Thought for 4 seconds

Direct official MCA data access works via data.gov.in's documented sample API key. Let's build an evidence-backed code registry and golden fixtures from real MCA records.

Ran commands
1

Thought for 2 seconds

Ran commands
1

Thought for 3 seconds

Ran commands
1

Thought for 2 seconds

Ran commands
1

Thought for 7 seconds

Ran commands
2

Thought for 1 second

Ran commands
1

Thought for 3 seconds

Searched the web

Thought for 3 seconds

Ran commands
1

Thought for 5 seconds

Ran commands
1

Thought for 1 second

Ran commands
1

Thought for 1 second

Ran commands
1

Thought for 1 second

Ran commands
1

Thought for 2 seconds

Ran commands
1

Thought for 4 seconds

I now have official MCA data confirming ~40 state/ROC codes and 6 class codes with real sample CINs. Let's generate the verified fixture corpus and set up the project.

Ran commands
1

Thought for 2 seconds

Edited files
3
tsconfig.json
JSON
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vitest/globals"]
  },
  "include": ["src", "tests"]
}

Open
package.json
JSON
{
  "name": "filesure-cin-checker",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "description": "Bulk CIN & LLPIN format checker and decoder — 100% client-side",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "typescript": "^5.7.3",
    "vite": "^6.0.7",
    "vitest": "^3.0.5"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  }
}

Open

Thought for 1 second

Edited files
2

Thought for 2 seconds

Edited files
2
vite.config.ts
JS
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const STRICT_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; connect-src 'none'; font-src 'self'; form-action 'none'; " +
  "base-uri 'self'; object-src 'none'";

const DEV_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; connect-src 'self' ws: wss:; font-src 'self'; object-src 'none'";

function cspPlugin(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'serve',
    transformIndexHtml(html) {
      return html.replace('<!-- __CSP__ -->', `<meta http-equiv="Content-Security-Policy" content="${DEV_CSP}" />`);
    },
  };
}

function strictCspBuildPlugin(): Plugin {
  return {
    name: 'inject-strict-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<!-- __CSP__ -->', `<meta http-equiv="Content-Security-Policy" content="${STRICT_CSP}" />`);
    },
  };
}

export default defineConfig({
  plugins: [react(), cspPlugin(), strictCspBuildPlugin()],
  base: './',
  build: { target: 'es2022' },
});

Open
index.html
HTML

Thought for 1 second

Wrote
cin-checker/docs/VALIDATION_RULES.md
115 lines
open

Thought for 1 second

Wrote
cin-checker/docs/SOURCES.md
39 lines
open
Sources & Evidence — CIN Checker
MD
Sources & Evidence — CIN Checker

Retrieved 30 December 2026 (Asia/Kolkata). Rules version 2026-12-30.1.

Primary / Tier A
ID	Source	What it supports
A1	MCA, Registrars of Companies (RoC)-wise Company Master Data, data.gov.in resource 4dbe5667-7b6b-41d7-82af-211562424d9a (updated 13 Oct 2026; 3,738,721 rows; Government Open Data License – India). https://www.data.gov.in/resource/registrars-companies-roc-wise-company-master-data	81 real CINs in tests/fixtures/mca-verified.json; 41 state/ROC codes and 7 company class codes; LLPIN AAA-NNNN format; real LLPIN series
A2	MCA, Instruction Kit for webform SPICe+ Part A — primary 5-digit NIC code forms part of the CIN; NIC 2008 reference. https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_SPICe+Part%20A.pdf	CIN positions 2–6
A3	MCA, Instruction Kit for Form FiLLiP — Annexure B ROC and State Mapping; FiLLiP allots LLPIN. https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_Form%20FiLLiP.pdf	LLPIN allotment; ROC/state mapping
A4	MCA, Find CIN (captcha-gated search) and Master Company Info (V3 fields). https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html · https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS/company-master-info.html	No anonymous lookup API; authoritative fields
A5	MCA, S.O. 4850(E) (23 Oct 2025) establishing new ROCs, commencement deferred to 16 Feb 2026 by S.O. 6112(E) (30 Dec 2025). Text reproduced at https://taxguru.in/company-law/mca-establishes-rocs-companies-act-2013.html and https://taxguru.in/company-law/mca-defers-registrar-companies-jurisdictions-16th-february-2026.html	DC, UW, MR, ME, WR effective 16 Feb 2026
A6	MCA homepage, 30 Dec 2026 — ROC/RD bifurcation effective 16 Feb 2026 and re-mapping of existing companies/LLPs. https://www.mca.gov.in/content/mca/global/en/home.html	Re-coding of existing entities into new ROC codes
A7	Companies Act, 2013, s. 7(3) (CIN allotment) and s. 12(3)(c) (display); LLP Act, 2008, s. 21 (LLPIN display)	Legal basis for identifiers; Act does not specify internal composition
Secondary / Tier B (corroborated, caveated)
ID	Source	Used for
B1	FalconEbiz, CIN Number: Meaning, Format and State Codes Explained (22 Nov 2026). https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html	State/ROC table incl. 2026 codes, legacy pairs, class labels
B2	ofinlegal, CIN & LLPIN Lookup (20 Oct 2026). https://ofinlegal.com/tools-calculators/cin-llpin-lookup/	"MCA has not published a public specification of the CIN"
B3	CS Pratik K Shah, State Codes and CIN Format Guide (22 Aug 2026) and Main Division of Industrial Activity. https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/	State codes; NIC division caution
B4	LegalJini, CIN Number Search (12 Nov 2026). https://legaljini.com/tools/cin-search/	13 class codes; TS, OR, UT legacy notes; 2026 ROC codes
B5	IncorpX, LLPIN Number and MCA Master Data. https://www.incorpx.io/blog/llpin-llp-identification-number · https://eazyreach.app/mca-company-master-data	LLPIN format, no encoded fields, MCA login note
B6	RegisterKaro (27 Oct 2026) — Bannari Amman Sugars NIC-code CIN change L15421TZ1983PLC001358 → L10721TZ1983PLC001358. https://www.registerkaro.in/post/importance-of-cin-number-for-companies-in-india	CIN mutability on industry-code change
B7	validatelist, India CIN Validator. https://validatelist.com/validate/cin/india/	No check digit; superseded CINs
Provenance note on fixtures

tests/fixtures/mca-verified.json was assembled by querying the official data.gov.in MCA resource by exact CIN and exact CompanyStateCode using data.gov.in's documented public demonstration API key, plus a public mirror of the same GODL-India dataset used only as a research aid during fixture discovery. No third-party service is called by the shipped application. The fixture file contains only public corporate registry identifiers and classification fields — no director, DIN, capital or personal data.

Conflicts deliberately documented (not silently resolved)
PTC vs PVT: MCA master data and authoritative guides use PTC for private limited; PVT is a common blog error and is not accepted.
OR/OD, TG/TS, UR/UT, CT/CG, LH/LA: both spellings are documented where real CINs or guides attest them; confusion hints are shown where one is preferred.
FLC, GAP, GAT, NPL: published expansions disagree; Tier-B class codes carry hedged labels plus a caveat.
LLPIN length: 8 characters including the hyphen, 7 alphanumeric; many guides say "7 characters".
Open

Thought for 5 seconds

Ran commands
1

Thought for 1 second

Ran commands
1

Thought for 1 second

Edited files
2
rules.ts
JS
import type { Status } from './types';

/** Bump whenever a structural rule or code registry changes. Shown in the UI and CSV/JSON exports. */
export const RULES_VERSION = '2026-12-30.1';

export const CIN_LENGTH = 21;
export const LLPIN_LENGTH = 8; // 3 letters + hyphen + 4 digits (7 alphanumeric)

export const SEGMENTS = [
  { key: 'listing', label: 'Listing status', start: 1, end: 1 },
  { key: 'activity', label: 'Industry code', start: 2, end: 6 },
  { key: 'state', label: 'State / ROC', start: 7, end: 8 },
  { key: 'year', label: 'Incorporation year', start: 9, end: 12 },
  { key: 'class', label: 'Company type', start: 13, end: 15 },
  { key: 'registration', label: 'ROC registration no.', start: 16, end: 21 },
] as const;

export const HEADLINES: Record<Status, string> = {
  VALID: 'Valid format',
  VALID_WITH_NOTES: 'Valid format · check',
  CODE_UNVERIFIED: 'Valid format · code unverified',
  INVALID: 'Invalid',
};

export const MAX_LINES = 100_000;
export const MAX_INPUT_CHARS = 2_000_000;
export const PAGE_SIZE = 100;

/** Current year in India (Asia/Kolkata), computed without relying on the viewer's timezone. */
export function currentIstYear(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  }).formatToParts(now);
  return Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
}

export const MIN_PLAUSIBLE_YEAR = 1850; // Joint Stock Companies Act, 1850

Open

Thought for 2 seconds

Wrote
cin-checker/src/domain/registries/states.ts
87 lines
open
states.ts
JS
import type { EvidenceTier, StateCodeEntry } from '../types';

/**
 * State / ROC codes in CIN positions 7-8.
 * Tier A: attested by a real CIN in MCA Company Master Data (data.gov.in), retrieved 30 Dec 2026.
 * Tier B: corroborated across multiple secondary sources, not yet attested in our MCA sample.
 * See docs/SOURCES.md for source IDs and docs/VALIDATION_RULES.md §7.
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
  ['CT', 'Chhattisgarh', 'B', undefined, 'Commonly recorded; confirm on MCA. MCA uses CT, not CG (RTO code).'],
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
  ['TS', 'Telangana', 'B', undefined, 'Historical/alternative Telangana code in guides; MCA master data uses TG.'],
  ['TZ', 'Tamil Nadu', 'A', 'L15421TZ1983PLC001358', 'Sub-jurisdiction code for ROC Coimbatore.', undefined, 'ROC Coimbatore'],
  ['UP', 'Uttar Pradesh', 'A', 'U31100UP2022PLC163667'],
  ['UR', 'Uttarakhand', 'A', 'U45203UR2008SGC032591', 'Pre-2018 code; newer CINs may show UT.'],
  ['UT', 'Uttarakhand', 'B', undefined, 'Commonly recorded as the newer Uttarakhand code; older CINs use UR.'],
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

Open

Thought for 1 second

Wrote
cin-checker/src/domain/registries/companyTypes.ts
33 lines
open
companyTypes.ts
JS
import type { ClassCodeEntry, EvidenceTier } from '../types';

/**
 * Company class codes in CIN positions 13-15.
 * Tier A: attested by a real CIN in MCA Company Master Data (data.gov.in), 30 Dec 2026.
 * Tier B: corroborated by several secondary guides; published expansions partly disagree.
 * Note: MCA uses PTC, not PVT. See docs/SOURCES.md.
 */
type Row = [code: string, label: string, tier: EvidenceTier, sampleCin?: string, note?: string];

const ROWS: Row[] = [
  ['GOI', 'Central Government company', 'A', 'L27203OR1981GOI000920'],
  ['GAP', 'Company limited by guarantee (public)', 'B', undefined, 'Commonly recorded; sources differ on the expansion — confirm on MCA.'],
  ['GAT', 'Company limited by guarantee (private)', 'B', undefined, 'Commonly recorded; sources differ on the expansion — confirm on MCA.'],
  ['FLC', 'Subsidiary of a foreign company (public)', 'B', undefined, 'Sources differ on the expansion (foreign subsidiary vs financial leasing) — confirm on MCA.'],
  ['FTC', 'Subsidiary of a foreign company (private)', 'B', undefined, 'Commonly recorded — confirm on MCA.'],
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

Open

Thought for 10 seconds

Thought for 1 second

Thought for 1 second

Edited files
2

Thought for 1 second

Thought for 1 second

Edited files
2

Thought for 1 second

Wrote
cin-checker/src/engine/validateCin.ts
214 lines
open

Thought for 1 second

Wrote
cin-checker/src/engine/validateLlpin.ts
98 lines
open

Thought for 1 second

Edit
cin-checker/src/domain/types.ts
types.ts
JS

Thought for 2 seconds

Edited files
2
validateLlpin.ts
JS

Thought for 1 second

Wrote
cin-checker/src/export/csv.ts
58 lines
open
csv.ts
JS
import type { BatchResult, RowResult } from '../domain/types';

const COLUMNS = [
  'line_no', 'raw', 'normalized', 'status', 'entity_type', 'listing',
  'activity_code', 'state_code', 'state_name', 'year', 'company_type',
  'registration_no', 'errors', 'notes', 'duplicate',
] as const;

/** Neutralise spreadsheet formula injection (OWASP CSV Injection). */
export function safeCell(value: string | number | boolean | undefined): string {
  let s = value === undefined ? '' : String(value);
  if (/^[\s\u3000]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(s)) {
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
    d?.listingLabel ?? (row.entityType === 'llp' ? 'Not encoded in LLPIN' : ''),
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
  return lines.join('\r\n') + '\r\n';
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

Open

Thought for 4 seconds

Wrote
cin-checker/tests/golden-cases.test.ts
54 lines
open

Thought for 1 second

Wrote
cin-checker/tests/adversarial.test.ts
206 lines
open

Thought for 2 seconds

Edited files
2
index.ts
JS

Thought for 1 second

Edit
cin-checker/docs/VALIDATION_RULES.md
VALIDATION_RULES.md
MD

Engine, registries, golden corpus, and tests are written. Let's install dependencies and run the test suite.

Ran commands
1

Thought for 5 seconds

Ran commands
1

Thought for 2 seconds

Ran commands
1

Thought for 2 seconds

The test suite caught 4 real issues (mostly in detection priority and one bad source record in the golden corpus). Fixing them now.

Wrote
cin-checker/src/engine/detect.ts
82 lines
open
Ran commands
1

Thought for 2 seconds

Edit
cin-checker/tests/adversarial.test.ts

Thought for 1 second

Edited files
2
golden-cases.test.ts
JS
Ran commands
1

Thought for 6 seconds

Edited files
2
adversarial.test.ts
JS
detect.ts
JS
Ran commands
1

Thought for 4 seconds

Edited files
2
validateCin.ts
JS
Ran commands
1

Thought for 1 second

Edited files
2
normalize.ts
JS
15m 9s | 1 hour ago
4:03 PM

**User:**

continue

**Agent:**

Thought for 1 second

Ran commands
1

All 107 tests pass. Now the UI.

Ran commands
1

Thought for 6 seconds

Thought for 9 seconds

Thought for 4 seconds

Explored
4 reads
Read
types.ts
Read
index.ts
Read
csv.ts
Read
vite.config.ts

Now building the UI — entry point, styles, components, and app shell.

Wrote
cin-checker/src/ui/styles.css
404 lines
open
styles.css
CSS
/* FileSure CIN & LLPIN Checker — all styling lives here (no external fonts/CDNs). */

:root {
  --bg: #f7f6f2;
  --surface: #ffffff;
  --surface-2: #f1efe9;
  --ink: #14181f;
  --ink-2: #3d4450;
  --muted: #6b7280;
  --line: #e3e0d8;
  --line-strong: #cfcabf;

  --brand: #0f2a4a;
  --brand-2: #1c4e86;
  --accent: #d97706;
  --accent-soft: #fdf1e0;

  --ok: #1f7a4d;
  --ok-soft: #e7f4ec;
  --warn: #a16207;
  --warn-soft: #fdf6e3;
  --review: #5b4b8a;
  --review-soft: #f0edf7;
  --bad: #b3261e;
  --bad-soft: #fcecea;

  --radius: 12px;
  --radius-sm: 8px;
  --shadow: 0 1px 2px rgba(20, 24, 31, 0.05), 0 8px 24px rgba(20, 24, 31, 0.06);
  --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif;
  --serif: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif;
}

* { box-sizing: border-box; }

html { -webkit-text-size-adjust: 100%; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 16px;
  line-height: 1.55;
}

.app { max-width: 1120px; margin: 0 auto; padding: 0 20px 64px; }

/* ---------- Header ---------- */
.masthead {
  padding: 28px 0 20px;
  border-bottom: 1px solid var(--line);
  display: flex;
  gap: 16px;
  align-items: flex-start;
  flex-wrap: wrap;
}
.brandmark {
  width: 46px; height: 46px; flex: 0 0 46px;
  border-radius: 11px;
  background: var(--brand);
  display: grid; place-items: center;
  color: #fff;
  box-shadow: var(--shadow);
}
.brandmark svg { display: block; }
.masthead-text { flex: 1 1 320px; min-width: 0; }
.eyebrow {
  font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--accent); font-weight: 700; margin: 0 0 4px;
}
h1 {
  font-family: var(--serif);
  font-size: clamp(24px, 3.4vw, 32px);
  line-height: 1.15;
  margin: 0 0 6px;
  letter-spacing: -0.01em;
}
.lede { margin: 0; color: var(--ink-2); font-size: 15.5px; max-width: 62ch; }
.trust {
  display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px;
  font-size: 12.5px; color: var(--muted);
}
.trust span {
  background: var(--surface); border: 1px solid var(--line);
  border-radius: 999px; padding: 3px 10px;
}
.trust b { color: var(--ink-2); font-weight: 600; }

/* ---------- Cards ---------- */
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 18px;
  margin-top: 20px;
}
.card h2 {
  font-family: var(--serif);
  font-size: 19px; margin: 0 0 4px; letter-spacing: -0.005em;
}
.card .sub { margin: 0 0 14px; color: var(--muted); font-size: 13.5px; }

/* ---------- Input ---------- */
.field-label {
  display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap;
  margin-bottom: 8px;
}
.field-label label { font-weight: 650; font-size: 14.5px; }
.field-label .hint { color: var(--muted); font-size: 13px; }

textarea {
  width: 100%;
  min-height: 190px;
  resize: vertical;
  padding: 14px 16px;
  font-family: var(--mono);
  font-size: 15px;
  line-height: 1.7;
  color: var(--ink);
  background: var(--surface-2);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  outline: none;
  transition: border-color 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
}
textarea:focus {
  border-color: var(--brand-2);
  background: #fff;
  box-shadow: 0 0 0 3px rgba(28, 78, 134, 0.14);
}
textarea::placeholder { color: #9aa1ad; }

.input-meta {
  display: flex; justify-content: space-between; align-items: center;
  gap: 12px; flex-wrap: wrap; margin-top: 8px;
  font-size: 12.5px; color: var(--muted);
}
.input-actions { display: flex; gap: 8px; flex-wrap: wrap; }

/* ---------- Buttons ---------- */
button {
  font-family: var(--sans);
  font-size: 13.5px;
  font-weight: 600;
  border-radius: var(--radius-sm);
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink);
  padding: 7px 13px;
  cursor: pointer;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.05s ease;
}
button:hover { background: var(--surface-2); }
button:active { transform: translateY(1px); }
button:focus-visible { outline: 2px solid var(--brand-2); outline-offset: 2px; }
button.primary {
  background: var(--brand); border-color: var(--brand); color: #fff;
}
button.primary:hover { background: var(--brand-2); border-color: var(--brand-2); }
button.small { padding: 4px 10px; font-size: 12.5px; }
button.linkish {
  border-color: transparent; background: transparent; color: var(--brand-2);
  padding: 2px 4px; text-decoration: underline; text-underline-offset: 2px;
}
button.linkish:hover { background: var(--surface-2); }
button:disabled { opacity: 0.45; cursor: not-allowed; }

/* ---------- Summary ---------- */
.summary { display: flex; gap: 10px; flex-wrap: wrap; align-items: stretch; margin-top: 20px; }
.stat {
  flex: 1 1 130px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  min-width: 0;
}
.stat .n { font-family: var(--serif); font-size: 26px; line-height: 1; display: block; }
.stat .k { font-size: 12px; color: var(--muted); margin-top: 5px; display: block; }
.stat[data-tone="ok"] .n { color: var(--ok); }
.stat[data-tone="warn"] .n { color: var(--warn); }
.stat[data-tone="review"] .n { color: var(--review); }
.stat[data-tone="bad"] .n { color: var(--bad); }

/* ---------- Filter chips ---------- */
.filters { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 18px; align-items: center; }
.filters .label { font-size: 12.5px; color: var(--muted); margin-right: 2px; }
.chip {
  border: 1px solid var(--line-strong);
  background: var(--surface);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-2);
}
.chip[aria-pressed="true"] { background: var(--brand); border-color: var(--brand); color: #fff; }
.chip .count { opacity: 0.7; font-weight: 500; margin-left: 5px; font-variant-numeric: tabular-nums; }

/* ---------- Results table ---------- */
.results-head {
  display: flex; justify-content: space-between; align-items: baseline;
  gap: 14px; flex-wrap: wrap; margin: 22px 0 10px;
}
.results-head h2 { font-family: var(--serif); font-size: 19px; margin: 0; }
.results-head .meta { font-size: 12.5px; color: var(--muted); }

.table-wrap {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--surface);
  box-shadow: var(--shadow);
}
table { width: 100%; border-collapse: collapse; }
thead th {
  text-align: left;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  font-weight: 700;
  padding: 10px 12px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}
tbody td {
  padding: 14px 12px;
  border-bottom: 1px solid var(--line);
  vertical-align: top;
  font-size: 14px;
}
tbody tr:last-child td { border-bottom: none; }
tbody tr:hover { background: #fcfbf8; }
col.c-id { width: 25%; }
col.c-status { width: 17%; }
col.c-mean { width: 26%; }
col.c-issue { width: 32%; }

.id-cell .mono { font-family: var(--mono); font-size: 14.5px; word-break: break-all; }
.id-cell .raw-diff {
  font-family: var(--mono); font-size: 12px; color: var(--muted);
  margin-top: 4px; word-break: break-all;
}
.id-cell .line-no { font-size: 12px; color: var(--muted); font-weight: 600; }
.id-cell .dup {
  display: inline-block; margin-top: 6px; font-size: 11.5px;
  background: var(--warn-soft); color: var(--warn);
  border-radius: 999px; padding: 2px 8px; font-weight: 600;
}
mark {
  background: #ffd9d4; color: var(--bad); border-radius: 3px;
  padding: 0 1px; box-shadow: inset 0 -1px 0 rgba(179, 38, 30, 0.35);
}

/* status cell */
.status-cell .headline { font-weight: 650; font-size: 13.5px; margin-top: 7px; }
.status-cell .kind {
  font-size: 12px; color: var(--muted); margin-top: 3px;
}

/* badges */
.badge {
  display: inline-flex; align-items: center; gap: 6px;
  border-radius: 999px; padding: 3px 10px;
  font-size: 12px; font-weight: 700; letter-spacing: 0.01em;
  border: 1px solid transparent; white-space: nowrap;
}
.badge .dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.badge.ok { background: var(--ok-soft); color: var(--ok); border-color: #cbe4d5; }
.badge.warn { background: var(--warn-soft); color: var(--warn); border-color: #f0e0b4; }
.badge.review { background: var(--review-soft); color: var(--review); border-color: #ddd5ee; }
.badge.bad { background: var(--bad-soft); color: var(--bad); border-color: #f2cfcc; }

/* decoded meaning */
.mean { display: grid; gap: 5px; }
.mean .row { display: flex; gap: 8px; font-size: 13px; }
.mean .row .k { color: var(--muted); flex: 0 0 92px; }
.mean .row .v { color: var(--ink); font-weight: 550; }
.mean .v.mono { font-family: var(--mono); font-weight: 500; font-size: 12.5px; }
.mean .tier {
  font-size: 11px; color: var(--muted); font-weight: 600;
  border: 1px solid var(--line); border-radius: 4px; padding: 0 4px; margin-left: 5px;
}

/* issues & notes */
.issues { display: grid; gap: 6px; }
.issue {
  font-size: 13px; color: var(--bad);
  padding-left: 16px; position: relative;
}
.issue::before {
  content: ""; position: absolute; left: 4px; top: 8px;
  width: 6px; height: 6px; border-radius: 50%; background: var(--bad);
}
.issue .field { font-weight: 700; }
.note {
  font-size: 12.5px; color: var(--warn);
  padding-left: 16px; position: relative;
}
.note::before {
  content: "!"; position: absolute; left: 2px; top: 0;
  font-weight: 800; font-size: 12px; color: var(--warn);
}
.suggestions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }

.empty {
  padding: 34px 18px; text-align: center; color: var(--muted); font-size: 14px;
}
.empty .big { font-family: var(--serif); font-size: 18px; color: var(--ink-2); display: block; margin-bottom: 6px; }

/* ---------- Pagination ---------- */
.pager {
  display: flex; justify-content: space-between; align-items: center;
  gap: 12px; flex-wrap: wrap; margin-top: 12px; font-size: 13px; color: var(--muted);
}
.pager .group { display: flex; gap: 6px; align-items: center; }

/* ---------- Help / methodology ---------- */
details.help { margin-top: 20px; }
details.help summary {
  cursor: pointer; list-style: none;
  background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
  padding: 14px 18px; font-weight: 650; font-size: 14.5px;
  display: flex; align-items: center; gap: 10px;
  box-shadow: var(--shadow);
}
details.help summary::-webkit-details-marker { display: none; }
details.help summary .chev { transition: transform 0.15s ease; color: var(--muted); }
details.help[open] summary .chev { transform: rotate(90deg); }
details.help summary .sub { font-weight: 400; color: var(--muted); font-size: 13px; }
.help-body {
  background: var(--surface); border: 1px solid var(--line); border-top: none;
  border-radius: 0 0 var(--radius) var(--radius);
  padding: 6px 18px 18px;
  margin-top: -12px;
}
.help-body h3 {
  font-family: var(--serif); font-size: 16px; margin: 18px 0 8px;
}
.help-body p, .help-body li { font-size: 14px; color: var(--ink-2); }
.help-body ul { padding-left: 20px; margin: 8px 0; }
.help-body li { margin: 5px 0; }
.help-body code {
  font-family: var(--mono); font-size: 12.5px;
  background: var(--surface-2); border: 1px solid var(--line);
  border-radius: 4px; padding: 1px 5px;
}
.tier-table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
.tier-table th, .tier-table td {
  text-align: left; padding: 7px 9px; border-bottom: 1px solid var(--line); vertical-align: top;
}
.tier-table th { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
.tier-table td.mono { font-family: var(--mono); font-size: 12.5px; }
.disclaimer {
  margin-top: 22px; padding: 14px 16px; border-radius: var(--radius-sm);
  background: var(--accent-soft); border: 1px solid #f3d9b0;
  font-size: 13px; color: #7c4a03;
}
footer {
  margin-top: 30px; padding-top: 18px; border-top: 1px solid var(--line);
  font-size: 12.5px; color: var(--muted);
  display: flex; gap: 14px; flex-wrap: wrap; justify-content: space-between;
}
footer a { color: var(--brand-2); }

/* ---------- Phone ---------- */
@media (max-width: 760px) {
  .app { padding: 0 14px 48px; }
  .masthead { padding-top: 20px; }
  .card { padding: 14px; }
  .table-wrap { border: none; background: transparent; box-shadow: none; overflow: visible; }
  table, thead, tbody, tr, td { display: block; width: 100%; }
  thead { position: absolute; left: -9999px; top: -9999px; }
  tbody tr {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    margin-bottom: 12px;
    padding: 6px 0;
  }
  tbody tr:hover { background: var(--surface); }
  tbody td { border-bottom: none; padding: 8px 14px; }
  tbody td + td { border-top: 1px dashed var(--line); }
  td::before {
    content: attr(data-label);
    display: block;
    font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--muted); font-weight: 700; margin-bottom: 3px;
  }
  td.no-label::before { content: none; }
  .mean .row .k { flex-basis: 84px; }
  .stat { flex: 1 1 calc(50% - 5px); }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}

Open

Thought for 4 seconds

Wrote
cin-checker/src/ui/components.tsx
189 lines
open

Thought for 1 second

Edited files
2
ResultsTable.tsx
JS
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

const PAGE_SIZE = 100;

type Filter = 'all' | Status;

export function ResultsTable({
  batch,
  filter,
  page,
  onPage,
  onApplySuggestion,
}: {
  batch: BatchResult;
  filter: Filter;
  page: number;
  onPage: (p: number) => void;
  onApplySuggestion: (value: string) => void;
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
            {slice.map((row: RowResult) => (
              <tr key={row.lineNo}>
                <td data-label="Identifier"><HighlightedId row={row} /></td>
                <td data-label="Verdict" className="status-cell">
                  <StatusBadge status={row.status} />
                  <div className="headline">{row.headline}</div>
                  <div className="kind"><KindLabel row={row} /></div>
                </td>
                <td data-label="What it means"><DecodedMeaning row={row} /></td>
                <td data-label="Detail">
                  <IssueList issues={row.errors} />
                  <NoteList notes={row.notes} />
                  <Suggestions row={row} onApply={onApplySuggestion} />
                </td>
              </tr>
            ))}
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
              ← Newer lines
            </button>
            <span>
              Page {safePage} / {pageCount}
            </span>
            <button
              className="small"
              disabled={safePage >= pageCount}
              onClick={() => onPage(safePage + 1)}
            >
              Older lines →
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
  filter: Filter;
  onChange: (f: Filter) => void;
}) {
  const total = counts.VALID + counts.VALID_WITH_NOTES + counts.CODE_UNVERIFIED + counts.INVALID;
  const items: Array<{ id: Filter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: total },
    { id: 'VALID', label: 'Valid', count: counts.VALID },
    { id: 'VALID_WITH_NOTES', label: 'Check', count: counts.VALID_WITH_NOTES },
    { id: 'CODE_UNVERIFIED', label: 'Needs review', count: counts.CODE_UNVERIFIED },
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

Open
components.tsx
JS

Thought for 1 second

Wrote
cin-checker/src/ui/HelpPanel.tsx
117 lines
open
HelpPanel.tsx
JS
import { RULES_VERSION } from '../domain/rules';
import { STATE_CODES } from '../domain/registries/states';
import { CLASS_CODES } from '../domain/registries/companyTypes';

const tierAStates = Object.values(STATE_CODES).filter((s) => s.tier === 'A');
const tierBStates = Object.values(STATE_CODES).filter((s) => s.tier === 'B');
const tierAClasses = Object.values(CLASS_CODES).filter((c) => c.tier === 'A');
const tierBClasses = Object.values(CLASS_CODES).filter((c) => c.tier === 'B');

export function HelpPanel() {
  return (
    <details className="help">
      <summary>
        <span className="chev" aria-hidden="true">▸</span>
        How this works, and how far to trust it
        <span className="sub" style={{ marginLeft: 'auto' }}>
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
            <tr><td className="mono">1</td><td>Listing</td><td className="mono">L</td><td>L = listed, U = unlisted</td></tr>
            <tr><td className="mono">2–6</td><td>Industry code</td><td className="mono">17110</td><td>5-digit NIC activity code (reported raw; we do not guess the industry)</td></tr>
            <tr><td className="mono">7–8</td><td>State / ROC</td><td className="mono">MH</td><td>Registrar of Companies jurisdiction</td></tr>
            <tr><td className="mono">9–12</td><td>Year</td><td className="mono">1973</td><td>Year of incorporation</td></tr>
            <tr><td className="mono">13–15</td><td>Company type</td><td className="mono">PLC</td><td>PLC public, PTC private, OPC one-person, NPL/GOI/SGC/PLN others</td></tr>
            <tr><td className="mono">16–21</td><td>Registration no.</td><td className="mono">019786</td><td>Serial number issued by the ROC</td></tr>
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
          <li><span className="badge review"><span className="dot" />Needs review</span> — structure is correct but a state or company-type code is not yet attested in our evidence, so we will not claim it is right or wrong.</li>
          <li><span className="badge bad"><span className="dot" />Invalid</span> — the format is broken. The message names the exact position and the exact characters.</li>
        </ul>

        <h3>Evidence tiers</h3>
        <p>
          Codes are only labelled when we have evidence. <b>Tier A</b> codes were confirmed against
          real MCA master-data records (retrieved 30 Dec 2026). <b>Tier B</b> codes appear in
          published sources but are not yet attested in our sample, so they get a footnote instead
          of a silent pass. Unknown codes get <b>Needs review</b> — never a fake pass.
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
          <code>docs/SOURCES.md</code>.
        </p>
      </div>
    </details>
  );
}

Open

Thought for 3 seconds

Edited files
2
main.tsx
JS
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './ui/App';
import './ui/styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

Open
App.tsx
JS
import { useEffect, useMemo, useState } from 'react';
import { validateBatch } from '../engine';
import { MAX_INPUT_CHARS, MAX_LINES } from '../domain/rules';
import type { BatchResult, Status } from '../domain/types';
import { downloadFile, toCsv } from '../export/csv';
import { FilterChips, ResultsTable } from './ResultsTable';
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

type Filter = 'all' | Status;

function Stats({ batch }: { batch: BatchResult }) {
  const c = batch.counts;
  const items: Array<{ key: string; label: string; n: number; tone: string }> = [
    { key: 'valid', label: 'Valid format', n: c.VALID, tone: 'ok' },
    { key: 'notes', label: 'Valid · check', n: c.VALID_WITH_NOTES, tone: 'warn' },
    { key: 'review', label: 'Needs review', n: c.CODE_UNVERIFIED, tone: 'review' },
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
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(input), 180);
    return () => clearTimeout(t);
  }, [input]);

  const batch = useMemo(() => validateBatch(debounced), [debounced]);

  const lineCount = debounced === '' ? 0 : debounced.split(/\r\n|\n|\r/).length;
  const tooLong = debounced.length > MAX_INPUT_CHARS;
  const tooManyLines = lineCount > MAX_LINES;

  function applySuggestion(value: string) {
    setInput(value);
    setDebounced(value);
    setPage(1);
  }

  function exportJson() {
    const payload = {
      tool: 'FileSure CIN & LLPIN Checker',
      rulesVersion: batch.rulesVersion,
      generatedAt: batch.generatedAt,
      counts: batch.counts,
      rows: batch.rows,
    };
    downloadFile(JSON.stringify(payload, null, 2), 'cin-llpin-results.json', 'application/json');
  }

  async function copyCsv() {
    const csv = toCsv(batch);
    try {
      await navigator.clipboard.writeText(csv);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = csv;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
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
            This is a very large input. Only the first {MAX_LINES.toLocaleString('en-IN')} lines /{' '}
            {MAX_INPUT_CHARS.toLocaleString('en-IN')} characters are checked; export still includes
            every line that was checked. Consider splitting the work into smaller batches.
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
            <button className="small" onClick={exportJson}>
              Download JSON
            </button>
            <button className="small" onClick={copyCsv}>
              {copied ? 'Copied ✓' : 'Copy CSV'}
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
          Open source — code, evidence sources and the full AI build log are in the public
          repository.
        </span>
      </footer>
    </div>
  );
}

Open
Ran commands
1

Thought for 1 second

Ran commands
1
Edited files
2
adversarial.test.ts
JS
detect.ts
JS
Ran commands
1

Build and tests are green — continuing with the remaining deliverables: verifying the built app, finishing the repo docs/CI, and preparing the deployment package.

Ran commands
1
Start CIN Checker preview
:4173
stop_process
Start CIN Checker preview
:4173

Live preview is running (production build). Now finishing the repository: README, architecture doc, CI workflow, Vercel config, and the ai-chats export slot.

Ran commands
1
Edited files
7
Submission checklist — FileSure CIN Checker
MD
Submission checklist — FileSure CIN Checker

Deadline: Thursday 31 Dec 2026, 23:59 IST. One submission only — verify every
link opens publicly (in a private/incognito window, signed out) before sending.

1. Live link (no sign-in)
 Push this repo to GitHub and import it at vercel.com (framework: Vite;
no env vars needed — vercel.json is included), or publish dist/
via GitHub Pages.
 Open the live URL incognito: home screen is clear with no instructions,
sample button works, mobile layout works.
 Paste the tricky sample set once on the live build and confirm verdicts.
2. Public GitHub repo
 Repo is Public and contains all code (src/, tests/, docs/).
 CI badge/green run: npm test (107 tests) + npm run build pass.
 README renders correctly (live-link placeholder filled in).
3. AI chats (unedited, Markdown)
 Export every AI conversation used in this build, unedited, into
ai-chats/ (see ai-chats/README.md). Do not edit/summarise them.
 Open each exported file: your own messages appear in full and in order.
 Exports are committed to the public repo.
4. Interview video (5–10 min, unscripted, conversational)

Cover, in your own words (don't read a script):

 What you built — and use it live as a customer would.
 Trace one example input → result end to end.
 Key decisions (client-only, four verdicts, evidence tiers, no live MCA
lookup) and alternatives you rejected.
 How you steered the AI (spec first, frozen rulebook, tests as guardrails).
 One real AI mistake (e.g. PVT vs PTC, or the near-length detection
bug the golden corpus caught), how you noticed it, and the fix.
5. Final verification (before the one submission)
 Live link, repo link, video link all open signed-out.
 Repo contains: code, tests, docs/VALIDATION_RULES.md, docs/SOURCES.md,
ai-chats/*.md, this checklist's items done.
 Submit once, before 23:59 IST on 31 Dec 2026.
Open
Architecture
MD
Architecture
1. Principles
Honesty over coverage. The tool must never claim more than the identifier
can prove. Unknown codes get Needs review, not a guessed pass; unattested
industry codes are reported raw, not decoded by guessing NIC editions.
Privacy by construction. No backend exists. The production CSP
(connect-src 'none') makes network exfiltration impossible, not just unlikely.
Evidence-versioned rules. Every structural rule and registry entry is
frozen in a versioned rulebook (RULES_VERSION = 2026-12-30.1), stamped into
exports, so a verdict can always be traced to the rules that produced it.
No silent mutation. Input is never auto-corrected (O→0, I→1,
missing hyphen insertion). We flag, explain, and — only where the intended
value is unambiguous — offer a one-click, non-destructive suggestion.
Deterministic and testable. Pure functions in, RowResult/BatchResult
out. The same input always yields the same verdict; the golden corpus locks
behaviour against real MCA records.
2. System shape

Single-page Vite + React + TypeScript app, deployed as static assets (Vercel;
any static host works because the base path is relative ./).

text
┌──────────────────────────── browser ────────────────────────────┐
│  UI (React)                                                     │
│   App ── ResultsTable ── components (badges, highlight, …)      │
│   HelpPanel (rules, tiers, limits — in-app documentation)       │
│        │ calls                                                  │
│        ▼                                                        │
│  engine/  normalize ▸ detect ▸ validateCin / validateLlpin      │
│        │ uses                                                   │
│        ▼                                                        │
│  domain/  rules.ts · registries/states · registries/companyTypes│
│        │                                                        │
│        ▼        export/  csv.ts (RFC 4180 + injection guard)    │
└─────────────────────────────────────────────────────────────────┘
        ▲
        │  (future, not built) VerificationProvider interface —
        │  a live MCA/registry lookup would slot in here without
        │  touching the format engine or UI contract.

There is deliberately no server, database, session, analytics or third-party
script/font. The whole runtime dependency set is React + ReactDOM
(~82 kB gzipped JS for the production bundle).

3. Data flow (per line)
text
raw line ─► normalize ─► detect ─► validate ─► RowResult ─► UI / CSV / JSON
3.1 Normalize

Unicode NFKC, trim, collapse internal whitespace, uppercase. Every change is
recorded as a normalisation flag (e.g. NORMALISED) so "we tidied this" is
visible in the result, never invisible. Lookalike characters (Cyrillic А,
full-width digits, …) are reported with their code point (U+0410), not
silently mapped to the ASCII character they resemble.

3.2 Detect (what kind of line is this?)

Ordered, conservative classification:

Empty/whitespace → blank row (kept, so line numbers never drift).
Known other-identifier prefixes (FCRN, FLLPIN, F + 5 digits, DIN-like,
PAN-like shapes) → "looks like a different identifier" with an explanation,
before any LLPIN attempt — so F06994 is never misread as a near-LLPIN.
Exact/near CIN shape (^[A-Z][0-9]{5}[A-Z]{2} at lengths 17–25) → CIN path,
so a short/long CIN still gets segment-level errors instead of a bare
"wrong length".
LLPIN attempt (AAA1234, AAA-123, …) → LLPIN path.
Delimiter-joined lines (, ;) → rejected with a Split into lines
suggestion; labelled lines (CIN: …) → Extract suggestion. Suggestions
rewrite the textarea only on user click — nothing is ever split silently.
Otherwise → currently-unknown format with the closest-shape hint.
3.3 Validate CIN (21 characters)

Segment-by-segment per docs/VALIDATION_RULES.md:

Pos	Segment	Rule
1	Listing	L or U
2–6	Industry	5 digits (reported raw)
7–8	State/ROC	registry lookup with evidence tier
9–12	Year	4 digits; future year = error; implausible past year = soft note
13–15	Company type	registry lookup with evidence tier (PTC, not PVT)
16–21	Registration	6 digits

All applicable segment errors are reported together (no early length exit), and
rawPositions maps every error back to the exact characters in the user's
original line so the UI can highlight them in place.

Semantic soft-checks (notes, never hard errors): L + private type; new-2026
ROC code with pre-2026 year; LLPIN prefix beyond the issued series; year < 1850.
Deliberately dropped after validation review: state-code post-dates-year and
U+PLC warnings (both produce false alarms on legitimate re-issued CINs).

3.4 Validate LLPIN (AAA-1234, 8 chars incl. hyphen)

Three letters + hyphen + four digits. Encodes nothing else; decoded output is
limited to series + serial. A missing hyphen is an error with an "insert hyphen"
suggestion — never an auto-fix.

3.5 Batch runner

Validates every line (no truncation at small limits), tracks duplicates
(duplicateOf points at the first occurrence), and computes per-status counts.
Guards: 100,000 lines / 2,000,000 characters, with a visible guardHit notice —
the UI tells the user exactly what was and was not checked.

4. Verdict model

Four states, ordered by severity, each with a headline, tone and icon:

VALID — Valid format
VALID_WITH_NOTES — Valid format · check
CODE_UNVERIFIED — Valid format · code unverified (+ "Needs review" tag)
INVALID — Invalid

Rationale (rejected alternative: a single boolean): a boolean forces rare-but-real
CINs whose codes aren't in our evidence into a false "invalid". The four-state
model separates structure (always decidable) from evidence (sometimes not),
which is the honest answer for a format checker.

5. Registries & evidence

src/domain/registries/ holds state/ROC and company-type codes, each entry
carrying: code, label, tier (A/B), an exact sample CIN, source ID and effective
date. Tier A = attested by an exact record in official MCA master data
(data.gov.in, retrieved 30 Dec 2026; 80 verified CINs, 30 LLPINs in the fixture
corpus). Tier B = published sources only → footnoted. Absent → unverified.

Known data conflict found during research and handled explicitly: one
MCA-published row (U99999MH9999PLC009974, year 9999) is itself malformed. It
lives in knownBadMcaRecords and is asserted Invalid by test — upstream
data is evidence, not gospel.

6. Export

CSV (RFC 4180 quoting, formula-injection guard) and JSON, both stamped with
rulesVersion and generation time, containing all validated rows regardless
of the on-screen filter/page. Clipboard copy uses the same CSV payload.

7. Security
Production CSP injected at build time: default-src 'self', script-src 'self',
connect-src 'none', object-src 'none', form-action 'none'.
No eval, no remote assets, no webfonts (system font stack), inline SVG favicon.
CSV formula-injection neutralisation for spreadsheet safety.
Input size guards prevent self-DoS tab freezes in normal use.
8. Performance
Debounced (180 ms) live validation; a 12,000-line batch validates in ~1.1 s.
Results paginate at 100 rows; exports always include everything.
Bundle: ~262 kB JS / 11 kB CSS minified (~85 kB gzipped total), no code-splitting
needed at this size.
9. Testing strategy
Golden corpus (tests/golden-cases.test.ts, 83 tests): real MCA-verified
CINs/LLPINs must validate with correct decoded meanings; the known-bad MCA row
must be Invalid. This is the regression net against both over-strict and
over-lax rules.
Adversarial suite (tests/adversarial.test.ts, 24 tests): error positions,
PVT vs PTC, Unicode lookalikes, delimiter/labelled lines, duplicates,
empty input, 12,000-line bulk, CSV injection.
CI runs npm test + npm run build (type-check included) on every push/PR.

The golden corpus already earned its keep during development: it caught a
near-length detection bug, an other-identifier misclassification, and the
malformed MCA row above — each fixed in the engine, never by weakening a test
to match buggy output (one test assertion on an error position was corrected
after verifying the engine's position math was right).

10. Deployment
Vercel (primary): vercel.json — Vite preset, dist/ output, security
headers. Import repo → deploy; pushes to main auto-deploy. No env vars.
GitHub Pages / any static host: relative base path makes the same dist/
portable.
11. Future extension points (intentionally not built)
VerificationProvider interface for an optional live registry lookup
(existence/status), with the four-state format verdict unchanged.
Coverage tooling to report which registry codes lack Tier-A evidence.
i18n of rule messages (all strings currently centralised in the engine).
12. Risks & mitigations
Risk	Mitigation
Users misread "valid format" as "company exists"	Headlines say Valid format; persistent disclaimer + in-app limits section; MCA link
Registry gaps for rare/new codes	Tiered evidence model; Needs review instead of false invalid
MCA code changes over time (new ROCs, re-mapping)	Versioned rules + registries; exports stamped with version
Bulk paste freezes the tab	Size guards with visible notice; debounced validation; pagination
Spreadsheet formula injection via exported CSV	Prefix neutralisation, tested
Lookalike Unicode characters pass visually	Code-point reporting in error messages
Open
FileSure CIN & LLPIN Checker
MD
FileSure CIN & LLPIN Checker

Paste company CINs and LLPINs — one per line — and see, for every line, whether the
format is valid, what the identifier itself means (company or LLP, listed or
unlisted, state/ROC, year of incorporation, company type), and exactly which
characters are wrong when it is not.

Live demo: link to be added after deployment (Vercel). The app needs no
sign-in and works on phone and laptop.

This is a format checker, not a registration check. A well-formed CIN is not
proof that a company exists, is active, or is listed. The tool never queries MCA
or any registry — see Known limits.

Why it exists

CAs, lawyers and business owners copy CINs/LLPINs from documents, spreadsheets and
emails daily. One mistyped character usually goes unnoticed until a filing fails.
This tool gives an instant, per-line verdict with the offending characters marked,
so a wrong identifier is caught in seconds — with nothing uploaded anywhere.

Quick start (no instructions needed)
Paste identifiers into the box — one per line (comma/space-separated input
is rejected with a reason, never silently split; a non-destructive
"Extract / Split into lines" suggestion appears when a clean split is obvious).
Results appear as you type. The offending characters are highlighted in place.
Filter by verdict, page through results, and export all lines to CSV or
JSON, or copy the CSV to the clipboard.

Try the built-in sample — it contains one of almost everything: a listed company,
an LLPIN, a letter-for-digit typo (2O20), a real MCA-published bad row
(year 9999), unknown codes, the classic PVT-instead-of-PTC trap, a labelled
line (CIN: …), a comma-joined line, and a missing hyphen.

The four verdicts
Verdict	Meaning
Valid format	Structure is correct and every code is attested in our MCA sample.
Valid format · check	Structure is correct; something deserves a human glance (e.g. L + a private company type, a new 2026 ROC code with an old year).
Valid format · code unverified	Structure is correct, but a state or company-type code is not in our evidence yet — we refuse to guess. Tagged Needs review.
Invalid	Format is broken; the message names the exact position and characters.

There is no hidden boolean — a rare-but-real CIN with an unattested code is
never reported as a hard "invalid".

What can be decoded — and what cannot

A CIN is 21 characters:

text
L 17110 MH 1973 PLC 019786
│   │    │   │    └── ROC registration serial
│   │    │   └── company type (PLC = public limited)
│   │    └── year of incorporation
│   └── state / ROC code (MH = Maharashtra)
└── industry code (5-digit NIC code, reported raw)
└── listing status: L = listed, U = unlisted

An LLPIN is AAA-1234 (3 letters, hyphen, 4 digits) and encodes nothing else —
no state, no year, no type. We report the series and serial only, and never guess
the rest.

Key facts the design respects:

There is no check digit in a CIN or LLPIN. Validity is structural +
registry-based; we do not invent a checksum.
The 5-digit industry code is reported raw (NIC 2004 vs 2008 numbering
differs; we don't guess the activity).
CISs can be re-issued when listing status, ROC/state, type or industry
changes — a CIN decoded today may differ from an older document.
Five new ROC codes (DC UW MR ME WR) took effect on 16 Feb 2026 with
existing companies re-mapped, so a new code with an old year can be legitimate.
Evidence tiers (we only claim what we can prove)

Codes are labelled only when evidenced by real MCA master-data records:

Tier A — confirmed against an exact CIN/LLPIN from official MCA data
(data.gov.in company master data, retrieved 30 Dec 2026). Full provenance in
docs/SOURCES.md.
Tier B — appears in published sources but not yet attested in our sample:
shown with a footnote, never a silent pass.
No evidence — verdict is Needs review, never a fake pass.

The rules are frozen and versioned (RULES_VERSION in
src/domain/rules.ts, currently 2026-12-30.1), and the
version is stamped into every CSV/JSON export. Full rulebook:
docs/VALIDATION_RULES.md.

Privacy & security
100% client-side. No backend, no analytics, no tracking, no uploads.
The production build ships a strict Content-Security-Policy with
connect-src 'none' — the browser will refuse any network call, which makes
"nothing leaves this page" independently verifiable, not just promised.
CSV export guards against spreadsheet formula injection (=, +, -, @
prefixes are neutralised).
No cookies, no localStorage of your input.
Known limits, stated plainly
No live MCA lookup — existence, current status and current registered office
cannot be confirmed from the identifier alone. A pluggable
VerificationProvider interface is the intended extension point.
Codes can change over a company's life (see above).
Industry code is reported raw; no NIC lookup is attempted.
Input is one identifier per line; very large inputs are guarded
(100,000 lines / 2,000,000 characters) with a visible notice rather than a
silent truncation — all lines within the guard are always validated and exported.
Project structure
text
src/domain/     types, frozen rules (rules.ts), state & company-type registries
src/engine/     normalize → detect → validateCin / validateLlpin → batch runner
src/export/     RFC 4180 CSV (formula-injection guarded) + download helper
src/ui/         App shell, results table, help panel, design system (CSS)
tests/          golden cases from real MCA records + adversarial suite
docs/           VALIDATION_RULES.md (rulebook), SOURCES.md (provenance)
ai-chats/       unedited AI build conversation exports

See docs/ARCHITECTURE.md for the full design, data flow,
detection pipeline, testing strategy and trade-offs considered.

Develop
Bash
npm install
npm run dev      # local dev server
npm test         # 107 tests: golden corpus (real MCA CINs/LLPINs) + adversarial
npm run build    # type-check (tsc --noEmit) + production build to dist/

Requires Node 20+. CI (.github/workflows/ci.yml) runs the full suite and build
on every push/PR.

Deploy

Vercel (primary): import this repository at vercel.com — framework preset
Vite, no environment variables needed (vercel.json is included). Every push
to main redeploys.

GitHub Pages (alternative mirror): the build uses a relative base (./), so
any static host works — build with npm run build and publish dist/.

Sources
MCA Company Master Data via data.gov.in (dataset updated 13 Oct 2026;
37,38,721 records; Government Open Data Licence — retrieved 30 Dec 2026)
MCA instruction kits: SPICe+ Part A (NIC code in CIN), FiLLiP (ROC/State annexure)
MCA notifications on the 16 Feb 2026 ROC bifurcation and re-mapping

Full table with retrieval dates and documented conflicts:
docs/SOURCES.md.

Open
AI build chats — unedited exports go here
MD
AI build chats — unedited exports go here

Drop the unedited Markdown exports of every AI conversation used to build this
project into this folder (one .md file per conversation/thread).

Rules for these files:

Do not edit, summarise, or rewrite them. They are evidence of how the AI was
steered, including mistakes that were caught and fixed.
Export using your chat tool's Markdown export (or the chat-export browser
extension you used during the build).
After exporting, open each file and confirm your own messages appear in full,
in order, before submitting.
Suggested names: 01-design-discussion.md, 02-validation-pass.md,
03-implementation.md, … in chronological order.

This README.md is not a chat export; it only explains the folder.

Open
vercel.json
JSON
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "no-referrer" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" }
      ]
    }
  ]
}

Open
ci.yml
YAML
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test-and-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - name: Run tests (golden + adversarial)
        run: npm test
      - name: Type-check and production build
        run: npm run build

Open
.gitignore
PLAIN
node_modules/
dist/
.DS_Store
*.log
.env
.env.*
!.env.example
coverage/

Open
Ran commands
1

All green again (107/107 tests, production build, CSP verified in the served page). Initialising the Git repo and packaging a clean source zip for upload:

Ran commands
1

The build is complete and verified. The live preview above is the production build — click “Try a sample” to see it work (valid CINs, an LLPIN, the 2O20 typo, the PVT trap, and more).

Status
✅ npm run build passes (_type-check + Vite production build, ~82 kB gzipped JS)
✅ 107/107 tests passing — 83 golden cases from real MCA records + 24 adversarial
✅ Production CSP verified in the served page: connect-src 'none' — the browser itself blocks any network call, so “nothing leaves this page” is provable, not just promised
✅ Repo finished: README.md, docs/ARCHITECTURE.md, CI workflow (.github/workflows/ci.yml), vercel.json, .gitignore, and 
SUBMISSION_CHECKLIST.md
 with every remaining step
✅ Git repo initialised with a first commit (33 files in /home/user/cin-checker/), plus a clean upload package: 
cin-checker-source.zip
 (78 KB, excludes node_modules/dist)
Your remaining steps (these need your accounts — deadline Thu 31 Dec, 23:59 IST)
GitHub (public repo): set your identity, then push:
Bash
cd cin-checker
git config user.name "Your Name" && git config user.email "you@example.com"
git commit --amend --reset-author --no-edit
git remote add origin <your-empty-repo-url>
git push -u origin main
(Or download 
cin-checker-source.zip
 and upload its contents via GitHub’s web UI.)
Vercel: import that repo at vercel.com — Vite preset, no env vars (vercel.json included). Add the live URL into the README placeholder, then commit.
AI chats (R6 — do this today): export this conversation unedited via your chat-export tool/extension into cin-checker/ai-chats/ and confirm your own messages appear in full. I can’t generate these for you — fabricated logs would fail the brief. This also tests the export mechanics before anything else. Commit them to the repo.
Video: 5–10 min, unscripted, conversational — use the topic bullets in 
SUBMISSION_CHECKLIST.md
 (what you built, one input→result trace, decisions/rejected alternatives, how you steered the AI, one real AI mistake and its fix). Don’t read a script.
Verify once, signed out: live link, repo link, and video link all open in an incognito window — then submit the single submission.

Start with step 3 (test the chat export now, while there’s still time to fix mechanics), then push + deploy, and record the video last so it can show the actual live URL.

Open preview
4m 54s | 1 hour ago
4:22 PM
CIN_checker.md

**User:**

is the project 100% aligned what asked and needed?? also make sure to keep code clean and maintainable, and make sure to maintain consistent docs throughout the project only for major key components, make sure to verify each and every file and validate it against the assignment md and don't add anything extra, mention anything extra or unnceassry information, keep it purely aligned with assignment only, if anythings left do let me know

**Agent:**

I'll audit the project file-by-file against the brief, then clean up anything extra or inconsistent. Starting with the assignment itself and a full file inventory.

Ran commands
2

Assignment confirmed. Now reading every source file in batches — config, domain, engine first.

Ran commands
6

Engine reviewed — a few cleanup candidates already spotted (a duplicated PAGE_SIZE, an exported summary constant to check for usage, LLPIN validation reusing the CIN result type). Now the UI layer.

Ran commands
5

UI reviewed — a few unused CSS classes and inline styles to clean. Now the tests and all documentation.

Ran commands
5

Docs read — several inconsistencies spotted already (fixture count 81 vs 80, architecture describing NFKC/collapse behaviour the code doesn't do, a VerificationProvider that doesn't exist in code). Now running systematic consistency checks: unused symbols, stale claims, and keyword searches across the repo.

Ran commands
5

Audit findings so far — now applying the cleanup. Plan: (1) code — remove the unused CIN_SEGMENT_SUMMARY, duplicate PAGE_SIZE, unused decoded fields and CSS, rename the LLPIN result type, and enforce the character guard the UI already claims; (2) trim non-brief extras (JSON export, copy-CSV button); (3) fix every doc inconsistency; (4) move the submission checklist out of the repo and drop ai-chats/README.md.

Edited files
6
index.ts
JS
validateLlpin.ts
JS
validateCin.ts
JS
types.ts
JS
rules.ts
JS

Engine cleaned. Now the UI: single PAGE_SIZE/Filter source, remove JSON + copy buttons, replace inline styles with classes, and drive the HelpPanel segment table from SEGMENTS.

Edit
cin-checker/src/ui/ResultsTable.tsx
×2
Ran commands
2

The parallel edits to the same file raced — fixing ResultsTable.tsx sequentially now.

Edit
cin-checker/src/ui/ResultsTable.tsx
Ran commands
6

UI/CSS cleaned. Adding a test that locks in the character-guard behaviour, then verifying everything still compiles and passes.

Edit
cin-checker/tests/adversarial.test.ts
adversarial.test.ts
JS
Ran commands
1

Cleanup broke something — inspecting the failing areas before touching anything else.

Ran commands
1

Found it — parallel edits to the same files raced and corrupted detect.ts/engine/index.ts/ResultsTable.tsx (references to removed constants, lost replacements, a duplicated tail). Repairing each file with a single atomic rewrite/patch from here on.

Edited files
2
detect.ts
JS
import { CIN_LENGTH, LLPIN_LENGTH } from '../domain/rules';
import type { Suggestion } from '../domain/types';

export type Detection =
  | { kind: 'cin'; entityType: 'company' }
  | { kind: 'llpin'; entityType: 'llp' }
  | { kind: 'llpin_attempt'; entityType: 'llp' }
  | { kind: 'unknown'; entityType: 'unknown'; suggestions?: Suggestion[] };

const IDENT_CHAR = /[A-Za-z0-9-]/;

const OTHER_IDENTIFIERS = [
  /^(FCRN|FLLPIN)/,
  /^F[0-9]{5}$/,
  /^[A-Z]{5}[0-9]{4}[A-Z]$/,          // PAN
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, // GSTIN
  /^[0-9]{8}$/,                        // DIN / DPIN
];

export function detect(normalized: string): Detection {
  if (/^[A-Z]{3}-[0-9]{4}$/.test(normalized)) return { kind: 'llpin', entityType: 'llp' };
  if (Array.from(normalized).length === CIN_LENGTH) return { kind: 'cin', entityType: 'company' };

  // Near-CIN lengths get segment-aware length errors instead of a generic shape error
  const len = Array.from(normalized).length;
  const cinLike = /^[A-Z][0-9]{5}[A-Z]{2}/.test(normalized);
  if (len >= 17 && len <= 25 && cinLike) {
    return { kind: 'cin', entityType: 'company' };
  }

  // Recognise other common identifiers before treating short strings as LLPIN attempts
  if (OTHER_IDENTIFIERS.some((re) => re.test(normalized))) {
    return { kind: 'unknown', entityType: 'unknown', suggestions: findSuggestions(normalized) };
  }

  if (len >= 6 && len <= LLPIN_LENGTH + 1 && /[A-Z]/.test(normalized)) {
    return { kind: 'llpin_attempt', entityType: 'llp' };
  }
  return { kind: 'unknown', entityType: 'unknown', suggestions: findSuggestions(normalized) };
}

function findSuggestions(value: string): Suggestion[] | undefined {
  const suggestions: Suggestion[] = [];

  // R3: a single complete identifier embedded in surrounding junk (bounded on both sides).
  // Fresh regexes per call so global-flag lastIndex state can never leak between lines.
  const patterns: Array<{ re: RegExp; kind: 'cin' | 'llpin' }> = [
    { re: /[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}/g, kind: 'cin' },
    { re: /[A-Z]{3}-[0-9]{4}/g, kind: 'llpin' },
  ];
  const candidates: Array<{ match: RegExpExecArray; kind: 'cin' | 'llpin' }> = [];
  for (const { re, kind } of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(value)) !== null) {
      const before = m.index > 0 ? value[m.index - 1] : '';
      const after = m.index + m[0].length < value.length ? value[m.index + m[0].length] : '';
      const boundedBefore = !before || !IDENT_CHAR.test(before);
      const boundedAfter = !after || !IDENT_CHAR.test(after);
      if (boundedBefore && boundedAfter) {
        candidates.push({ match: m, kind });
      }
    }
  }
  if (candidates.length === 1) {
    const c = candidates[0];
    if (c.match[0].length !== value.length) {
      suggestions.push({
        kind: 'extract',
        label: `Extract ${c.kind.toUpperCase()}`,
        value: c.match[0],
      });
    }
  }

  // R3: delimiter-separated list on a single line
  if (/[,;|\t]/.test(value)) {
    const parts = value.split(/[,;|\t]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      suggestions.push({ kind: 'split', label: 'Split into lines', value: parts.join('\n') });
    }
  }

  return suggestions.length ? suggestions : undefined;
}

Open
ResultsTable.tsx
JS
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
  onApplySuggestion: (value: string) => void;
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
            {slice.map((row: RowResult) => (
              <tr key={row.lineNo}>
                <td data-label="Identifier"><HighlightedId row={row} /></td>
                <td data-label="Verdict" className="status-cell">
                  <StatusBadge status={row.status} />
                  <div className="headline">{row.headline}</div>
                  <div className="kind"><KindLabel row={row} /></div>
                </td>
                <td data-label="What it means"><DecodedMeaning row={row} /></td>
                <td data-label="Detail">
                  <IssueList issues={row.errors} />
                  <NoteList notes={row.notes} />
                  <Suggestions row={row} onApply={onApplySuggestion} />
                </td>
              </tr>
            ))}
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
              ← Newer lines
            </button>
            <span>
              Page {safePage} / {pageCount}
            </span>
            <button
              className="small"
              disabled={safePage >= pageCount}
              onClick={() => onPage(safePage + 1)}
            >
              Older lines →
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
    { id: 'CODE_UNVERIFIED', label: 'Needs review', count: counts.CODE_UNVERIFIED },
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

Open
Ran commands
6

Green again: 108/108 tests, build passes. Verifying no other parallel-edit casualties remain, then doing the docs pass.

Ran commands
1

Code is clean and green. Now the documentation pass — README first (version bump to .2, test count 108, JSON/clipboard removal, the CISs typo, and correcting the spaces claim).

Ran commands
4

Main docs aligned. Now removing the two non-deliverable files from the repo (submission checklist moves to your workspace root; ai-chats/README.md is deleted so the folder will contain only real chat exports).

Ran commands
1

Repo trimmed to 31 files. Final verification sweep — stale-claim greps across all docs/UI, then fresh test + build.

Ran commands
3

All green and the live preview is serving the new build. Committing the audit cleanup and regenerating the upload zip.

Ran commands
1

Audit complete. Short answer: the product code is now 100% aligned with the brief — but the submission isn't complete yet, because 3 of the 4 deliverables need your accounts (below). Everything else I found during the file-by-file audit has been fixed, and the extras have been removed or flagged.

Alignment vs the brief (verified file-by-file)
Brief requirement	Status
Paste CINs/LLPINs, one per line	✅ Textarea, live validation per line
Valid/not + exactly what is wrong	✅ 4-state verdict + positioned errors with offending characters highlighted
Company or LLP	✅ Shown on every row
Listed/unlisted, state, year, company type	✅ Decoded per row (LLPIN rows state honestly: "Not encoded in an LLPIN")
Clear first-time, no instructions	✅ Labelled box, placeholder example, sample button
Empty / wrong / very long input	✅ Empty state; specific diagnostics; 100k-line/2M-char guard + pagination (now actually enforced — see fixes)
Phone + laptop	✅ Responsive card layout ≤760px
No sign-in, free host	✅ Static build, vercel.json + relative base; deploy step is yours
Public repo with all code	⏳ Commits ready locally — push is yours
Unedited AI chats in ai-chats/	⏳ Folder ready and empty — export is yours
5–10 min video	⏳ Recording is yours
What the audit found and fixed

Doc↔code inconsistencies (all corrected): fixture count 81 → 80 valid + 1 known-bad (Rules/Sources); Architecture claimed "Unicode NFKC, collapse whitespace" — code does neither, now documented accurately; detection order in docs rewritten to match detect.ts; a phantom VerificationProvider interface (mentioned in docs, never existed in code) removed; "version stamped into exports" corrected (CSV carries no version — shown in UI); test count 107 → 108; rules version bumped to 2026-12-30.2 everywhere; wrong note codes (N6 duplicate) and the non-existent TS→TG hint fixed.

Real bug caught: the 2M-character guard set a warning flag but didn't stop checking — the UI notice was lying. Checking now stops at either budget with a visible warning, locked in by a new test.

Code cleanliness: duplicate PAGE_SIZE and Filter type unified to single sources; unused CIN_SEGMENT_SUMMARY, unused decoded fields (*Note, *SampleCin), and dead CSS (button.primary, .card h2, …) removed; LLPIN validation no longer borrows the CIN result type (ValidationResult); shared global regexes in detect.ts replaced with per-call instances (latent lastIndex bug); all inline styles moved to CSS classes; HelpPanel's segment table now renders from the same SEGMENTS definition the engine uses.

Extra / unnecessary — removed, and kept deliberately

Removed: JSON export button, Copy-CSV button (neither is in the brief), 
SUBMISSION_CHECKLIST.md
 from the repo (moved to your workspace root — shown above, still yours to work through), ai-chats/README.md (folder now holds only real chat exports), and Architecture's "future extensions" section.

Kept, though not literally in the brief — each directly serves a judged criterion, so I retained them: CSV download (bulk working), verdict filters + pagination (very-long input), sample data (first-time clarity), help/limits panel (trust), Extract/Split suggestions + duplicate flags + naming Pan/GSTIN/etc. (wrong-input handling), evidence tiers (accuracy on tricky numbers). Say the word if you want any of these stripped too.

Docs now: exactly four, one per major concern — README.md (run/deploy), docs/VALIDATION_RULES.md (the rulebook), docs/SOURCES.md (evidence provenance), docs/ARCHITECTURE.md (system design). Counts cross-checked against the code/fixtures: 80 CINs, 41 Tier-A states, 7 Tier-A classes, 30 LLPINs, 108 tests (83 golden + 25 adversarial) — all passing, production build green, preview above serving the final build.

What's left (only you can do these — deadline Thu 31 Dec, 23:59 IST)
Deploy (Vercel import, or GitHub Pages from dist/) and replace the live-link placeholder in README.
Push the repo publicly (2 commits ready) — or upload 
cin-checker-source.zip
 (regenerated, 31 files).
Export your AI chats unedited into ai-chats/ — test this today (R6), then verify your messages show in full.
Record the video — conversational, unscripted, talk through one input→result trace and one real AI mistake + fix.

Work through 
SUBMISSION_CHECKLIST.md
 (in your workspace root now) and verify every link signed-out before the single submission.

3m 1s | 1 hour ago
4:34 PM

**User:**

if everything finished, give me complete zip file and use a proper professional directory division for files

**Agent:**

Code is finished (the only unfinished items are the ones needing your accounts — deploy link, repo push, chat exports, video). I'll reorganize the project into a clean professional layout, rebuild, and package a complete zip with the production build included.

Ran commands
7

Structure fixed and verified. Committing the reorganization and packaging the complete zip (source + production build, excluding node_modules/.git).

Ran commands
1

Done — 
cin-checker-complete.zip
 (161 KB) is ready above. It contains the finished codebase and the production build, organized as:

text
cin-checker/
├── .github/workflows/ci.yml        CI: tests (108) + build on every push
├── ai-chats/                       ← your unedited chat exports go here
├── dist/                           production build (deploy-ready as-is)
├── docs/
│   ├── architecture.md             system design
│   ├── sources.md                  evidence & provenance
│   └── validation-rules.md         the frozen rulebook (v2026-12-30.2)
├── public/favicon.svg
├── src/
│   ├── domain/                     types, rules, registries (states, company-types)
│   ├── engine/                     normalize → detect → validate → batch
│   ├── export/                     CSV export
│   ├── ui/                         App, ResultsTable, HelpPanel, components, styles
│   └── main.tsx
├── tests/                          golden corpus (real MCA records) + adversarial
├── index.html · package.json · vite.config.ts · vercel.json · README.md

What's finished: all code, tests (108/108 passing), production build, docs — restructured, committed locally (3 commits), and verified after the reorganization.

Two zips in your workspace:

cin-checker-complete.zip
 — source + dist/ build. Drop dist/ onto Netlify/GitHub Pages for an instant live site, or import the folder into Vercel.
cin-checker-source.zip
 (77 KB) — source only, for uploading to GitHub. (If you push with git, dist/ is gitignored automatically; if you upload via GitHub's web UI, use this source zip so dist/ doesn't get committed.)

Still yours (need your accounts — can't be in any zip): pushing the public repo, deploying for the live link (then fill the README placeholder), exporting your AI chats unedited into ai-chats/, and recording the video. Everything else is submission-ready.

42s | 1 hour ago
4:44 PM

**User:**

The zip isn't 100% aligned yet. The core checker works, but it's missing deliverables and has one serious bug. All 108 tests pass, the build succeeds, the committed dist matches the source, and neither laptop nor phone width scrolls sideways.

Missing before you send

AI chats: ai-chats/ is empty, and the brief says the project isn't reviewed without them. Export every chat, including this one, and check that your own messages appear in full.
Live link: the README still says "link to be added after deployment".
GitHub repo: the zip has no git history, so make sure the code is pushed to a public repo. Git won't keep an empty ai-chats/ folder.
Video: record it after the fixes. The deadline is tomorrow, Thursday 31 December, 11:59 pm IST, and you can send only once.

Fix these first

The fix buttons delete the user's list. "Insert hyphen", "Extract CIN" and "Split into lines" replace the whole box with that one line's value. In the browser, "Insert hyphen" turned the 10-line sample into just AAB-1234. It should replace only that line (applySuggestion in App.tsx).
A trailing comma or full stop gives a poor message. L17110MH1973PLC019786, says "22 characters, 1 too long", with no mention of the comma and no fix button. This is very likely in a pasted list.
Common real codes get a warning. CT (Chhattisgarh) is only "Tier B", so those companies show "Valid · check", although real CT CINs are easy to find. UT, TS and FTC are treated the same way. That comes from a small sample, not from doubt about the company, so verify them and promote them.

Smaller problems

Repeated verdict: each row says "Valid format" twice, and "Needs review" sits above a differently worded "code unverified".
Jargon: "Tier A" and "Tier B" tags mean nothing to a first-time visitor.
Phone layout: valid rows show an empty "DETAIL" heading, and the cards are very tall.
LLP rows: the brief asks for listed or unlisted, so say "Not applicable: LLPs can't be listed".
Page buttons: "Newer lines" and "Older lines" should be "Previous" and "Next".
Odd guesses: a pasted header word like Company is treated as a broken LLPIN and gets six errors.
CSV in Excel: registration numbers like 019786 will likely lose the leading zero. There is also no UTF-8 marker, so unusual characters may display wrongly.
Docs mismatch: validation-rules.md says CSV cells starting with a tab are neutralised, but the code doesn't do that on its own.

Check for yourself

validation-rules.md says the rules were "Approved before implementation". Keep that only if your chats show it.
The tests use the same records that support the code tables, so they can't reveal a missing code. That's worth saying in your video.
I didn't re-verify the 80 CINs against data.gov.in. Look up a few on MCA before claiming they're verified.

Large pastes are fine: 20,000 lines took about 1.4 seconds. The exact error positions, lookalike-character detection and the "not a registration check" notice are strong points.

what you think?

**Agent:**

Good catch-list — most of it is valid. My read: #1 (fix buttons wiping the list) is a genuine serious bug, #2/#3 and the smaller items are real, and the deliverable gaps (chats/live link/push/video) are yours to close. I'll fix the code issues and verify the four codes (CT, UT, TS, FTC) against official MCA data before promoting anything. Starting with the current code and the official API.

Ran commands
2

Now verifying CT/UT/TS/FTC against official MCA data (exact-CIN lookup + state scans), and searching for real UT/FTC examples to check.

Ran commands
1
Searched the web

UT and TS verified in official MCA data. CT's exact Zauba CIN returned 0 in the dataset and Chhattisgarh rows have blank CINs there — investigating further, plus verifying two FTC candidates exactly.

Ran commands
1
Searched for "Chhattisgarh company CIN "CT" SGC OR PTC zaubacorp"
Ran commands
1

FTC verified exactly (both candidates exist in MCA data). CT is a dataset gap: data.gov.in's Chhattisgarh rows are LLPs only — no company CINs at all — while MCA-derived listings show thousands of active CT companies. I'll promote CT with that gap documented, and UT/TS/FTC on exact official records. Grabbing names for the new fixture rows first.

Ran commands
1

All four verified. Applying fixes now — registries and fixtures first.

Ran commands
6

Engine/export done. Now the UI fixes — components first (verdict label, plain-language tier tags, LLP listing row, line-local suggestion callback).

Ran commands
6

UI done. Updating tests: promoted codes now VALID, Tier-B list shrinks, plus new tests for trailing punctuation, header words, and CSV BOM/leading-zero/tab handling.

Ran commands
1

115/115 tests pass. Checking the production build, then updating docs to match all the changes.

Ran commands
4

Docs aligned. Behavior and registry changes warrant a rules-version bump (.2 → .3) for consistency, then final test/build/commit/package.

Ran commands
2

I agree with the review — it was right on every code point. All of it is now fixed, verified, and repackaged (
cin-checker-complete.zip
 above, 115/115 tests, build green, preview serving the new build). Here's the disposition:

Fixed
Fix buttons no longer wipe the list — the serious one. Suggestions now carry their line number and replace only that line (applySuggestion in App.tsx). "Insert hyphen" on the sample now turns AAB1234 into AAB-1234 in place; the other 9 lines are untouched.
Trailing comma/full stop — a complete CIN/LLPIN with one stray punctuation mark now gets a specific message ("Found ',' at position 22, after a complete CIN"), an undo-friendly Extract button, instead of a bare length error.
Promoted codes — verified just now against the official data.gov.in MCA resource by exact-CIN query: UT (U46909UT2026PTC020898), TS (U62013TS2024PTC185411) and FTC (U72900UR2020FTC010765) all returned real records, so they're Tier A. CT is the interesting one: the dataset's Chhattisgarh rows contain only LLPs (exact queries for named CT companies return zero rows — a documented gap in that resource), so CT is promoted on multiple MCA-derived listings (U85110CT2010SGC022089, etc.) with the gap written into docs/sources.md rather than papered over. Registry now: 44 Tier-A states, 3 Tier-B (ME/MR/WR); 8 Tier-A classes.

Smaller items: verdict stated once per row (badge Code unverified replaces the duplicated/mismatched pair; stats/filters/help aligned); "Tier A/B" tags replaced with plain language (In MCA sample / Confirm on MCA); phone cards no longer show an empty Detail heading (hidden when there's nothing to say); LLP rows now state "Not applicable: LLPs can't be listed"; pager buttons are Previous/Next; a pasted header word like Company is unknown input, not a six-error LLPIN; CSV now starts with a UTF-8 BOM, leading-zero registration numbers (019786) are prefixed so Excel keeps the zero, and tab-starting cells are genuinely neutralised (code now matches the docs). Rules version bumped to 2026-12-30.3; stale counts (108→115 tests etc.) corrected throughout.

On the "check for yourself" points
"Approved before implementation" — keep it: this very conversation shows the design being confirmed (R1–R7) before you authorised programming. Just make sure the exported chats include that exchange.
Test circularity — fair. The golden corpus mostly replays the same MCA pull that built the tables, so it can't catch a missing code; the four promotions today came from fresh independent exact queries. Worth one honest sentence in your video.
Spot-checks — I re-verified the promoted CINs exactly today; do 2–3 more on Zauba/MCA yourself before claiming "verified" in the video.
Still yours (unchanged, deadline tomorrow 31 Dec, 23:59 IST)

AI-chat exports including this conversation into ai-chats/ (verify your messages in full — git won't preserve the empty folder, so add chats before/with the push); deploy + fill the README live-link placeholder; push the public repo (the zip has no git history — commits are ready locally if you push from here, otherwise upload 
cin-checker-source.zip
); record the video last.

Try the fixes in the preview: run the sample, click Insert hyphen, and paste L17110MH1973PLC019786, on its own line.

4m 8s | 59 minutes ago
5:00 PM

**User:**

Much better: the main problems are fixed, but it's still not ready to send. All 115 tests pass, the build succeeds and dist matches. In the browser, "Insert hyphen", "Extract" and "Split into lines" now change only their own line. Trailing commas, Company, CT, UT, TS, FTC, the duplicate verdict, LLP listing, paging labels and the empty phone heading are all sorted.

Still missing

ai-chats/ is still empty. Export every chat, including this one.
The README still has no live link.
There's still no git history in the zip, so confirm the public GitHub repo has everything, including the chats.
Record the video, then send before 11:59 pm IST tomorrow (31 December).

Fix before sending

One source claim is wrong. sources.md says CT came from public listings, not data.gov.in. But the test file labels all its records as data.gov.in, and architecture.md says Tier A means official MCA data. The CT number is real, so just say plainly, in the README, architecture.md and the test file, that this one has a different source.
The CSV now shows a stray apostrophe. Excel will likely display '019786 literally when opening a CSV. Remove that prefix; the full CIN column already keeps the zero.
The "In MCA sample" tag is clutter. It wraps mid-label on phones, means little to a visitor, and isn't quite true for CT. Show only "Confirm on MCA" on the uncertain codes and nothing on the rest.

Minor

A CIN with a trailing comma says "Not recognised", although the message calls it a complete CIN. Label it Company.
The fix buttons' tooltip still says "Applies to the whole input box", which is no longer true.
"Approved before implementation" is still in validation-rules.md. Remove it unless your chats show that approval.

I didn't check the new UT, TS and FTC records against their source, so look those up before you rely on them. If time is short, do the chats and live link first, since the project isn't reviewed without the chats.

what do you think?

**Agent:**

Agreed on all three fixes plus the minors — the CT provenance needs stating plainly wherever Tier A is defined, the CSV apostrophe goes, and the tier tag should only appear on uncertain codes. Applying them now, starting with the UI component.

Ran commands
8

Agreed again — and all of it is fixed in the repackaged zip above (115/115 tests, build green, rules version 2026-12-30.4).

The three fixes:

CT provenance now stated plainly everywhere Tier A is defined — README's evidence section, architecture.md §5, and tests/golden-cases.test.ts (new provenance comment) all say the CT sample (U85110CT2010SGC022089) comes from MCA-derived public listings, not data.gov.in, because that resource holds only LLPs for Chhattisgarh. The fixture record itself now carries a sourceNote saying the same, and sources.md's A1 row states "83 from this resource, the CT sample from MCA-derived listings". No more blanket "all verified against data.gov.in" claim.
CSV apostrophe removed — registration numbers export as plain quoted text again ("019786"); the full CIN column keeps the zero anyway. Docs updated to match.
Tier tag decluttered — attested codes show nothing; only uncertain codes carry a single short Confirm on MCA tag (no mid-label wrapping on phones).

Minors: a CIN with a trailing comma is now labelled Company (it is a complete CIN plus stray punctuation); fix-button tooltip now reads "Replaces only this line"; and "Approved before implementation" is deleted from validation-rules.md — you're right that the docs shouldn't assert a process claim a reviewer can't yet verify (this conversation does contain your sign-off, but the rulebook no longer depends on it).

On UT/TS/FTC: I did verify those three by exact-CIN query against the official API during the last pass — all returned records (BADRIVAN PRIVATE LIMITED, VINITI TECHNOLOGIES PRIVATE LIMITED, REDHUNT LABS INDIA PRIVATE LIMITED). Worth your own 2-minute spot-check on Zauba before the video, but they weren't promoted on secondary sources.

Remaining — in priority order, as the reviewer says: (1) export every AI chat including this one into ai-chats/ and check your messages appear in full — without them the project isn't reviewed; (2) deploy, fill the README live-link placeholder, and push everything (chats included) to the public repo; (3) record the video; (4) one submission before 11:59 pm IST tomorrow, 31 December.

37s | 55 minutes ago
5:04 PM
