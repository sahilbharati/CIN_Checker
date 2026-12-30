# FileSure CIN & LLPIN Checker

Paste company CINs and LLPINs — one per line — and see, for every line, whether the
format is valid, what the identifier itself means (company or LLP, listed or
unlisted, state/ROC, year of incorporation, company type), and **exactly which
characters are wrong** when it is not.

**Live demo:** https://cin-checker-filesurer.vercel.app. The app needs no
sign-in and works on phone and laptop.

> **This is a format checker, not a registration check.** A well-formed CIN is not
> proof that a company exists, is active, or is listed. The tool never queries MCA
> or any registry — see [Known limits](#known-limits-stated-plainly).

## Why it exists

CAs, lawyers and business owners copy CINs/LLPINs from documents, spreadsheets and
emails daily. One mistyped character usually goes unnoticed until a filing fails.
This tool gives an instant, per-line verdict with the offending characters marked,
so a wrong identifier is caught in seconds — with nothing uploaded anywhere.

## Quick start (no instructions needed)

1. Paste identifiers into the box — **one per line** (commas, semicolons and tabs
   are rejected with a reason, never silently split; ordinary spaces are removed
   and noted; a non-destructive "Extract / Split into lines" suggestion appears
   when a clean split is obvious).
2. Results appear as you type. The offending characters are highlighted in place.
3. Filter by verdict, page through results, and download **all checked lines**
   as CSV.

Try the built-in sample — it contains one of almost everything: a listed company,
an LLPIN, a letter-for-digit typo (`2O20`), a real MCA-published bad row
(year `9999`), unknown codes, the classic `PVT`-instead-of-`PTC` trap, a labelled
line (`CIN: …`), a comma-joined line, and a missing hyphen.

## The four verdicts

| Verdict | Meaning |
|---|---|
| **Valid format** | Structure is correct and every code is attested in our MCA sample. |
| **Valid format · check** | Structure is correct; something deserves a human glance (e.g. `L` + a private company type, a new 2026 ROC code with an old year). |
| **Valid format · code unverified** | Structure is correct, but a state or company-type code is not in our evidence yet — we refuse to guess. |
| **Invalid** | Format is broken; the message names the exact position and characters. |

There is **no hidden boolean** — a rare-but-real CIN with an unattested code is
never reported as a hard "invalid".

## What can be decoded — and what cannot

A CIN is 21 characters:

```
L 17110 MH 1973 PLC 019786
│   │    │   │    └── ROC registration serial
│   │    │   └── company type (PLC = public limited)
│   │    └── year of incorporation
│   └── state / ROC code (MH = Maharashtra)
└── industry code (5-digit NIC code, reported raw)
└── listing status: L = listed, U = unlisted
```

An LLPIN is `AAA-1234` (3 letters, hyphen, 4 digits) and encodes **nothing else** —
no state, no year, no type. We report the series and serial only, and never guess
the rest.

Key facts the design respects:

- **There is no check digit** in a CIN or LLPIN. Validity is structural +
  registry-based; we do not invent a checksum.
- The 5-digit industry code is reported **raw** (NIC 2004 vs 2008 numbering
  differs; we don't guess the activity).
- CINs can be **re-issued** when listing status, ROC/state, type or industry
  changes — a CIN decoded today may differ from an older document.
- Five new ROC codes (`DC UW MR ME WR`) took effect on **16 Feb 2026** with
  existing companies re-mapped, so a new code with an old year can be legitimate.

## Evidence tiers (we only claim what we can prove)

Codes are labelled only when evidenced by real MCA master-data records:

- **Tier A** — confirmed against an exact CIN/LLPIN from official MCA data
  (data.gov.in company master data, retrieved 30 Dec 2026). One exception: the
  `CT` (Chhattisgarh) sample comes from MCA-derived public listings, because the
  data.gov.in resource contains only LLPs for Chhattisgarh. Full provenance in
  [`docs/sources.md`](docs/sources.md).
- **Tier B** — appears in published sources but not yet attested in our sample:
  shown with a footnote, never a silent pass.
- **No evidence** — verdict is *Code unverified*, never a fake pass.

The rules are frozen and versioned (`RULES_VERSION` in
[`src/domain/rules.ts`](src/domain/rules.ts), currently `2026-12-30.4`) and shown
in the page footer and help panel. Full rulebook:
[`docs/validation-rules.md`](docs/validation-rules.md).

## Privacy & security

- **100% client-side.** No backend, no analytics, no tracking, no uploads.
- The production build ships a strict Content-Security-Policy with
  `connect-src 'none'` — the browser will refuse any network call, which makes
  "nothing leaves this page" independently verifiable, not just promised.
- CSV export guards against spreadsheet formula injection (`=`, `+`, `-`, `@`
  prefixes are neutralised).
- No cookies, no localStorage of your input.

## Known limits, stated plainly

- **No live MCA lookup** — existence, current status and current registered office
  cannot be confirmed from the identifier alone.
- Codes can change over a company's life (see above).
- Industry code is reported raw; no NIC lookup is attempted.
- Input is one identifier per line; very large inputs are guarded
  (100,000 lines / 2,000,000 characters) with a visible notice rather than a
  silent truncation — all lines within the guard are always validated and exported.

## Project structure

```
public/         favicon.svg
src/domain/     types, frozen rules (rules.ts), state & company-type registries
src/engine/     normalize → detect → validateCin / validateLlpin → batch runner
src/export/     RFC 4180 CSV (formula-injection guarded) + download helper
src/ui/         App shell, results table, help panel, design system (CSS)
tests/          golden cases from real MCA records + adversarial suite
docs/           validation-rules.md (rulebook), sources.md (provenance),
                architecture.md (system design)
.github/        CI workflow (tests + build on every push/PR)
ai-chats/       unedited AI build conversation exports
```

See [`docs/architecture.md`](docs/architecture.md) for the full design, data flow,
detection pipeline, testing strategy and trade-offs considered.

## Develop

```bash
npm install
npm run dev      # local dev server
npm test         # 115 tests: golden corpus (real MCA CINs/LLPINs) + adversarial
npm run build    # type-check (tsc --noEmit) + production build to dist/
```

Requires Node 20+. CI (`.github/workflows/ci.yml`) runs the full suite and build
on every push/PR.

## Deploy

**Vercel (primary):** import this repository at vercel.com — framework preset
*Vite*, no environment variables needed (`vercel.json` is included). Every push
to `main` redeploys.

**GitHub Pages (alternative mirror):** the build uses a relative base (`./`), so
any static host works — build with `npm run build` and publish `dist/`.

## Sources

- MCA Company Master Data via data.gov.in (dataset updated 13 Oct 2026;
  37,38,721 records; Government Open Data Licence — retrieved 30 Dec 2026)
- MCA instruction kits: SPICe+ Part A (NIC code in CIN), FiLLiP (ROC/State annexure)
- MCA notifications on the 16 Feb 2026 ROC bifurcation and re-mapping

Full table with retrieval dates and documented conflicts:
[`docs/sources.md`](docs/sources.md).
