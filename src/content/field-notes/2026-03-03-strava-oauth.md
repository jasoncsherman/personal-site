---
title: "Strava OAuth"
date: 2026-03-03
tool: "Auth.js + Strava"
mode: "learning"
confidence: "growing"
keyLesson: "Authentication is mostly matching every system's idea of the same callback."
status: "published"
---

Built the first real login for the Running Dashboard today: "Sign in with Strava." This is OAuth in practice. Instead of my app ever seeing my Strava password, it sends me over to Strava, Strava asks whether I approve, and then Strava sends me back with a kind of permission slip. Auth.js is the library that handles that back-and-forth so I do not have to build it by hand.

The part that makes it click is the callback. That is the address Strava sends me back to once I approve, and Strava will only use an address it has been told about ahead of time. If the app lives at one address and Strava's settings name another, the login just fails. I also learned what scopes are: the specific permissions the app asks for, like reading my activities, and nothing more.

The sharper lesson was on the deployment side. Pushes to GitHub were not triggering deploys, my git identity was set to a junk auto-generated email, and I ended up recreating the Vercel project to get the connection working, which changed the site's address and meant updating Strava's settings again. The login only worked once my laptop, GitHub, Vercel, and Strava all agreed with each other.
