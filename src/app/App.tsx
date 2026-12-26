import { useTerminalDimensions } from '@opentui/react';
import { ChatPage } from './pages/ChatPage';
import { ResizePage } from './pages/ResizePage';
import { StartPage } from './pages/StartPage';
import { getAuthStatus, getProviders } from '../sdk/auth/api';
import { ALLOWED_PROVIDERS } from '../sdk/auth/constants';
import { useCallback, useState } from 'react';

const MIN_WIDTH = 60;
const WIDE_WIDTH = 95; // keep in sync with StartPage

export function App() {
  const { width, height } = useTerminalDimensions();
  const minHeight = width >= WIDE_WIDTH ? 27 : 33;
  const [hasConfiguredProvider, setHasConfiguredProvider] = useState(() =>
    ALLOWED_PROVIDERS.some(
      (providerId) => getAuthStatus(providerId).configured,
    ),
  );
  const handleProviderConfigured = useCallback(
    () => setHasConfiguredProvider(true),
    [],
  );

  if (width < MIN_WIDTH || height < minHeight) {
    return (
      <ResizePage
        width={width}
        height={height}
        minWidth={MIN_WIDTH}
        minHeight={minHeight}
      />
    );
  }

  if (hasConfiguredProvider) {
    return <ChatPage />;
  }

  return (
    <StartPage
      providers={getProviders()}
      onProviderConfigured={handleProviderConfigured}
    />
  );
}
