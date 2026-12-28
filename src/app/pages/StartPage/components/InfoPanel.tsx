import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { sep } from 'node:path';
import { THEME } from '../../../../theme';

function getCwd(max = 26): string {
  const home = homedir();
  let cwd = process.cwd();

  if (cwd === home || cwd.startsWith(home + sep)) {
    cwd = '~' + cwd.slice(home.length);
  }

  return cwd;
}

function getBranch(): string | null {
  try {
    const branch =
      execFileSync('git', ['branch', '--show-current'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim() || 'detached';

    return branch.length > 20 ? `${branch.slice(0, 17)}...` : branch;
  } catch {
    return null;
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
      <text fg={THEME.colors.mutedForeground}> · </text>
      {branch.value && (
        <text fg={THEME.colors.accent}>git({branch.value})</text>
      )}
    </box>
  );
}
