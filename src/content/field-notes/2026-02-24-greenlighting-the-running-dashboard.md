---
title: "Greenlighting the Running Dashboard"
date: 2026-02-24
tool: "Strava API"
mode: "experiment"
confidence: "growing"
keyLesson: "Research the constraint before falling in love with the idea."
status: "published"
---

Added the Running Dashboard as a serious project idea today, then did the first pass on whether Strava can actually support it. This feels like the right order. Before sketching charts or features, I need to know whether the data source is accessible, affordable, and stable enough for a personal project.

This is where API is becoming less of a vague acronym. An API is just a way for my app to ask another service for data. Strava's version looks friendly enough for a first integration: free access, generous rate limits for one person's training history, and a single-user mode that fits the project perfectly.

The research also names the hard parts early. OAuth means the app has to ask Strava for permission instead of taking my password. Rate limits mean the app cannot ask for data endlessly. Caching means storing a copy locally so the dashboard is fast. Those constraints do not kill the idea. They make it real enough to build.
