# Validation Rules — FileSure CIN & LLPIN Checker

**Rules version:** `2026-12-30.4`
**Status:** Frozen ruleset (30 Dec 2026)
**Single source of truth:** application code must not contain a rule that is not listed here.

---

## 1. What this tool does and does not do

**Does:** checks the *format* of an identifier and decodes what the identifier itself encodes.

**Does not:** query the MCA registry; confirm that a company or LLP exists, is active, or that the CIN is current. A CIN has **no check digit**, and MCA publishes no public real-time API (portal search is captcha-gated; Master Data V3 requires a free login; the only official machine-readable source is a periodically refreshed ~1.05 GB CSV on data.gov.in). A CIN changes when listing status, registered-office state/ROC, industry code or company class changes, so decoded fields describe the entity *as encoded when that CIN was issued*.

The page carries a persistent format-only notice to the same effect, and the in-page help repeats these limits in full.

## 2. Evidence tiers

| Tier | Meaning | Use |
|---|---|---|
| **A** | Attested by a real identifier in MCA Company Master Data (data.gov.in) or an MCA notification; `CT` is the one exception, attested via MCA-derived listings where the dataset is incomplete (see §7) | Recognised; label used without caveat |
| **B** | Consistent across multiple reputable secondary sources, not yet attested in our MCA sample | Recognised; detail view notes "commonly recorded — confirm on MCA" |
| **C** | Our documented normalisation / UX decision | Documented here; never a claim about MCA |
| **—** | No reliable evidence | Never invented → `code_unverified` status |

Full source list with retrieval dates: `docs/sources.md`. Golden fixtures: `tests/fixtures/mca-verified.json` (84 valid real CINs, plus 1 known-bad MCA row kept separately, 44 distinct state/ROC codes, 8 class codes, 30 real LLPINs).

## 3. Input processing (Tier C)

| # | Rule |
|---|---|
| P1 | Newlines (`\r\n`, `\n`, `\r`) are the **only** separator. One physical line = one entry. Commas, semicolons, tabs and pipes are never separators; their presence produces a specific diagnostic. |
| P2 | Blank lines (empty after cleanup) are skipped and not counted. Line numbers always refer to the user's original physical lines. |
| P3 | Remove BOM (`U+FEFF`), zero-width characters (`U+200B`–`U+200D`), NBSP (`U+00A0`), then trim leading/trailing whitespace. |
| P4 | Remove ordinary internal spaces (`U+0020`) with info note `spaces_removed`. |
| P5 | Uppercase ASCII letters with info note `uppercased`. |
| P6 | **Never** convert Unicode lookalikes (Cyrillic `А`, full-width `Ｌ`, etc.). Report the character and its `U+XXXX` code point and position. |
| P7 | Preserve `rawInput` exactly as pasted, alongside `normalized`, in results and CSV export. |
| P8 | Maintain a `rawPositions` map from each normalised character back to its raw line index, so positioned errors can be highlighted in the user's own text. Positions are 1-based Unicode code points. |
| P9 | **R3 — non-destructive assistance:** when a line contains an embedded well-formed identifier with surrounding junk, or looks delimiter-separated, offer a user-triggered "Extract / split" action. Never extract automatically; report the exact problem by default. |
| P10 | **R5 — guarded bulk:** validate lines until a guard of 100,000 lines / 2,000,000 characters of line content is exhausted, then stop and warn visibly (later lines are neither shown nor exported); render results in pages of 100 and export all checked rows. |

## 4. Detection (Tier C)

After normalisation:
1. `^[A-Z]{3}-[0-9]{4}$` → **LLPIN**.
2. Length = 21 → **CIN** (structural checks report every fault).
3. Length 17–25 starting `[A-Z][0-9]{5}[A-Z]{2}` → **CIN** (near-length CINs get segment-level errors, not a bare length error).
4. Matches another known identifier shape (FCRN / FLLPIN / `F` + 5 digits, PAN, GSTIN, 8-digit DIN) → **Unrecognised**, with that identifier named. This is checked before the LLPIN attempt so e.g. `F06994` is never misread as a near-LLPIN.
5. Length 6–9 containing a letter and a digit or hyphen → **LLPIN attempt** (report missing/misplaced hyphen, wrong character classes). A bare word with no digit/hyphen (e.g. a pasted spreadsheet header such as `Company`) is not an LLPIN attempt.
6. A complete CIN/LLPIN with one leading/trailing punctuation mark (`,` `.` `;` `:`) → **Unrecognised** (`PUNCTUATION`), naming the character and position, with an Extract suggestion.
7. Otherwise → **Unrecognised**, with the most specific diagnostic:
   - embedded complete CIN or LLPIN with surrounding junk → name the extra characters and positions, do not extract automatically;
   - contains `,`, `;`, `|` or tab → "Enter one identifier per line";
   - looks like a foreign-entity identifier (`FCRN` / `FLLPIN` / `F` + 5 digits) → "Foreign company/LLP identifier — not supported in this version";
   - looks like PAN (`[A-Z]{5}[0-9]{4}[A-Z]`), GSTIN (15 chars), or DIN (8 digits) → name it and say it is not a CIN/LLPIN;
   - fallback → "Expected a 21-character CIN or an LLPIN like AAA-1234; got N characters."

## 5. Result statuses (R1)

| Status | When | Headline |
|---|---|---|
| `VALID` | Structure correct, codes recognised, no notes | **Valid format** |
| `VALID_WITH_NOTES` | Structure correct, plus one or more info notes | **Valid format · check** |
| `CODE_UNVERIFIED` | Structure correct, but a state/ROC or class code has **no** A/B evidence | **Valid format · code unverified** |
| `INVALID` | One or more structural rules broken | **Invalid** |

Decoded fields are shown for `VALID`, `VALID_WITH_NOTES` and `CODE_UNVERIFIED`; an `INVALID` row shows what is wrong, not a partial decode. `duplicate` and `normalized` are orthogonal flags, not statuses. **Never** suggest `O`→`0` or `I`→`1` replacements — a guess could turn a typo into another real company's CIN.

## 6. CIN structural rules (Tier A)

21 Unicode code points. **All** violations are reported with field name, 1-based position range, expected, found, and a plain-English fix hint.

| Pos | Field | Rule |
|---|---|---|
| 1 | Listing status | `L` (listed) or `U` (unlisted) |
| 2–6 | Industry code | 5 ASCII digits (`0`–`9`); shown raw only, no sector name |
| 7–8 | State / ROC code | 2 ASCII letters `A`–`Z`, then checked against registry (§7) |
| 9–12 | Year of incorporation | 4 ASCII digits; `0000` and year > current IST year are **hard errors**; year < 1850 emits an info note |
| 13–15 | Company class | 3 ASCII letters `A`–`Z`, then checked against registry (§8) |
| 16–21 | ROC registration number | 6 ASCII digits; `000000` emits an info note |

Special case: `U99999MH9999PLC009974` is a real row in MCA's published dataset with an impossible year `9999`. It is **Invalid** — a bad source record, not a valid company CIN. This is an intentional golden test.

## 7. State / ROC code registry (`src/domain/registries/states.ts`)

44 codes are Tier A (backed by real CINs in our MCA data.gov.in pull; `CT` via MCA-derived listings — see the documented data.gov.in gap in `docs/sources.md`), 3 codes are Tier B (`ME`, `MR`, `WR` — 2026 ROC codes whose exact CINs postdate the Oct 2026 OGD snapshot). Tier A + Tier B are both recognised; Tier B rows produce `VALID_WITH_NOTES` with a caveat note, never `CODE_UNVERIFIED`. Unknown codes return `CODE_UNVERIFIED` with a confusion hint where one exists (`CG`→`CT`, `LA`→`LH`, `UK`/`UA`→`UR`/`UT`, `DH`→`DN`/`DD`).

Codes introduced by MCA notification **S.O. 4850(E)** (23 Oct 2025, deferred by **S.O. 6112(E)** to **16 Feb 2026**): `DC` (Delhi-II), `UW` (UP-II, Noida), `MR` (Mumbai-II), `ME` (Nagpur), `WR` (Kolkata-II). `DC` and `UW` are Tier A with real 2026 CINs. Sub-jurisdiction codes `PN` (ROC Pune) and `TZ` (ROC Coimbatore) are Tier A.

## 8. Company class registry (`src/domain/registries/company-types.ts`)

Tier A (attested in MCA master data): `PTC` Private limited, `PLC` Public limited, `OPC` One Person Company, `NPL` Section 8 / not-for-profit, `GOI` Central Government company, `SGC` State Government company, `PLN` Public Nidhi company, `FTC` Subsidiary of a foreign company (private). Note: MCA uses `PTC`, **not** `PVT`.

Tier B (secondary guides; conservative wording + caveat): `FLC`, `GAP`, `GAT`, `ULL`, `ULT`. Published guides disagree on some expansions (notably `FLC`, `GAP`, `GAT`); the UI shows short, hedged labels and a caveat.

## 9. LLPIN rules (Tier A)

Format `AAA-1234`: 3 uppercase letters, literal `-`, 4 digits (8 characters including hyphen; 7 alphanumeric — some guides say "7 characters", ignoring the hyphen). No check digit. **Encodes nothing** beyond identity: `Listed`, `State`, `Year of incorporation` and `Company type` all display **"Not encoded in an LLPIN"** with a one-line explanation.

Info notes: lowercase normalised to uppercase; missing hyphen reported as an error (with non-destructive R3 extraction option); prefix beyond the expected issued series (`ADC` as of Sept 2026, Tier B) emits "Prefix higher than expected series — confirm on MCA".

## 10. Semantic notes (R4 — high signal only)

Notes never make a structurally valid identifier invalid.
- `N1` `L` with a private-type class (`PTC`, `OPC`, `GAT`, `ULT`, `FTC`) → "Marked listed, but a private-type company cannot list shares. Check MCA master data."
- `N2` New ROC code (`DC`, `ME`, `MR`, `UW`, `WR`) with year < 2026 → "ROC code introduced 16 Feb 2026; check MCA master data." (Tier A: MCA notification + bifurcation of existing entities.)
- `N3` Year < 1850 → "Before Indian company registration law (1850); confirm the number."
- `N4` Registration number `000000` → "All-zero registration number; confirm on MCA."
- `NORMALISED` Info note describing automatic cleanup (`spaces_removed`, `uppercased`, `invisible_removed`); never changes the status.
- `N6_TIER_B_STATE` / `N7_TIER_B_CLASS` Tier-B caveats (§7–8); `U_STATE` / `U_CLASS` unknown-code notes.
- `N8_PREFIX` LLPIN prefix beyond the expected issued series; `N9_SERIAL` all-zero LLPIN serial.
- Duplicates are a row flag (`duplicate`, `duplicateOf`), not a note.

**Explicitly not warnings:** `U` + `PLC` (unlisted public companies are common); state code introduced after the incorporation year (MCA re-codes CINs, e.g. `U31102LH1985PLC000747`); Tier-B code labels (shown as caveat, not warning).

## 11. Export policy

CSV columns: `line_no, raw, normalized, status, entity_type, listing, activity_code, state_code, state_name, year, company_type, registration_no, errors, notes, duplicate`. RFC 4180 quoting; formula-injection guard prefixes `= + - @ \t \r` (and fullwidth equivalents), including after leading whitespace, with `'`. The file starts with a UTF-8 BOM (for Excel). No telemetry, no network calls (`connect-src 'none'` in the production CSP).
