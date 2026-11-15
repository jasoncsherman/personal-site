---
title: "Production-Ready App Workshop"
date: 2026-03-12
tool: "Next.js + Prisma"
mode: "learning"
confidence: "growing"
keyLesson: "Production readiness starts when the boring setup details are part of the build."
status: "draft"
---

Day 1 of the workshop compressed a lot into one session: scaffold a Next.js app, connect Neon through Prisma, build email/password auth, create the first book club features, push to GitHub, and deploy to Vercel. It was a useful contrast with smaller local projects because auth, database shape, and deployment all arrived immediately.

The deployment failure was especially clarifying. The code could be fine while the surrounding account setup was wrong; in this case, the git email did not match the Vercel account. Fixing that made the app deploy, and made "production-ready" feel less like a slogan and more like a checklist of real edges.
