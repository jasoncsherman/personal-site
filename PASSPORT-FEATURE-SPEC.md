# Passport — Feature Spec

> Status: **Proposed** (spec only, not built). Drafted 2026-06-17 from a design conversation with Jason. Supersedes backlog item §2 "Travel section" in `PLAN.md`.

## What it is

A travel section reframed as a **Passport** — a running, lightweight log of trips, kept for Jason as much as for visitors. Each trip is one entry: a single hero photo, a short metadata stamp (month/year, location, reason), clickable coordinates, and an optional few-sentence note. A later phase adds an interactive vintage world map with pins and flight paths.

The name "Passport" is deliberate: it gives the section a visual metaphor (stamps, entries, coordinates) and avoids the generic "Travel." It fits the site's living-archive philosophy — a log of where attention has gone, not a polished travel blog.

## Decisions locked (2026-06-17)

| Decision | Choice | Why |
|---|---|---|
| Section name | **Passport** | More distinctive than "Travel"; gives a visual metaphor to lean on. |
| Standalone vs. facet of Photos | **Standalone section** | It has its own metadata shape (coordinates, trip reason) and its own map view; folding into Photos would muddy both. (Resolves the open question in `PLAN.md` §2.) |
| Trip description | **Lives in the Markdown body** | Front matter is the stamp; the optional body is the note. No per-trip "do I add a description page" decision — write a paragraph or don't. |
| Map behavior | **All pins always shown; selected year highlighted** | Keeps the "everywhere I've been" wholeness while letting a year come forward. |
| Flight-path origin ("home") | **New York City** (≈ 40.7128, −74.0060) | Right altitude for the project; ignores the EWR/JFK/LGA distinction on purpose. Stored as one config constant so it's easy to change. |
| Map technology | **D3-geo, Robinson projection** | Gives the wide flattened-globe oval look; SVG pins; great-circle arcs and mileage computed at build time. No tile service, no API key, no runtime secret — fits the static, no-secrets ethos. A Leaflet/MapLibre tile map was rejected: wrong aesthetic (modern GPS look) and adds a maintained dependency. |
| Phasing | **Phase 1 = entries + photos; Phase 2 = map** | Get the backlog of trips in and the photo handling right first; the map is the heavier, deferrable piece. |

## Phasing

### Phase 1 — Entries (the log)
The section works fully without a map.

- New `passport` content collection (schema below).
- Index page: trips as metadata stamps + hero photo, newest first.
- **Year sub-navigation** at the top, in the same metadata design language as the rest of the site (compact, muted, typographic — not buttons). Toggling a year filters/jumps the list. Years are derived automatically from the entries; no manual list to maintain.
- Each trip shows **coordinates** (e.g. `38.7223° N, 9.1393° W`) rendered as a link to `https://www.google.com/maps?q=<lat>,<lng>`, opening in a new tab.
- Optional click-through to a trip detail page when the body has content.
- Depends on the broader **photo handling** decision (still open site-wide — see `PLAN.md` §5). Passport needs one hero image per trip; whatever image pipeline Photos lands on, Passport reuses.

### Phase 2 — The map
- A wide oval world map (Robinson projection via D3-geo), styled to the site palette — vintage/flattened-globe feel, not a tile map.
- A **pin per trip**, placed from its lat/lng.
- **Hover a pin** → tooltip with place name + trip date.
- **Hover** also draws a **great-circle flight path** from New York City to that place, labelled with **mileage** (haversine from the home constant).
- Selected year (from the Phase 1 year nav) **highlights** its pins; all other pins stay visible but dimmed.
- Rendering strategy: pre-render the base map + pins as static SVG at build time; hydrate only the hover interactions (Astro island) so the rest of the page stays light. The map is by far the most interactive thing on the site, so keeping its JS scoped matters.

## Content schema (proposed)

`src/content/passport/*.md` — one file per trip. To add to `src/content.config.ts`:

```ts
const passport = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/passport" }),
  schema: z.object({
    location: z.string(),            // "Lisbon, Portugal"
    start: z.coerce.date(),          // trip start; sort + year-bucket by this
    end: z.coerce.date().optional(), // trip end; omit for single-day/unknown
    reason: z.string(),              // one line — why the trip
    lat: z.number(),
    lng: z.number(),
    hero: z.string().optional(),     // hero photo path (pending photo pipeline)
  }),
});
```

Body = the optional few-sentence note. Filename suggestion: `YYYY-MM-location.md` (e.g. `2025-09-lisbon.md`) so the URL and sort order read cleanly.

> **Decided:** store a real `date`, render **month + year only** (no day). This sorts naturally and avoids inventing a day.
>
> **Still to resolve — date ranges.** Most trips span a date range and can cross months (e.g. late Sept → early Oct). Need a decision on both ends:
> - **Backend:** likely `start` + `end` dates (both stored, day-level), rather than a single `date`. Sort by `start`.
> - **Frontend:** how to render a range when months differ. Same month → `September 2025`. Crosses months → `Sept–Oct 2025`. Crosses years → `Dec 2025 – Jan 2026`. Single-day or unknown end → just the start month/year. Pick the exact format strings at build.
> - **Year nav / map:** which year does a cross-year trip belong to — its `start` year? (Lean: yes, sort and bucket by `start`.)

## Open questions

- **Photo handling** — Passport's hero image rides on the unresolved site-wide image decision (`PLAN.md` §5). Phase 1 can ship with placeholders and wire real images when Photos does.
- **Privacy** — comfortable publishing exact coordinates + dates for every trip? Option to keep some locations vague (city-level only, or omit from the map). Worth a default stance before backfilling.
- **`date` vs `month`+`year`** — see schema note above.
- **Detail page threshold** — does every trip get its own page, or only ones with a body note? (Lean: only when there's body content.)
- **Map empty/sparse state** — how the map reads with only a few pins before the backlog is in.

## Verification (when built)

- Schema validates; a bad lat/lng or missing required field fails the build loudly.
- Year nav derives correctly from entries; toggling filters the right set.
- Coordinate links open the correct Google Maps location.
- Phase 2: pin placement matches coordinates against a known reference; mileage spot-checked against a known NYC→city great-circle distance; hover works by keyboard as well as mouse (accessibility); `prefers-reduced-motion` respected for path animation.
- Lighthouse on the Passport page stays in line with the rest of the site (the map island shouldn't tank performance).
