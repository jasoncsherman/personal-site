---
title: "Strava OAuth"
date: 2026-03-03
tool: "Auth.js + Strava"
mode: "learning"
confidence: "growing"
keyLesson: "Authentication is mostly matching every system's idea of the same callback."
status: "draft"
---

Implemented the first real Strava login flow for the Running Dashboard. Auth.js handled the OAuth machinery, but the work was still full of small seams: Strava scopes, custom profile mapping, protected dashboard routes, token tables in Neon, and a callback domain that had to match the deployed app exactly.

The deployment side taught the sharper lesson. A broken Vercel webhook, a mismatched git author email, and a recreated project all mattered as much as the code. The login only worked once the local app, deployed URL, GitHub identity, Vercel setup, and Strava settings all agreed with each other.
