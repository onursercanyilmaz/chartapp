# Contributing & Testing Guide

Thank you for contributing to **ChartApp**! This guide covers development setup, testing requirements, and how to add new test cases.

---

## Requirements

- **Node.js** `>= 20` (tested on `v24.x`)
- **npm** `>= 10`
- A modern Chromium/Firefox/Safari browser

No API keys, tokens, or backend servers are required.

---

## Local Development

```bash
git clone https://github.com/YOUR_USERNAME/chartapp.git
cd chartapp
npm install
npm run dev
```

---

## Running Tests

ChartApp uses **Vitest**, **jsdom**, and **React Testing Library**.

```bash
# Run all tests once (CI mode)
npm test

# Watch mode during development
npm run test:watch

# Type-check and build production bundle
npm run build
```

---

## How to Add a New Test Case

1. **Naming Convention:** Place test files directly next to the module they test using the `*.test.ts` or `*.test.tsx` suffix (e.g., `src/features/indicators/calculations.test.ts`).
2. **Isolation:** Every test automatically runs with a clean `localStorage` and DOM cleanup via `src/test/setup.ts`.
3. **Example Unit Test:**

```ts
import { describe, expect, it } from 'vitest';
import { calculateSMA } from './calculations';

describe('calculateSMA', () => {
  it('returns the exact average for a valid period', () => {
    const candles = [
      { time: 1, open: 10, high: 11, low: 9, close: 10, volume: 100 },
      { time: 2, open: 20, high: 21, low: 19, close: 20, volume: 100 },
      { time: 3, open: 30, high: 31, low: 29, close: 30, volume: 100 },
    ];
    const result = calculateSMA(candles, 3);
    expect(result).toHaveLength(1);
    expect(result[0].value).toBeCloseTo(20);
  });
});
```

4. **Example Store Test:** Always reset the workspace in `beforeEach`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { useWorkspaceStore } from './workspaceStore';

describe('New feature', () => {
  beforeEach(() => {
    useWorkspaceStore.getState().resetWorkspace();
  });

  it('persists state per symbol', () => {
    // ...
  });
});
```

5. **i18n Requirement:** Whenever you add a new UI label, add it to **both** `tr` and `en` in `src/features/i18n/translations.ts`. The automated test `src/features/i18n/translations.test.ts` enforces 100% key parity.

---

## Pull Request Checklist

- [ ] `npm test` passes with zero failures
- [ ] `npm run build` succeeds with zero TypeScript errors
- [ ] Both Turkish (`tr`) and English (`en`) translations are updated if UI text changed
- [ ] New logic includes unit or component tests covering edge cases
