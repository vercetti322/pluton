#!/usr/bin/env bun
import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { App } from './app/App';
import { CopilotStartup, initializeStartup } from './app/startup';
import { THEME } from './theme';

if (process.argv.includes('--version') || process.argv.includes('-v')) {
  const pkg = await Bun.file(new URL('../package.json', import.meta.url)).json();
  console.log(`Pluton v${pkg.version}`);
  process.exit(0);
}

let startup: CopilotStartup;
try {
  startup = await initializeStartup({
    newSession: process.argv.includes('--new'),
  });
} catch (error) {
  startup = {
    authStatuses: {},
    messages: [],
    catalog: { models: [], fusionTiers: [] },
    error: error instanceof Error ? error.message : 'Failed to initialize Pluton.',
  };
}

const renderer = await createCliRenderer({
  exitOnCtrlC: false,
  backgroundColor: THEME.colors.background,
  onDestroy: () => process.exit(0),
});

createRoot(renderer).render(<App initialStartup={startup} />);
