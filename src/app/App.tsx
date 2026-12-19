import { useTerminalDimensions, BoxProps } from '@opentui/react';
import { theme } from '../ui/theme';
import { createElement, useState } from 'react';
import { ResizeScreenPage } from './screens/ResizeScreenPage';
import { PlutonScreenSet } from './screens';
import { MINIMUM_SIZE } from '../utils/constants';
import { PlutonScreen } from '../utils/types';

const style: BoxProps = {
  width: '100%',
  height: '100%',
  backgroundColor: theme.background,
};

export function App() {
  const [screen, setScreen] = useState<PlutonScreen>('chat');
  const { width, height } = useTerminalDimensions();

  const tooSmall = width < MINIMUM_SIZE.width || height < MINIMUM_SIZE.height;
  if (screen === null) return null;

  return (
    <box {...style}>
      {tooSmall
        ? createElement(ResizeScreenPage)
        : createElement(PlutonScreenSet[screen], { navigate: setScreen })}
    </box>
  );
}
