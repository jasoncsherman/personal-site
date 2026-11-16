# Personal Site — Build Plan

## Status — last updated 2026-11-15

> This block is the **live status** and is updated each session. Everything below it (Context, Decisions, Phases, Verification, Backlog) is kept **frozen as the historical record** — what we planned and why — so don't rewrite those in place; just update this block.

- **V1 (Phases 0–3): ✅ Built & deployed** at https://www.jasoncsherman.com (custom domain pulled forward from the deferred list). Vercel Web Analytics + Speed Insights in place.
- **Resumed 2026-11-14** after a ~5-month gap (last sessions 2026-06-15 → 06-17).
  - The uncommitted June 16–17 work (field notes, conversion index, Passport + Races specs, plan/how-to edits) was committed and pushed.
  - **Races shipped** — `/races`, nav item 06, live 2026-11-14. Upcoming strip + Tentative list, PR-by-distance summary, a **World Marathon Majors** section (first finish per star; repeat finishes matched by city), and the race log by year with a race count per year. Built from a **committed snapshot** of the "RACE HISTORY" Google Sheet (`src/data/races.csv`, parsed and validated in `src/lib/races.ts`; virtual races excluded). Snapshot is as of **2026-11-15** — the page does **not** update when the sheet changes yet.
  - **▶ Next session — Races live(ish) data:** (1) Jason adds a second sheet tab that pulls only the public columns and publishes *that tab* as CSV; (2) link goes in a Vercel env var; (3) fetch at build with the committed snapshot as fallback; (4) daily scheduled rebuild. Done = a sheet edit shows on the site by the next morning with no manual step.
  - **Races open items:** whether sheet Comments should show publicly; Lighthouse a11y pass on `/races`; delete the merged `feature/races` branch and the leftover `.claude/worktrees/` folder.
- **Bookshelf → Readwise Books (prototype, 2026-11-15, branch `feature/readwise-books`, not committed):** Goodreads ruled out (API closed). `/bookshelf` now builds from a committed snapshot of the Readwise Books public feed (`npm run sync:books`): 2 reading, 10 read with ratings + collapsible reviews, 3 TBR, covers downloaded locally. Public token minted ("jasoncsherman.com") and kept in `.env.local`. Old sample Markdown books + Open Library code removed; reviews approved as written. **Still open:** bring Goodreads history into Readwise. Readwise's in-app import is all-or-nothing, so we built a selective one: `scripts/goodreads-import.mjs` (preview → Obsidian checklist → dry run → send; skips books already in Readwise, backs up first). Tested on sample data only. **Next:** Jason exports the Goodreads CSV, adds a private `READWISE_TOKEN`, runs the preview. Also: some covers are a different edition than the one Jason read (Readwise matches the ebook edition); fix via a custom-cover override if wanted. Done = merged and live, with history imported.
- **In flight:** Field Notes backfill — **10 notes** (Feb 17 → Mar 13 `DAILY-LOG.md` entries). 2026-11-14: facts checked against the log (no secrets/URLs), the last five restyled to match the first five (jargon explained in-line), and all 10 flipped to `status: published` and pushed — live, awaiting Jason's read-through on the site. Next: convert the rest of the log (Mar 14 onward) oldest-first. Tracked in `FIELD-NOTES-CONVERSION-INDEX.md`.
- **V1 close-out (remaining):**
  - ~~LinkedIn placeholder links~~ — fixed 2026-11-14 (footer + About now point to the real profile).
  - About links to `/resume.pdf`, which doesn't exist yet (dead link on the live site). Résumé deliberately skipped for now (2026-11-14) — either add the PDF later or hide the link.
  - Real copy on Home / About / Now; mobile (hamburger) nav.
  - Maintenance-workflow proof: add one new book unaided via `HOW-TO-ADD-CONTENT.md`.
  - *(optional perf)* Google Fonts stylesheet is render-blocking (~1.97s est. savings on Home); could async-load or self-host. Deferred unless we want the polish.
- **Done in the 2026-06-16 session:**
  - Field-note IA collision resolved (one concept, one home) — see resolved section below; commit `8d07130`.
  - Accessibility/UX pass against Web Interface Guidelines + Lighthouse on Home: **A11y 100, Best Practices 96, SEO 100, Performance 91**. Fixed: `color-scheme`, `theme-color`, `text-wrap: balance`, and metadata contrast (`--muted` now ≥4.5:1 in both themes). The two console 404s are Vercel insights scripts (preview-only; fine in prod).
- **Backlog / V2 (parked, decisions needed):** **Photos** (how to handle images/display — undecided) · Running section · Travel section · public visitor counter · photo auto-import — details in §Future ideas below.

## Context

Jason is starting his personal website — a portfolio-adjacent project that doubles as a job-search asset. Unlike his data-driven apps (Running Dashboard, Job Leads Tracker), this is a **content-first "living archive"**: a quiet personal signal board showing what he's learning, noticing, making, reading, and thinking about. The vision is captured in detail in his existing design brief (`personal-site-design-brief.md`), written with Codex from a prior conversation, inspired *in philosophy, not appearance* by Conor Luddy's site (https://www.conor.fyi/).

Today's session refined that brief in three ways: (1) added a **Bookshelf** section, (2) folded in a subtle **resume** link, and (3) chose **Astro** over the brief's tentative Astro-vs-Next.js framing. This plan turns the brief + today's decisions into an executable build.

**Definition of done (V1):** A deployed, accessible, fast Astro site with the full section shell in place, one chosen visual direction applied, a small amount of real/placeholder content, and a documented plain-language workflow for Jason to add content himself.

## Decisions locked this session

| Decision | Choice | Why |
|---|---|---|
| Framework | **Astro** | Right tool for a content-first static site; low learning cost (fundamentals transfer); minimal maintenance; "right tool for the job" is a strong portfolio signal alongside his Next.js apps. |
| Content model | **Local Markdown/MDX** with front matter | No database/API keys to break; same Markdown Jason writes in Obsidian; portable, version-controlled. |
| Hosting | **Vercel**, free `*.vercel.app` URL for V1 | His established deploy path; custom domain deferred — no rush. |
| Theme / look | **Decide from the style tile** | Build 3 coded visual directions, pick when seen side by side. |
| Sections | **All** sections shelled in V1 (incl. new Bookshelf) | Jason wants the full structure present even where content comes later. |

## Information architecture

From the brief, plus the new Bookshelf section:

- **Home** — personal billboard + index: name, positioning statement, current focus, selected recent writing/photos/projects/AI-log/reading, restrained invitation to connect.
- **Writing** — notes, essays, reflections, field notes.
- **Photos** — personal albums (Places, Walks, Travel, Light, etc.), each conveying *why* it matters.
- **AI Log** — chronological/thematic record of building his AI skill set; reflective, not technical docs.
- **Bookshelf** *(new)* — books Read / Currently reading / TBR / Abandoned, with a short "why it mattered" note per book.
- **Projects** — personal systems and experiments (incl. this site); status-tagged.
- **Now** — lightweight, frequently-updated snapshot of present attention.
- **About / Collaborate** — concise background, how he works, contact, and a subtle downloadable **resume** link (kept understated to honor the brief's anti-resume tone).

## Content schema (Markdown front matter)

One file per item, grouped in content collections. Representative schemas:

**Bookshelf** (`src/content/bookshelf/*.md`):
```
title, author, status (read|reading|tbr|abandoned),
finished (date, optional), rating (1–5, optional), cover (image, optional)
→ body = "why it mattered" note
```

**Writing** (`src/content/writing/*.md`): `title, type, topic, published, updated, readingTime, status`
**AI Log** (`src/content/ai-log/*.md`): `date, tool, mode (learning|workflow|reflection|experiment), confidence, status, keyLesson`
**Projects** (`src/content/projects/*.md`): `kind, status (forming|exploring|active|paused|shipped|revisiting), started, motivation, currentQuestion, nextStep`
**Photos** (`src/content/photos/*.md`): `place, dateOrSeason, mood, theme, whyItMatters` + associated image folder
**Now / About**: single Markdown pages.

Use Astro **content collections** with a typed schema (Zod) per collection so front matter is validated — adding a book with a typo'd status fails loudly instead of breaking the page.

## Edits to the design brief (do at execution, then file into project)

The brief can only be edited once we exit plan mode. Planned edits:
1. **Add a Bookshelf section** to: Information Architecture, Homepage narrative (selected reading), Metadata System (book schema above), Core Components (book/shelf-item, shelf-status label), Content Strategy initial-archive list (add "2–3 books"), Navigation.
2. **Add resume note** under About/Collaborate: a subtle downloadable PDF link, deliberately understated.
3. **Resolve the stack question**: update Technical Direction to record **Astro chosen** (and why), so the brief reflects the actual decision.
4. **File the brief** into the new project folder: move `personal-site-design-brief.md` → `~/Documents/obsidian-vault/personal-site/personal-site-design-brief.md`.

## Build phases

### Phase 0 — Project setup
- Confirm git identity (`git config --global user.email` / `user.name`); set to the noreply address + "Jason Sherman" if unset.
- Scaffold Astro project at `~/Documents/obsidian-vault/personal-site/` (Astro + TypeScript, MDX integration, image optimization).
- Create project **CLAUDE.md** and **PLAN.md** (copy this plan in), per the running-dashboard templates.
- Apply the brief edits above; move the brief into the folder.
- Update `Dev Reference/PROJECTS.md`: Personal Website → **In Progress**, stack = Astro.
- Initialize git; first commit (after `git status` review, with Jason's OK).

### Phase 1 — Style tile (review gate)
- Build one real, browser-viewable `/style-tile` page presenting **three visual directions** from the brief: *Quiet dark archive*, *Warm editorial notebook*, *Minimal photo-forward index*.
- Each shows palette swatches, typography roles, navigation treatment, and sample components (book entry, writing item, project card, metadata row, contact block).
- **Stop and let Jason pick** before building full pages (per brief's First Command). Theme (dark/light) gets decided here.

### Phase 2 — Prototype pages
After Jason selects a direction, build the section shell using shared components:
- Layout + compact navigation + footer + skip-link.
- Home, Writing index, Photos index, AI Log index, **Bookshelf index** (grouped by shelf status), Projects index, Now, About/Collaborate.
- One representative detail page (e.g. a writing entry) to prove the article template.
- Core reusable components per brief (nav, section heading, index item, metadata row/table, status label, entry cards, contact block).
- Accessibility baked in: semantic HTML, heading order, visible focus, alt text, `prefers-reduced-motion`.

### Phase 3 — Content + deploy
- Seed a small honest archive (per brief: ~1 of each page, 2 writing, 2 photo albums, 2 AI-log, 1–2 projects, **2–3 books**); clearly-marked placeholders where copy is missing. No fabricated bio/achievements.
- Write a plain-language **"How to add content" doc** (add a book / note / project / album, step by step).
- Deploy to Vercel (free URL); update CLAUDE.md + PROJECTS.md with the live URL and repo.

## Documentation plan (per established patterns)

New stack ⇒ document as we go:
- **GLOSSARY.md** — add "Astro", "content collection", "front matter", "style tile", "static site generation".
- **LEARNINGS.md** — Astro vs Next.js trade-off (why Astro here); content-collections pattern.
- **DAILY-LOG.md** — entry at end of session (dated by work date, newest on top).
- **PROJECTS.md** — status + stack + live URL.
- **COMMANDS.md / MY-TOOLS.md** — any new Astro CLI commands / tools installed.
- **INDEX.md** — if any new reference doc is added.
- Project **CLAUDE.md** carries the per-phase doc-update reminders forward across sessions.

## Verification

- `npm run dev` → all section routes load with no console/type errors; content-collection schemas validate.
- Style tile renders all three directions in the browser for side-by-side comparison (Phase 1 gate).
- Keyboard-only pass: skip-link works, focus visible, nav operable; check color contrast; reduced-motion respected.
- Lighthouse (or equivalent) on Home: confirm fast + accessible before deploy.
- Post-deploy: visit the Vercel URL, confirm every section loads and nav works live.
- Jason follows the "How to add content" doc to add one new book unaided — proves the maintenance workflow.

## Deferred (not in V1)

- Custom domain (attach later).
- Importing books/photos from external services (Goodreads/StoryGraph, etc.) — API keys/maintenance; revisit in V2 once the site proves it earns upkeep.
- CMS, auth, database, analytics, comments, newsletter (per brief).

## Future section / feature ideas (backlog)

Captured 2026-06-15. Not committed for any phase yet — parking lot for ideas to flesh out and prioritize later. Each note records what it is, where the data would come from, feasibility, and open questions.

### 1. Running section → **Races** (full spec: `RACES-FEATURE-SPEC.md`)
- **Now specced — see [`RACES-FEATURE-SPEC.md`](RACES-FEATURE-SPEC.md) for the detail.** Summary below; that doc is the source of truth.
- **What it is:** A running section **scoped to races, not every run** — a race log (completed + upcoming) plus a **distance summary** (per distance: count, PR, PR pace, and the race the PR was set in) that recomputes automatically as the source updates.
- **Data source (changed):** Jason's existing **"RACE HISTORY" Google Sheet** (first tab, ~145 races back to 2011) — kept as the single source of truth, read at **build time** (lean: keyless "publish to web" CSV, no API key/secret). This **supersedes the earlier Strava plan**, which was rejected as too heavy (per-page API calls) and off-model for the static, no-secrets site.
- **Locked decisions (2026-06-17):** races-only scope; sheet is source of truth (edit in one place, no second copy); completed-vs-upcoming derived from the Time field; **virtual races excluded entirely**; **sketch/placeholder rows expected and tolerated (treated as upcoming)**; distance summary auto-derived at build.
- **Planned enrichment:** add **placement/field data** (overall, gender, age-group place + field size, percentile, official-result link) Jason has never kept — stored as **new sheet columns** going forward, with an optional per-race web backfill (Athlinks/NYRR/etc.). Feasibility test pending. Tracked in the spec.
- **Still open:** section name (working title "Races"); optional one-time sheet tidy (Comments → columns); rebuild trigger for freshness; privacy; how to display variable-distance categories (UM/OTHER). All tracked in the spec.

### 2. Travel section → **Passport** (full spec: `PASSPORT-FEATURE-SPEC.md`)
- **Now fully specced — see [`PASSPORT-FEATURE-SPEC.md`](PASSPORT-FEATURE-SPEC.md) for the detail.** Summary below; that doc is the source of truth.
- **What it is:** A standalone **Passport** section — a lightweight running log of trips. Each trip is one entry: a hero photo, a metadata stamp (month/year, location, reason), clickable coordinates → Google Maps, and an optional few-sentence note in the body.
- **Locked decisions (2026-06-17):** standalone section (not a Photos facet); name "Passport"; trip note lives in the Markdown body; map shows all pins with the selected year highlighted; flight-path origin = New York City; map tech = D3-geo Robinson projection (no tile service/API key); **Phase 1 = entries + photos, Phase 2 = the interactive map.**
- **Data source:** Manual, Markdown-first — new `passport` content collection with `location`, `start`/`end` dates, `reason`, `lat`/`lng`, `hero`. Store real dates, render month/year only.
- **Still open:** photo handling (rides on §5 below), privacy stance on exact coordinates/dates, and date-range rendering (trips often span months/years). All tracked in the spec.

### 4. Public visitor / page-view counter
- **What it is:** A *visible* on-page counter (the retro "you are visitor #1,234" or per-page view count) shown to visitors — distinct from private analytics. Note: **Vercel Web Analytics is already set up (2026-06-15)** for Jason's own private numbers, so this idea is specifically about the *public-facing* display, not measurement.
- **Data source / state:** Needs somewhere to store and increment a count — the one thing V1's static, no-database, no-secrets model avoids (see Decisions + Deferred, which explicitly parks "analytics"). Two routes: **(a) third-party hit-counter service** (GoatCounter, counterapi, etc.) embedded as a badge — least maintenance, but an external dependency and their styling; **(b) self-hosted** — a Vercel serverless function plus a KV store (Vercel KV / Upstash Redis) — full control and on-brand styling, but reintroduces stateful backend + maintenance.
- **Feasibility:** Medium. Technically straightforward either way; the real cost is philosophical (breaks the no-backend purity) not technical.
- **Tone note:** A visible retro counter has a charming personal-web, anti-corporate vibe that arguably *fits* the "living archive / signal board" ethos better than a slick portfolio would — but can also read as a vanity metric. Deliberate call needed.
- **Open questions:** Site-wide total vs per-page counts? Third-party badge vs self-hosted KV? Where does it live — footer, Home, About? Is the charm worth breaking the static-no-backend principle for V1, or defer to V2?

### 5. Photo auto-import (display albums from an external source)
- **What it is:** Pull photos/albums from an external service and display them on the site, ideally without hand-creating each entry. Jason's preference is **Apple Photos**; open to easier alternatives.
- **Options (researched 2026-06-15):**
  - **Apple Photos** — can expose a Shared Album as a public iCloud web page (People → "Public Website"), but Apple blocks iframe-embedding it and offers no official API. Realistic outcome: a **link-out** to the iCloud album, not a natively-styled gallery on the site. No clean auto-pull.
  - **Flickr** — cleanest true auto-sync: real API + official embed codes + third-party widgets (e.g. SociableKit) that sync an album onto a site. Cost: photos live on Flickr; live-embed inherits their styling and depends on their uptime.
  - **Google Photos** — historically common, but Google restricted its Photos API in 2025 (apps can mostly only read media they uploaded), which broke many "embed my album" tools. Verify current state before relying on it.
- **Middle path (most on-brand):** a small script (run locally or scheduled) that **fetches new photos from a source and commits them into the repo** — downloads the image into the project's image folder and generates a Markdown stub with front matter pre-filled (date/EXIF), leaving `whyItMatters` blank for Jason to fill. Then the normal Astro build bakes them in. Keeps the static, no-secrets, version-controlled model; photos appear "automatically-ish" (pull-on-a-schedule, not live) but land as editable files, preserving the per-photo curation that defines the Photos section. Trade-offs: more upfront script work than pasting an embed, and not instant. Much smoother with an API-having source (Flickr) than with Apple (no clean API makes the fetch step fiddly).
- **Tension:** Live-embed services fight the site's curation ethos (each Photos entry carries a `whyItMatters` note); auto-dumping a raw album undercuts that. The middle path is automation that *feeds* curation rather than replacing it.
- **Open questions:** Accept Apple = link-out only, or switch source to Flickr for true integration? Live embed vs the commit-to-repo middle path? Worth the script-writing effort for V1, or defer?

### Resolved IA question: "field note" used to mean two things
- **The problem:** "Field note" was doing two unrelated jobs. It was (a) the name of a whole section — **Field Notes**, the renamed AI/learning log (schema: `tool`, `mode`, `confidence`, `keyLesson`; a dated record of the learning *process*) — and also (b) one of the `type` values in the **Writing** collection's enum (`Note | Essay | Reflection | Field note`). One Writing entry, `tools-that-earn-their-keep.md`, was tagged `type: "Field note"`, so it read as the same thing as the Field Notes section but lived under Writing.
- **Intended distinction:** Writing = outward-facing thinking (essays/notes/reflections about ideas and tools); Field Notes = inward-facing process (dated log of learning/building, especially the AI work). The collision blurred that line.
- **Resolution (2026-06-16):** Chose option (a) — reserved "Field Notes" for the learning log only. Dropped `"Field note"` from the Writing `type` enum (now `Note | Essay | Reflection` in `src/content.config.ts`) and retagged `tools-that-earn-their-keep.md` as `Reflection`. Each concept now has exactly one home. Also added a `status: draft | published` field to the `fieldNotes` schema (drafts hidden from production builds), and `HOW-TO-ADD-CONTENT.md` is now the single source of truth both content agents should follow. See [[LEARNINGS]] — "Working With Multiple Agents."
- **Status:** ✅ Resolved.

### 3. GitHub contribution heatmap
- **What it is:** The familiar calendar-grid "contribution graph" (the green squares) embedded on the site — likely on Home or About — as a quiet signal of consistent building.
- **Data source:** GitHub. The public contribution data for `jasoncsherman` can be rendered without auth via a few routes: a third-party SVG/image service (zero-maintenance, but an external dependency + their styling), or a build-time fetch of the contributions and self-render to match the site's palette (more control, fits the design system, slightly more code).
- **Feasibility:** Easy–medium. Static SVG embed is trivial. Self-rendered-to-match-theme is the nicer-looking, on-brand option and still modest. Either avoids a runtime secret (public data).
- **Open questions:** Where does it live — Home, About, or a Projects header? Match the chosen site palette (recommended) or accept an off-the-shelf green grid? Refresh cadence — build-time only (updates on each deploy) good enough, or does it need to feel live? Does a code-activity graph fit the site's anti-resume, "living archive" tone, or read too much like a dev portfolio (the one thing the brief steers away from)?

### 6. Field Notes publishing heatmap
- **What it is:** A GitHub-style calendar grid for the Field Notes archive, showing which dates have published notes. Unlike the GitHub contribution heatmap above, this is based on the site's own content dates and should feel more like a learning-log cadence than a code-activity metric.
- **Data source:** `src/content/field-notes/*.md`, using each note's `date` field and filtering out drafts in production once draft filtering is active.
- **Feasibility:** Easy. No external API or runtime state needed; Astro can compute the grid at build time from local Markdown content. Multiple notes on the same day can increase intensity or show a count in the accessible label.
- **Open questions:** Where should it live — Field Notes header, About, or Home? Should intensity reflect note count, confidence, or simply presence/absence? What empty-state copy should appear before the backfill is complete?

### 7. Manual book-cover override (for titles Open Library lacks)
- **What it is:** An optional `cover:` field on bookshelf entries so a book can use a hand-supplied cover image when Open Library has none. Open Library's cover database is volunteer-maintained and patchy — e.g. *A Runner's High* (Dean Karnazes) has no cover in any edition there, so it falls back to the gradient placeholder. (Surfaced 2026-06-16 adding the first self-served book.)
- **Why deferred / not just use Goodreads:** Goodreads/Amazon have the cover, but Goodreads retired its public API in 2020 and Amazon's catalog API needs an affiliate account + keys — exactly the "secrets to maintain" V1 avoids. So the on-brand fix is a manual override, not a second API.
- **Sketch:** add optional `cover: string` to the bookshelf schema (a path like `/covers/runners-high.jpg`); the page prefers `cover` when set, else the fetched Open Library cover, else the placeholder. Drop images in `public/covers/` (or `src/assets/` for optimization). Mirrors the existing `title`/`author` override pattern — keep a manual escape hatch for messy external data.
- **Open questions:** `public/` hotlink vs. `src/assets/` optimized import? Any size/aspect normalization needed so hand-added covers match fetched ones? Worth it now, or only once enough books hit the gap?

### 8. More distinctive nav (revisit)
- **What it is:** The top nav currently uses "Direction A — The Index" (muted two-digit `01`–`08` numbers before each label; shipped 2026-06-16). It's a solid, low-risk default, but Jason isn't in love with any of the explored options and wants room to make the nav feel more distinctive later.
- **Already explored (2026-06-16, via style tile):** A — "The Index" (numbers, chosen); B — "Marginalia" (editorial glyphs `¶ § ◆ →`); C — "Toolbelt" (monoline SVG icons + labels). C is the literal-icons path but carries the most "generic AI website" risk and a recognizability problem for sections like Field Notes / Now / Bookshelf.
- **Directions to consider next:** combine A + B (number *and* glyph); a more custom/hand-drawn mark set; a typographic/interaction treatment (hover reveals, an animated active indicator) rather than icons; or a fundamentally different nav layout (vertical index/contents-page on desktop, not just mobile).
- **Re-entry condition:** revisit once there's real content across sections (so the nav is judged in context, not against placeholders), or sooner if a clear concept presents itself. Build any candidate as a scratch style tile first (the workflow that worked here).
- **Open questions:** Is "distinctive" worth added maintenance/complexity on a nav that already works? Should it stay non-pictographic to protect the editorial tone? Desktop vs. mobile treatments — same or different?
