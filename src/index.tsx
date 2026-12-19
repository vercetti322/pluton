#!/usr/bin/env bun
import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { App } from './app/App';

const renderer = await createCliRenderer({
  exitOnCtrlC: false,
  backgroundColor: '#000000',
  onDestroy: () => process.exit(0),
});

createRoot(renderer).render(<App />);
