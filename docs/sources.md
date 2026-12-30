# Sources & Evidence — CIN Checker

Retrieved 30 December 2026 (Asia/Kolkata). Rules version `2026-12-30.4`.

## Primary / Tier A

| ID | Source | What it supports |
|---|---|---|
| A1 | **MCA**, *Registrars of Companies (RoC)-wise Company Master Data*, data.gov.in resource `4dbe5667-7b6b-41d7-82af-211562424d9a` (updated 13 Oct 2026; 3,738,721 rows; Government Open Data License – India). https://www.data.gov.in/resource/registrars-companies-roc-wise-company-master-data | 84 valid real CINs (+1 known-bad MCA row kept separately; 83 from this resource, the `CT` sample from MCA-derived listings — see Conflicts) in `tests/fixtures/mca-verified.json`; 44 Tier-A state/ROC codes and 8 Tier-A company class codes; LLPIN `AAA-NNNN` format; real LLPIN series |
| A2 | **MCA**, *Instruction Kit for webform SPICe+ Part A* — primary 5-digit NIC code forms part of the CIN; NIC 2008 reference. https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_SPICe+Part%20A.pdf | CIN positions 2–6 |
| A3 | **MCA**, *Instruction Kit for Form FiLLiP* — Annexure B ROC and State Mapping; FiLLiP allots LLPIN. https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_Form%20FiLLiP.pdf | LLPIN allotment; ROC/state mapping |
| A4 | **MCA**, *Find CIN* (captcha-gated search) and *Master Company Info* (V3 fields). https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html · https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS/company-master-info.html | No anonymous lookup API; authoritative fields |
| A5 | **MCA**, *S.O. 4850(E)* (23 Oct 2025) establishing new ROCs, commencement deferred to 16 Feb 2026 by *S.O. 6112(E)* (30 Dec 2025). Text reproduced at https://taxguru.in/company-law/mca-establishes-rocs-companies-act-2013.html and https://taxguru.in/company-law/mca-defers-registrar-companies-jurisdictions-16th-february-2026.html | `DC`, `UW`, `MR`, `ME`, `WR` effective 16 Feb 2026 |
| A6 | **MCA homepage**, 30 Dec 2026 — ROC/RD bifurcation effective 16 Feb 2026 and re-mapping of existing companies/LLPs. https://www.mca.gov.in/content/mca/global/en/home.html | Re-coding of existing entities into new ROC codes |
| A7 | **Companies Act, 2013**, s. 7(3) (CIN allotment) and s. 12(3)(c) (display); **LLP Act, 2008**, s. 21 (LLPIN display) | Legal basis for identifiers; Act does not specify internal composition |

## Secondary / Tier B (corroborated, caveated)

| ID | Source | Used for |
|---|---|---|
| B1 | FalconEbiz, *CIN Number: Meaning, Format and State Codes Explained* (22 Nov 2026). https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html | State/ROC table incl. 2026 codes, legacy pairs, class labels |
| B2 | ofinlegal, *CIN & LLPIN Lookup* (20 Oct 2026). https://ofinlegal.com/tools-calculators/cin-llpin-lookup/ | "MCA has not published a public specification of the CIN" |
| B3 | CS Pratik K Shah, *State Codes and CIN Format Guide* (22 Aug 2026) and *Main Division of Industrial Activity*. https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/ | State codes; NIC division caution |
| B4 | LegalJini, *CIN Number Search* (12 Nov 2026). https://legaljini.com/tools/cin-search/ | 13 class codes; `TS`, `OR`, `UT` legacy notes; 2026 ROC codes |
| B5 | IncorpX, *LLPIN Number* and *MCA Master Data*. https://www.incorpx.io/blog/llpin-llp-identification-number · https://eazyreach.app/mca-company-master-data | LLPIN format, no encoded fields, MCA login note |
| B6 | RegisterKaro (27 Oct 2026) — Bannari Amman Sugars NIC-code CIN change `L15421TZ1983PLC001358` → `L10721TZ1983PLC001358`. https://www.registerkaro.in/post/importance-of-cin-number-for-companies-in-india | CIN mutability on industry-code change |
| B7 | validatelist, *India CIN Validator*. https://validatelist.com/validate/cin/india/ | No check digit; superseded CINs |

## Provenance note on fixtures

`tests/fixtures/mca-verified.json` was assembled by querying the official data.gov.in MCA resource by exact CIN and exact `CompanyStateCode` using data.gov.in's documented public demonstration API key, plus a public mirror of the same GODL-India dataset used only as a research aid during fixture discovery. **No third-party service is called by the shipped application.** The fixture file contains only public corporate registry identifiers and classification fields — no director, DIN, capital or personal data.

## Conflicts deliberately documented (not silently resolved)

- `PTC` vs `PVT`: MCA master data and authoritative guides use `PTC` for private limited; `PVT` is a common blog error and is **not** accepted.
- `CT` (Chhattisgarh): the data.gov.in resource's Chhattisgarh rows contain only LLPs (the CIN field holds LLPINs; exact-CIN queries for named CT companies return no rows), so CT is attested by multiple MCA-derived public listings (e.g. `U85110CT2010SGC022089`, `U15520CT2001SGC014869`) and was promoted to Tier A on that basis (30 Dec 2026). `UT`, `TS` and `FTC` were promoted the same day on exact-CIN records returned by the official API (`U46909UT2026PTC020898`, `U62013TS2024PTC185411`, `U72900UR2020FTC010765`).
- `OR`/`OD`, `TG`/`TS`, `UR`/`UT`, `CT`/`CG`, `LH`/`LA`: both spellings are documented where real CINs or guides attest them; confusion hints are shown where one is preferred.
- `FLC`, `GAP`, `GAT`, `NPL`: published expansions disagree; Tier-B class codes carry hedged labels plus a caveat.
- LLPIN length: 8 characters including the hyphen, 7 alphanumeric; many guides say "7 characters".
