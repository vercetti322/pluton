#!/usr/bin/env node
import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { App } from './app/App';
import { initModelRuntime } from './sdk/runtime/api';
import { THEME } from './theme';

await initModelRuntime();
const renderer = await createCliRenderer({
  exitOnCtrlC: false,
  backgroundColor: THEME.colors.background,
  onDestroy: () => process.exit(0),
});

createRoot(renderer).render(<App />);
