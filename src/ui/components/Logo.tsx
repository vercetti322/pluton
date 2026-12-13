import { useTerminalDimensions } from '@opentui/react';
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
  const { width, height } = useTerminalDimensions();
  const fits = width >= 48 && height >= 14;
  return <text fg={theme.text}>{fits ? LOGO : 'pluton'}</text>;
}
