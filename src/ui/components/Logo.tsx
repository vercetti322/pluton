import { theme } from '../theme';

const LOGO = [
  '        ██           ██',
  '██████  ██   ██  ██  ██████  ██████  ██████',
  '██  ██  ██   ██  ██  ██      ██  ██  ██  ██',
  '██  ██  ██   ██  ██  ██  ██  ██  ██  ██  ██',
  '██████  ███  ██████  ██████  ██████  ██  ██',
  '██',
].join('\n');

export function Logo() {
  return <text fg={theme.heading}>{LOGO}</text>;
}
