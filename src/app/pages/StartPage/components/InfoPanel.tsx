import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { sep } from 'node:path';
import packageJson from '../../../../../package.json' with { type: 'json' };
import { THEME } from '../../../../theme';

function getCwd(max = 26): string {
  const home = homedir();
  let cwd = process.cwd();

  if (cwd === home || cwd.startsWith(home + sep)) {
    cwd = '~' + cwd.slice(home.length);
  }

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

const DETAILS = [
  { label: 'cwd', value: getCwd() },
  { label: 'branch', value: getBranch() },
];

export function InfoPanel() {
  const [cwd, branch] = DETAILS;

  return (
    <box flexDirection="row" flexShrink={0}>
      <text fg={THEME.colors.foreground}>{cwd.value}</text>
      <text fg={THEME.colors.accent}> git:{branch.value}</text>
      <text fg={THEME.colors.mutedForeground}>
        {' · '}v{packageJson.version}
      </text>
    </box>
  );
}
