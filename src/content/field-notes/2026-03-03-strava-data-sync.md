---
title: "Strava Data Sync"
date: 2026-03-03
tool: "Strava API"
mode: "learning"
confidence: "growing"
keyLesson: "A generic error usually means one layer deeper has the useful clue."
status: "draft"
---

Built the Running Dashboard sync endpoint and pulled the full Strava history into Neon: nearly two thousand activities, paged through the API and stored locally so future syncs could be incremental. This was the first time the dashboard had real personal data behind it instead of just the promise of a chart.

The hard part was not the loop over activities. It was debugging an OAuth failure that surfaced as a vague `OperationProcessingError`. The fix had two parts: translate Strava's non-standard error format into what Auth.js expected, then reset a stale client secret. The useful signal was there, just hidden below the first error message.
