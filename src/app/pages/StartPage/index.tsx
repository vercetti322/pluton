import type { PlutonProvider } from '../../../sdk/auth/types';
import { THEME } from '../../../theme';
import { useProviderPicker } from '../../hooks/useProviderPicker';
import { InfoPanel } from './components/InfoPanel';
import { KeyHints } from './components/KeyHints';
import PlutonLogo from '../../common/Logo';
import { ProviderAuthFlow } from './components/ProviderAuthFlow';
import { ProviderList } from './components/ProviderList';
import { ProviderSearch } from './components/ProviderSearch';
import { useState } from 'react';

interface StartPageProps {
  providers: PlutonProvider[];
  onProviderConfigured: () => void;
}

export function StartPage({
  providers,
  onProviderConfigured,
}: Readonly<StartPageProps>) {
  const [selectedProvider, setSelectedProvider] = useState<PlutonProvider>();
  const { filter, filteredProviders, selectedIndex } = useProviderPicker(
    providers,
    setSelectedProvider,
    () => setSelectedProvider(undefined),
    selectedProvider,
  );

  return (
    <box width="100%" height="100%" flexDirection="column" padding={2} gap={1}>
      {/* logo */}
      <box
        flexDirection="row"
        justifyContent="center"
        alignItems="flex-start"
        gap={4}
        paddingTop={3}
        marginBottom={3}
        flexShrink={0}
      >
        <PlutonLogo />
      </box>

      {selectedProvider ? (
        <box width="45%" flexDirection="column" gap={1} alignSelf="center">
          <text paddingLeft={2} fg={THEME.colors.primary}>
            Log into {selectedProvider.name}
          </text>

          <ProviderAuthFlow
            provider={selectedProvider}
            onConfigured={onProviderConfigured}
          />
        </box>
      ) : (
        <box width="45%" flexDirection="column" gap={1} alignSelf="center">
          <text fg={THEME.colors.primary}>
            Welcome! To start, log into your AI provider.
          </text>
          <ProviderSearch filter={filter} />
          <ProviderList
            providers={filteredProviders}
            selectedIndex={selectedIndex}
          />
        </box>
      )}

      <box
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        width="100%"
        boxSizing="border-box"
        marginBottom={2}
        paddingTop={1}
        paddingLeft={4}
        paddingRight={4}
        flexDirection="row"
        flexWrap="no-wrap"
        justifyContent="space-between"
        columnGap={3}
        flexShrink={0}
      >
        <KeyHints
          hints={
            selectedProvider
              ? ['← go back']
              : ['enter confirm', '↑/↓ choose', 'type to filter']
          }
        />
        <InfoPanel />
      </box>
    </box>
  );
}
