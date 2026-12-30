---
description: Checks to run while you work and before a pull request
---

# Validation

## While you work

Run `npm run lint` and the tests for the part you changed. [Tests](tests/README.md) has the command for each suite.

## Before a pull request

Run all of these:

```sh
npm run lint
npm test
npm run test:browser   # Needs Chromium: see Setup.
npm run build
```

If the browser tests don't start, install [Chromium](setup.md#browsers).
