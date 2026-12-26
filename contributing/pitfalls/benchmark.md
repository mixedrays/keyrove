---
title: Benchmark pitfalls
description: Timer resolution, and Chrome's exit
---

- **Timer resolution decides what can be measured.** Chrome steps `performance.now()` in 5 µs once cross-origin isolated and 100 µs otherwise; Firefox in 20 µs and 1 ms. Past 20 µs the fastest cases blur together, so both bench servers send the isolation headers.
- **Chrome answers `Browser.close` before it exits,** and keeps writing its profile. Removing the profile at once threw `ENOTEMPTY`, which lost the run's report. The profile goes once the process does, and cleanup never throws.
