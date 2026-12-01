---
title: "Optimizing Antigravity: Fixing Quota Drain & High CPU via Indexing Control"
date: "2026-03-18"
readTime: "5 min read"
summary: "How disabling automatic background indexing and excluding heavy build directories in settings.json eliminated background quota drain and high CPU load."
tags:
  - Antigravity
  - DevOps
  - Performance
  - AI
visibility: public
---

I was extremely frustrated with how fast my limits were disappearing. The Antigravity support kept saying it was just "high load on the servers from all users," but that turned out to be a distraction from the real issue.

Initially, I wanted to post a rant asking everyone to stop using it so I could actually work. Instead, I followed a tip to check the weekly subreddit regarding known issues and reviewed the discussions. It identified **indexing** as the primary culprit.

## The Journey

- First, I completely broke my IDE agents by applying over-the-top mechanical limitations (like `chattr` and deleting binaries).
- After a clean reinstall, I applied a surgical indexing fix via `settings.json`.

## The Solution

By disabling automatic indexing, I transitioned from background quota chaos to a stable, on-demand assistant. No more quota drain in the background, and no more overheating from watching `node_modules` or `.git`.

```json
// Path: ~/.config/Antigravity/User/settings.json
{
  // === AI LIMITS & QUOTA PROTECTION ===
  // Disables automatic project indexing to save AI Credits
  "antigravity.index.enabled": false,

  // Limits CPU usage to 40% to prevent laptop overheating
  "antigravity.agent.cpuLimit": 40,

  // Disables background telemetry for better privacy and performance
  "antigravity.telemetry.enabled": false,

  // === FILE SYSTEM OPTIMIZATION ===
  // Prevents the agent from watching heavy directories
  "files.watcherExclude": {
    "**/.git/**": true,
    "**/node_modules/**": true,
    "**/dist/**": true,
    "**/build/**": true,
    "**/venv/**": true,
    "**/.idea/**": true
  },

  // === OPTIONAL SETTINGS ===
  "php.suggest.basic": false,
  "python.languageServer": "Default",
  "git.autofetch": true
}
```

## Result

My quotas now last all day, and my laptop isn't trying to take off like a jet engine.
