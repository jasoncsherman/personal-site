---
title: "Running Dashboard Foundation"
date: 2026-03-03
tool: "Next.js + Neon"
mode: "experiment"
confidence: "growing"
keyLesson: "A project feels different once deployment is part of day one."
status: "published"
---

Kicked off the Running Dashboard today with the full foundation in place. The stack has real names now: Next.js for the web app, Tailwind for styling, Drizzle as the layer between the app and the database, Neon as the cloud database, and Vercel as the place that puts the app on the web.

That list can sound like tool soup, but each piece has a job. SQLite was enough for a local app; a deployed app needs data somewhere a server can reach it, so Neon replaces the local file. Vercel connects to GitHub so a push can become a live deploy. Drizzle lets the app talk to the database without writing raw SQL by hand.

The first version is staying narrow: mileage stats, year-over-year views, monthly totals, run counts, and average miles per run. But the bigger choice is to deploy from day one. The app is not just a folder on my laptop anymore. It has a path to the public web, and the production constraints are visible early instead of waiting at the end.
