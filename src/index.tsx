#!/usr/bin/env bun
import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { App } from './app/App';
import { THEME } from './theme';
import { fetchCopilotClient } from './adapters/copilot/runtime';

// Handle CLI arguments before starting the application
if (process.argv.includes('--version') || process.argv.includes('-v')) {
  const pkg = await Bun.file(
    new URL('../package.json', import.meta.url),
  ).json();

  console.log(`Pluton v${pkg.version}`);
  process.exit(0);
}

let copilotClient = await fetchCopilotClient();

const renderer = await createCliRenderer({
  exitOnCtrlC: false,
  backgroundColor: THEME.colors.background,
  onDestroy: () => process.exit(0),
});

createRoot(renderer).render(<App />);
