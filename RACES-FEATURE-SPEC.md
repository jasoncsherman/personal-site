# Races — Feature Spec

> Status: **Proposed** (spec only, not built). Drafted 2026-06-17 from a design conversation with Jason. Refines backlog item §1 "Running section" in `PLAN.md` — narrows it from "all running" to **races only**, sourced from Jason's existing Google Sheet.

## What it is

A running section scoped to **races**, not every run. The earlier idea of pulling all activity from Strava was rejected as too heavy for a static, no-secrets site (per-page API calls; see `PLAN.md` §1 and Decisions). Instead the section is powered by the **"RACE HISTORY" Google Sheet** Jason already maintains — a detailed, robust log going back to 2011 (~145 races). The sheet stays the single source of truth; the site reads from it at build time.

Two parts:

1. **A race log** — the list of races, completed (with results) and upcoming (without).
2. **A distance summary** — one row per race distance: how many run, the PR, the PR pace, and which race the PR was set in. This must recompute automatically as the sheet changes.

## Decisions locked (2026-06-17)

| Decision | Choice | Why |
|---|---|---|
| Scope | **Races only**, not all runs | Bounded, curated, content-collection-shaped; avoids the Strava per-page-pull weight. |
| Source of truth | **The existing Google Sheet** ("RACE HISTORY", first tab) | Jason already maintains it and likes it. One place to edit; no second copy to drift. |
| Sync model | **Fetch at build time** (lean: "publish to web" CSV) | Keeps the no-secrets, no-API-key ethos. Latest sheet data lands on each deploy. (Final fetch mechanism — see Open questions.) |
| Completed vs. upcoming | **Derived from the Time field** | Finished races have a time; future races are blank. Cleaner than comparing dates; no manual flag. |
| Virtual races | **Excluded entirely** | Not shown in the log and never eligible for PRs. The `Type = Virtual` tag is the filter. |
| Placeholder / sketch rows | **Expected, treated as upcoming** | Jason sketches future races before they're locked, so partial rows are a permanent feature of the sheet — the importer tolerates them, never errors on them. |
| Distance summary | **Auto-derived at build** from the same data | No hand-maintained stats. Recomputes whenever the sheet (and thus the build) updates. |

> Section **name** is not locked. Working title "Races." Unlike Passport, no distinctive name chosen yet — see Open questions.

## Data source — the sheet

First tab of "RACE HISTORY". Columns, left to right:

| Sheet column | Meaning | Notes |
|---|---|---|
| Y | Year | |
| M | Month number | **Header collides** with the next column (both labelled "M"). Use this to rebuild the date. |
| M | Month name | Redundant with month number. |
| D | Day | |
| City / State / Country | Location | Blank for virtual races. |
| Type | Context tag | Mostly empty; used for `Virtual`, `Track`. **Not** the distance. |
| Distance | Event category | `1M, 5K, 4M, 5M, 10K, 15K, 10M, HM, MA, UM, OTHER, Challenge`. |
| Race Name | Race name | |
| Organizer | Org (NYRR, NYCRUNS, B.A.A., …) | Often blank. |
| Time | Finish time | Stored as structured durations — clean to parse. Blank ⇒ upcoming. |
| Comments | Free text | Carries several things at once: state milestones `(State #38)`, firsts (`first HM`), distance clarifications `(2.6M; 7:55.6/M)`, and the **World Marathon Majors star count** `⭐` (Sydney = 7). |

**Known quirks to handle in the importer (none are blockers):**

- **Duplicate "M" header** — pick the month-number column; rebuild the date from Y + M# + D.
- **Placeholder / sketch rows** — a permanent reality, not an error: Jason sketches upcoming races before they're set, so rows arrive partially filled (e.g. only a city — `Queens`, `Portland`, `ND`, `SD`). The importer must never choke on them. Handling: a row with a date but blank time = **upcoming** (render in the log, no result); a row with **no usable date** can't be placed on the timeline, so omit it from the dated log (optionally surface in a loose "tentative/ideas" area). Either way: no broken entries, no build failure.
- **`Type` vs `Distance`** — `Distance` is the event category; `Type` is environment context (Virtual/Track). Don't conflate.
- **Time field minor drift** — a few rows' stored duration parts differ from the displayed value by ~1 second. Pick one parse path and standardize.

## Content / sync schema (proposed)

Two viable shapes; both keep the sheet as source of truth:

- **Build-time CSV fetch (lean):** publish the first tab to a keyless CSV URL; fetch + parse in an Astro content loader or a small build step; validate each row through a Zod schema so a malformed row fails the build loudly (consistent with the rest of the site). No env var, no secret.
- **Committed snapshot (fallback):** periodically export the sheet to a CSV/JSON in the repo. Same parsing/validation; trades freshness for a build that never depends on Google being reachable.

Normalized per-race shape after parsing:

```ts
// derived, not authored by hand
type Race = {
  date: Date;            // from Y + M# + D
  name: string;
  distance: "1M"|"5K"|"4M"|"5M"|"10K"|"15K"|"10M"|"HM"|"MA"|"UM"|"OTHER"|"Challenge";
  environment?: "Virtual"|"Track"; // from Type
  city?: string; state?: string; country?: string;
  organizer?: string;
  timeSeconds?: number;  // undefined ⇒ upcoming
  // parsed out of Comments (optional, see Open questions):
  note?: string; stateMilestone?: number; majorsStar?: boolean;
  // placement enrichment (optional, see "Enrichment" below):
  overallPlace?: number; overallField?: number;     // e.g. 412 of 6,803
  genderPlace?: number;  genderField?: number;
  agePlace?: number;     ageField?: number; ageGroup?: string; // e.g. "M35–39"
  percentile?: number;   // derived: 1 − place/field
  resultUrl?: string;    // link to the official/Athlinks result page
};
```

## Distance summary (the headline feature)

A table keyed by distance category. For every category, derived at build from the parsed races:

- **Count** — number of completed races at that distance (time present).
- **PR** — fastest finish time.
- **PR pace** — PR time ÷ canonical distance, as `m:ss/mi`.
- **PR race** — the race (and year) the PR was set in.

**Pace requires a known distance, which only the fixed categories have.** Canonical miles used: 1M = 1, 5K = 3.10686, 4M = 4, 5M = 5, 10K = 6.21371, 15K = 9.32057, 10M = 10, HM = 13.1094, MA = 26.2188. So pace is well-defined for those nine.

- **UM (ultra)** and **OTHER** bundle *different actual distances* under one label (OTHER currently spans the France 8K, a 12M, a 20M, the 17.75K, Corporate Challenge 3.5M, Take The Bridge 2.6M…; UM is a 50K today but could be a 50-miler next). The sheet stores distance as a *category label, not a number*, so a single pace row for these is meaningless. Treat UM/OTHER as **count-only** (and optionally list their PR time without a pace), or skip them from the pace table.
- **Challenge** has no times — exclude from this table.
- **Virtual races** are **excluded** from counts and PRs (filtered on `Type = Virtual`). The illustrative snapshot below still reflects the sheet's own bottom-of-page totals, which *include* virtuals; once virtuals are filtered, a few counts (notably 5K, 10K, HM, 1M) will drop. Current PRs are unaffected — none of the standing PRs are virtual results.

### Illustrative snapshot (as of 2026-06-17 — values auto-update at build)

| Distance | # | PR | PR pace | PR race |
|---|---|---|---|---|
| 1M | 13 | 6:04 | 6:04/mi | Brooklyn Mile (2018) |
| 5K | 43 | 22:24 | 7:13/mi | Tracksmith NYC Twilight 5000 (2024) |
| 4M | 9 | 33:35 | 8:24/mi | Run As One 4M (2019) |
| 5M | 0 | — | — | — |
| 10K | 10 | 52:42 | 8:29/mi | UAE Healthy Kidney 10K (2019) |
| 15K | 0* | — | — | — |
| 10M | 5 | 1:26:02 | 8:36/mi | Broad Street Run 10M (2025) |
| HM | 31 | 1:45:13 | 8:02/mi | United NYC Half (2026) |
| MA | 15 | 3:46:35 | 8:39/mi | NCR Marathon (2024) |
| UM | 1 | 4:54:37 | (9:29/mi @ 50K) | Dallas Ultramarathon 50K (2024) |

\* 15K count is 0 completed — the Ted Corbitt 15K is upcoming (Dec 2026), so it shows in the log but not yet in PRs. (Counts here are the categories Jason already totals at the bottom of the sheet.)

## Enrichment — placement & field data (planned, not yet built)

Jason wants to start capturing data the sheet has never held: **overall / gender / age-group placement, field size, percentile, and a link to the official result**. These are the most interesting numbers the finish time alone can't convey (e.g. "412 of 6,803 — top 6%").

Design implications:

- **They live as new columns in the sheet.** The sheet stays the single source of truth, so going forward Jason fills these in (or leaves them blank — they're all optional and the importer treats absence gracefully, exactly like sketch rows). The site reads them like every other field.
- **Backfilling history is a separate, optional job.** Most of these races are timed by orgs that publish public results — NYRR, NYCRUNS, B.A.A., the Majors — and **Athlinks** aggregates a single runner's history across timers, making it the best candidate source. A backfill would be **per-race lookups**, not a bulk pull.
- **Feasibility caveats (why this is "potentially," not "definitely"):** coverage thins out for older (2011–2015) and small local races; **identity matching** is the hard part (confirming a result is Jason's, not another same-named runner — needs the finish time / city / bib to corroborate); some result pages are JavaScript-rendered and need a browser-style fetch. Virtual races are excluded anyway and mostly lack public results.
- **Percentile is derived**, not stored — `1 − place/field` — so it can't drift from the raw numbers.

**Suggested next step (not done yet):** a small feasibility test — look up 1–2 known races (e.g. a recent NYRR race + a Major), see whether the match quality and available fields are good enough, then decide whether to backfill in bulk or only keep the data forward.

## Beyond the summary — what the data also unlocks

The same parsed dataset cheaply supports, if wanted later: a **Majors progression** (the `⭐` count), a **states-visited** count (currently #38), **firsts/milestones** surfaced from Comments, lifetime totals, and an **upcoming-races** strip (blank-time rows). Not committed — noted so the schema doesn't foreclose them.

## Open questions

- **Section name** — keep "Races," fold under a broader "Running," or give it a distinctive name the way Travel became "Passport"?
- **Sheet hygiene vs. import resilience** — the importer must be tolerant regardless (sketch rows are permanent). Optional one-time tidy: split state-milestone and Majors-star out of Comments into their own columns. (Lean: tolerant importer + optional light tidy; do **not** rely on the sheet staying clean.)
- **Rebuild trigger** — sheet edits won't appear until a build runs. Acceptable to rely on the next git push, or wire a scheduled/manual rebuild so updates aren't stale? (For a few changes a year, low stakes.)
- **Privacy** — the sheet may hold more than the site should show; confirm which columns go public.
- **OTHER/UM display** — count-only, or list PR time without pace?

## Verification (when built)

- Schema validates; a malformed row (bad time, unknown distance category) fails the build loudly.
- Completed/upcoming split is correct: every timed race shows a result; every blank-time race shows as upcoming; placeholder rows are excluded.
- Distance summary recomputes from source: editing the sheet (add a faster race, add a new race) and rebuilding changes the count/PR/pace/PR-race with no code edits.
- PR pace spot-checked against hand math for at least one fixed category (e.g. HM 1:45:13 ÷ 13.1094 mi ≈ 8:02/mi).
- UM/OTHER are not given a single bogus pace row.
