import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import {
  defineConfig,
  type TestProjectInlineConfiguration,
} from 'vitest/config';

const keyroveSource = fileURLToPath(
  new URL('../../packages/keyrove/src/index.ts', import.meta.url),
);

const reactProject = (major: 18 | 19): TestProjectInlineConfiguration => ({
  resolve: {
    alias: {
      '@mixedrays/keyrove': keyroveSource,
      react: `react${major}`,
      'react-dom': `react-dom${major}`,
    },
  },
  test: {
    name: `react${major}`,
    include: ['*.test.tsx'],
    setupFiles: ['setup.ts'],
    provide: { reactMajor: String(major) },
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      screenshotFailures: false,
    },
  },
});

export default defineConfig({
  test: { projects: [reactProject(18), reactProject(19)] },
});
