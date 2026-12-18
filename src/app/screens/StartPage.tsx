import { Logo } from '../../ui/components/Logo';
import { useChooseProviderOnEnter, useQuitOnEscape } from '../../utils/keys';
import { PlutonScreenProps } from '../../utils/types';
import { SET_AI_PROVIDER_MESSAGE } from '../../utils/constants';
import { useTypeWriter } from '../../utils/hooks';
import { theme } from '../../ui/theme';
import { BoxProps } from '@opentui/react';

const style: BoxProps = {
  flexGrow: 1,
  gap: 2,
  justifyContent: 'center',
  alignItems: 'center',
};

export function StartPage({ navigate }: PlutonScreenProps) {
  useQuitOnEscape();
  useChooseProviderOnEnter(navigate);

  const typed = useTypeWriter(SET_AI_PROVIDER_MESSAGE, 45, 300);
  return (
    <box {...style}>
      <Logo />
      <text fg={theme.text}>{typed}</text>
    </box>
  );
}
