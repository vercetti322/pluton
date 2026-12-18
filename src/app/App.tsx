import { useTerminalDimensions, BoxProps } from '@opentui/react';
import { theme } from '../ui/theme';
import { createElement, useState } from 'react';
import { PlutonScreen } from '../utils/types';
import { ResizeScreenPage } from './screens/ResizeScreenPage';
import { PlutonScreenSet } from './screens';
import { MINIMUM_SIZE } from '../utils/constants';

const style: BoxProps = {
  width: '100%',
  height: '100%',
  backgroundColor: theme.background,
};

export function App() {
  const [screen, setScreen] = useState<PlutonScreen>('start');

  const { width, height } = useTerminalDimensions();
  const tooSmall = width < MINIMUM_SIZE.width || height < MINIMUM_SIZE.height;

  return (
    <box {...style}>
      {tooSmall
        ? createElement(ResizeScreenPage)
        : createElement(PlutonScreenSet[screen], { navigate: setScreen })}
    </box>
  );
}
