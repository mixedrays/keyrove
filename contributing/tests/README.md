---
title: Tests
description: Every kind of test, where it runs and the exact command
---

A map of every test in the repo: what each kind covers, where it runs, and the exact command. CI is in `.github/workflows`.

| Guide                           | What's in it                                                                |
| ------------------------------- | --------------------------------------------------------------------------- |
| [Running tests](running.md)     | The commands, every kind of test at a glance, CI, and how to read a failure |
| [Unit tests](unit.md)           | The library's suite in jsdom                                                |
| [Browser tests](browser.md)     | The library's suite in headless Chromium, for focus, Tab order and layout   |
| [React tests](react.md)         | The suite for the React wiring the docs show, on React 18 and 19            |
| [Docs tests](site.md)           | The docs site's suite, and what it checks                                   |
| [Benchmark tests](benchmark.md) | The benchmark's suite, and what it checks                                   |
| [Bundle size](bundle-size.md)   | The size check, and what to do when it fails                                |
