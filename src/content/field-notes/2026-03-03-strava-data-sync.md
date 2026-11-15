---
title: "Strava Data Sync"
date: 2026-03-03
tool: "Strava API"
mode: "learning"
confidence: "growing"
keyLesson: "A generic error usually means one layer deeper has the useful clue."
status: "published"
---

Pulled my entire Strava history into the Running Dashboard today: 1,979 activities. Strava only hands over 200 at a time, so the sync asks for one page, then the next, until there is nothing left, and saves each activity into the dashboard's own database. That saved copy is the cache. From here on, a sync only has to ask for what is new since the last one.

This is the first time the dashboard has real personal data behind it instead of the promise of a chart. Years of runs, sitting in a table I can actually query.

The hard part was not the loop. It was a login failure that showed up as a vague `OperationProcessingError`, which told me almost nothing. There turned out to be two problems stacked on top of each other. Strava reports errors in its own format, so the login library could not read the real message and gave me a generic one instead. Once that was translated, the actual cause was visible: the client secret, which is basically the app's password with Strava, was out of date. Resetting it fixed the login. The useful clue was there the whole time, one layer below the first error.
