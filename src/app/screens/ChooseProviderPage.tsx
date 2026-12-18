// screens/ChooseProviderPage.tsx
import { theme } from '../../ui/theme';
import type { PlutonScreenProps } from '../../utils/types';
import { useQuitOnEscape } from '../../utils/keys';
import { BoxProps } from '@opentui/react';

const style: BoxProps = {
  flexGrow: 1,
  justifyContent: 'center',
  alignItems: 'center',
};

export function ChooseProviderPage({ navigate }: PlutonScreenProps) {
  useQuitOnEscape();

  return (
    <box {...style}>
      <text fg={theme.text}>Select your Provider</text>
    </box>
  );
}
