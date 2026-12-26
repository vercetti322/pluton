#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const entrypoint = fileURLToPath(new URL('../src/index.tsx', import.meta.url));
const child = spawn(
  process.execPath,
  ['--experimental-ffi', '--import', 'tsx', entrypoint, ...process.argv.slice(2)],
  { stdio: 'inherit' },
);

child.once('error', (error) => {
  console.error('Failed to start Pluton:', error);
  process.exitCode = 1;
});

child.once('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
