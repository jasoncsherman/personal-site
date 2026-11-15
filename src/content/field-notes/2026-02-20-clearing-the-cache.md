---
title: "Clearing the Cache"
date: 2026-02-20
tool: "Next.js"
mode: "learning"
confidence: "growing"
keyLesson: "Before rewriting code, check whether the build state is stale."
status: "published"
---

The app started flickering on launch today with a Turbopack panic. Turbopack is the tool Next.js uses to bundle the app in development, which is another way of saying it prepares the code so the browser can run it. My first instinct was to treat the crash like a code problem. The actual fix was simpler.

The local `.next` folder had gotten corrupted. That folder is generated build output, not the source of truth, so deleting it is more like clearing a messy workbench than throwing away the project. Next.js rebuilt it cleanly, and the app came back.

This gives me a useful new category: sometimes the code is fine, but the state around the code is stale. I also learned not to overreact to every warning. `npm audit` reports known package vulnerabilities; the safe fix is different from the force fix, which can change major versions and break the app. Today was less about one bug than about learning which parts of the machine are safe to reset.
