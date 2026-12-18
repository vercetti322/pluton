import { Logo } from '../../ui/components/Logo';
import { useQuitOnEscape } from '../../utils/keys';
import { PlutonScreenProps } from '../../utils/types';
import { BoxProps } from '@opentui/react';

const style: BoxProps = {
  flexGrow: 1,
  gap: 2,
  justifyContent: 'center',
  alignItems: 'center',
};

export function ChatPage({ navigate }: PlutonScreenProps) {
  useQuitOnEscape();
  return (
    <box {...style}>
      <Logo />
    </box>
  );
}
