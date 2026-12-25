#!/usr/bin/env bun
import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { App } from './app/App';
import { initModelRuntime } from './sdk/runtime/api';
import { getProviders } from './sdk/auth/api';

await initModelRuntime();
const providers = getProviders();

const renderer = await createCliRenderer({
  exitOnCtrlC: false,
  backgroundColor: '#211F26',
  onDestroy: () => process.exit(0),
});

createRoot(renderer).render(<App providers={providers} />);
