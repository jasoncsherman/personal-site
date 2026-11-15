---
title: "PR Workflow and Deployment Debugging"
date: 2026-03-13
tool: "GitHub + Vercel"
mode: "workflow"
confidence: "growing"
keyLesson: "A clean workflow is part of the product, not just a way to ship it."
status: "published"
---

Day 2 of the workshop was less about one feature and more about how professional building actually moves. I opened my first pull requests today. A branch is a separate copy of the project where I can make a change without touching the working version. A pull request, or PR, is the step where that change gets proposed, looked over on GitHub, and then merged back in. Until now I had been saving everything straight to the main copy.

I used that flow for real changes: a new font, then a full redesign around a warmer amber theme with a shared header and icons throughout. The redesign went more smoothly than I expected, and the reason is design tokens, which are named values like "primary color" that the whole app points to. Change the token once and every screen follows, instead of hunting down colors one by one.

The rough edge was deployment. Pushing to GitHub is supposed to trigger a deploy automatically, and those deploys were failing before the build even started, while deploying by hand from the terminal worked every time. I did not find the root cause today. But it made the path from change to review to live site feel like something that needs care of its own, not just plumbing behind the app.
