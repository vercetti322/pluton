import type { PlutonProvider } from '../../../sdk/auth/types';
import { THEME } from '../../../theme';
import { useProviderPicker } from '../../hooks/useProviderPicker';
import { InfoPanel } from './components/InfoPanel';
import { KeyHints } from './components/KeyHints';
import PlutonLogo from '../../common/Logo';
import { ProviderList } from './components/ProviderList';
import { ProviderSearch } from './components/ProviderSearch';

interface StartPageProps {
  providers: PlutonProvider[];
}

export function StartPage({ providers }: Readonly<StartPageProps>) {
  const { filter, filteredProviders, selectedIndex } =
    useProviderPicker(providers);
  return (
    <box width="100%" height="100%" flexDirection="column" padding={2} gap={1}>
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

      <text fg={THEME.colors.primary} paddingLeft={2}>
        Welcome! To start, log into your AI provider.
      </text>
      <ProviderSearch filter={filter} />
      <ProviderList
        providers={filteredProviders}
        selectedIndex={selectedIndex}
      />

      <box
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        width="100%"
        boxSizing="border-box"
        marginBottom={2}
        paddingTop={1}
        paddingLeft={2}
        paddingRight={2}
        flexDirection="row"
        flexWrap="no-wrap"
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
