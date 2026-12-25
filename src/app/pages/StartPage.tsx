import type { PlutonProvider } from '../../sdk/auth/types';
import { THEME } from '../../ui/theme';
import { InfoPanel } from '../../ui/components/InfoPanel';
import { useProviderPicker } from '../hooks/useProviderPicker';
import PlutonLogo from '../../ui/components/Logo';
import { ProviderSearch } from '../../ui/components/ProviderSearch';
import { ProviderList } from '../../ui/components/ProviderList';
import { KeyHints } from '../../ui/components/KeyHints';

interface StartPageProps {
  providers: PlutonProvider[];
}

export function StartPage({ providers }: Readonly<StartPageProps>) {
  const { filter, filteredProviders, selectedIndex } =
    useProviderPicker(providers);
  return (
    <box
      width="100%"
      height="100%"
      flexDirection="column"
      padding={2}
      gap={1}
      backgroundColor={THEME.colors.background}
    >
      {/* logo */}
      <box
        flexDirection="row"
        justifyContent="center"
        alignItems="flex-start"
        gap={4}
        paddingTop={3}
        marginBottom={2}
        flexShrink={0}
      >
        <PlutonLogo />
      </box>

      <text fg={THEME.colors.primary}>
        Welcome! To start, log into your AI provider.
      </text>
      <ProviderSearch filter={filter} />
      <ProviderList
        providers={filteredProviders}
        selectedIndex={selectedIndex}
      />

      <box
        marginTop="auto"
        paddingTop={1}
        flexDirection="row"
        flexWrap="wrap"
        justifyContent="space-between"
        columnGap={3}
        flexShrink={0}
      >
        <KeyHints />
        <InfoPanel />
      </box>
    </box>
  );
}
