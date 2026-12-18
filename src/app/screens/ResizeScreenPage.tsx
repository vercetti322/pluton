import { useTerminalDimensions, BoxProps } from '@opentui/react';
import { theme } from '../../ui/theme';
import { MINIMUM_SIZE } from '../../utils/constants';
import { useQuitOnEscape } from '../../utils/keys';

const style: BoxProps = {
  flexGrow: 1,
  justifyContent: 'center',
  alignItems: 'center',
};

export function ResizeScreenPage() {
  useQuitOnEscape();
  const { width, height } = useTerminalDimensions();

  return (
    <box {...style}>
      <text fg={theme.text}>
        Resize to at least {MINIMUM_SIZE.width}×{MINIMUM_SIZE.height} (now{' '}
        {width}×{height})
      </text>
    </box>
  );
}
