#!/usr/bin/env bun
import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { App } from './app/App';

const renderer = await createCliRenderer({
  // behaviour depends on context, can act as copy or interrupt
  exitOnCtrlC: false,
  onDestroy: () => process.exit(0),
});

createRoot(renderer).render(<App />);
