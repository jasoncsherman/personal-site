---
title: "Production-Ready App Workshop"
date: 2026-03-12
tool: "Next.js + Prisma"
mode: "learning"
confidence: "growing"
keyLesson: "Production readiness starts when the boring setup details are part of the build."
status: "published"
---

Day 1 of a two-day workshop on building a production-ready app with Claude Code, and it packed a lot into one session. By the end I had a book club organizer live on the web: people can sign up with an email and password, create a club, add books, and mark each one as want to read, currently reading, or finished.

What is different from my earlier projects is that everything arrives at once. Sign-in, a cloud database, and deployment are all there on day one instead of being added later. Prisma is the new piece for me. It sits between the app and the database, so the app can describe the data it wants in code instead of writing database queries by hand. It does the same job Drizzle does in the Running Dashboard, which makes it feel less like a new concept and more like a different brand of the same tool.

The first deploy failed, and not because of the code. The email attached to my git commits did not match the email on my Vercel account, so Vercel could not tell who the commit belonged to. Adding that email to the account fixed it. That makes "production-ready" feel less like a slogan and more like a checklist of unglamorous details that all have to line up.
