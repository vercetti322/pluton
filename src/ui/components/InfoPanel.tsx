import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { sep } from 'node:path';
import { THEME } from '../../ui/theme';

function getCwd(max = 26): string {
  const home = homedir();
  let cwd = process.cwd();

  if (cwd === home || cwd.startsWith(home + sep)) {
    cwd = '~' + cwd.slice(home.length);
  }

  // keep the end of long paths, which is the useful part
  return cwd.length > max ? '…' + cwd.slice(-(max - 1)) : cwd;
}

function getBranch(): string {
  try {
    return (
      execFileSync('git', ['branch', '--show-current'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim() || 'detached'
    );
  } catch {
    return 'none';
  }
}

// read once at startup
const DETAILS = [
  { label: 'cwd', value: getCwd() },
  { label: 'branch', value: getBranch() },
];

export function InfoPanel() {
  const [cwd, branch] = DETAILS;

  return (
    <box flexDirection="row" flexShrink={0}>
      <text fg={THEME.colors.text}>{cwd.value}</text>
      <text fg={THEME.colors.accent}> git:{branch.value}</text>
    </box>
  );
}
