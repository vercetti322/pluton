#!/usr/bin/env bun
import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { App } from './app/App';

const renderer = await createCliRenderer({
  exitOnCtrlC: true,
  onDestroy: () => process.exit(0),
});

renderer.keyInput.on('keypress', (key) => {
  if (key.name === 'escape') renderer.destroy();
});

createRoot(renderer).render(<App />);
