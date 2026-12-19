import { Logo } from '../../ui/components/Logo';
import { Prompt } from '../../ui/components/Prompt';
import { useQuitOnEscape } from '../../utils/keys';
import { PlutonScreenProps } from '../../utils/types';
import { BoxProps } from '@opentui/react';
import { useProviderConfigured } from '../../utils/hooks';

const rootStyle: BoxProps = {
  width: '100%',
  height: '100%',
  flexDirection: 'column',
};

const logoStyle: BoxProps = {
  flexGrow: 1,
  gap: 4,
  justifyContent: 'center',
  alignItems: 'center',
};

const promptStyle: BoxProps = {
  width: '100%',
  flexShrink: 0,
  alignItems: 'center',
  paddingBottom: 3,
};

export function ChatPage({ navigate }: PlutonScreenProps) {
  useQuitOnEscape();
  const configured = useProviderConfigured();

  const placeholder =
    configured === null ? '' : 'Type /login to connect AI provider';

  return (
    <box {...rootStyle}>
      <box {...logoStyle}>
        <Logo />
      </box>
      <box {...promptStyle}>
        <Prompt
          placeholder={placeholder}
          model="Claude Sonnet 5.5"
          provider="Anthropic"
          variant="Medium"
        />
      </box>
    </box>
  );
}
