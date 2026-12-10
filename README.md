# RevRag ABM Orchestrator — Quest 06

> Turn one target BFSI account into a quote-verified 4-role buying committee, regulator-tailored pre-emptive compliance play, one-page visual swimlane timeline, and human-reviewed multi-channel sequence.

## Scope Card

- **Problem (Quest 06 — RevRag AI):** In BFSI, buying decisions are made by a 4-role committee (Economic Buyer, Champion, Technical Evaluator, Risk/Compliance), yet outreach targets single contacts in isolation.
- **User:** RevRag AI's enterprise GTM / founder-led sales team targeting Indian BFSI institutions (NBFCs, Banks, Insurers, Card Issuers, Wealth platforms).
- **One Metric Moved:** Qualified multi-threaded buying-committee coverage & pilot velocity (by warming the Champion first, elevating ROI to the Economic Buyer, arming Tech with SDK architecture, and disarming Risk/Compliance *before* contract discussions).
- **Input:** Any target BFSI company name (plus optional website, vertical, and RevRag focus hook).
- **Output:** Verified 4-role buying committee map (never inventing names), explicitly labeled inferred stakeholder profiles, regulator-specific pre-emptive Compliance One-Pager (RBI / IRDAI / SEBI), 9-touch 4-week multi-channel sequence behind human-review & compliance gates, cross-account overlap flags, and a One-Page Visual Swimlane Timeline.

## Level Ladder & All 3 Stretch Power-Ups

| Milestone | Status | How It Works in Code |
|---|---|---|
| **Lv 1 — Map** | Verified | 6 parallel Exa live searches per account + deterministic literal-quote verification gate (`verifyCandidateStakeholder`). Unfilled roles are flagged `UNFILLED — NOT INVENTED` with referral, statutory filing, and LinkedIn boolean paths. |
| **Lv 2 — Profile & Sequence** | Verified | Every inferred priority/pain is explicitly labeled `Likely, based on role and public activity`. Deterministic 4-week multi-channel choreography (`buildCoordinatedSequence`) threads later touches onto earlier ones without faking replies. |
| **Lv 3 — Orchestrate** | Verified | Full Writer-Critic drafting with Hemingway register + code compliance audit (`auditDraftMessage`, `auditSequenceCadence`). Every draft is locked `humanReviewRequired: true, autoSendAllowed: false`. |
| **Stretch #1 — Risk Blocker & Pre-Emptive Move** | Verified | Auto-detects RBI / IRDAI / SEBI regulatory blockers and schedules a pre-contract Compliance One-Pager in Week 3 (Day 15) with `CLAIM [revrag.ai]` vs `TODO-CONFIRM` epistemic badges. |
| **Stretch #2 — Cross-Account Overlap Flagging** | Verified | `detectCrossAccountOverlaps()` scans all saved account plans across primary and verified group/board executives to prevent colliding sequences (live example: **Rajeev Jain** & **Anurag Chottani** flagged across **Bajaj Finance ↔ Bajaj Finserv**). |
| **Stretch #3 — One-Page Visual Timeline** | Verified | Interactive 4-lane × 4-week SVG/HTML swimlane canvas (`VisualSwimlaneTimeline`) with curved cross-lane dependency arrows, clickable draft/evidence drawer, and landscape One-Page PDF print layout. |

## Real Measured Proof (`npm run eval`)

Executed live against 5 real Indian BFSI target accounts (**Bajaj Finance**, **Bajaj Finserv**, **L&T Finance**, **HDFC ERGO General Insurance**, **Bajaj Housing Finance**):

- **19 / 20 buying-committee roles verified (95%)** from official FY26 annual reports, NSE/BSE filings, IRDAI NL-42 disclosures, and LinkedIn profiles.
- **1 / 20 role honestly flagged UNFILLED** (HDFC ERGO Risk/Compliance) — never invented; paired with referral + registry discovery kit.
- **4 unproven/mismatched candidates rejected** by the deterministic literal-quote verification gate.
- **186 / 186 code compliance checks passed (100%)** across **44 sequenced human-review drafts** (zero hype phrases, zero fake reply claims, zero Week-1 cold email links, >=48h cadence spacing, 100% auto-send disabled).
- **2 real cross-account executive overlaps flagged** automatically across Bajaj Finance & Bajaj Finserv.
- **Measured fresh live runtime:** `28.7s` end-to-end (Bajaj Housing Finance uncached live run); `<0.1s` from disk cache.
- **Measured API cost:** `$0.035` (~**₹2.98 INR**) per full 4-role account plan + 9 sequenced drafts + Compliance One-Pager.

## Honest Limitations

1. Stakeholder names come strictly from publicly indexed pages retrieved at run time; confirm current executive tenure on LinkedIn before sending.
2. Stakeholder priorities and pain points are inferences (`Likely, based on role and public activity`), not confirmed buyer statements.
3. RevRag product metrics and security certifications are cited as vendor `CLAIM`s from `revrag.ai`; customer-specific SLAs are marked `TODO-CONFIRM`.
4. Zero messages are sent automatically — every touch is a draft for human review under channel consent and anti-spam rules.

## Local Development & Verification

```bash
npm install
cp .env.example .env.local   # Add EXA_API_KEY and GEMINI_API_KEY
npm test                     # 7 deterministic unit & adversarial tests
npm run eval                 # Reproduce proof metrics on the 5 verified BFSI accounts
npm run dev                  # http://localhost:3036
```

## Reuse Disclosure

Built fresh for Quest 06 (10 Dec 2026 GTM Buildathon) using standard Next.js 15, Tailwind CSS, Exa Search API, and Gemini JSON generation. Reuses proven anti-hallucination literal-quote verification and Writer-Critic compliance-gate patterns.
