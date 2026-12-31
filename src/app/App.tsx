import { useTerminalDimensions } from '@opentui/react';
import { ChatPage } from './pages/ChatPage';
import { ResizePage } from './pages/ResizePage';
import { StartPage } from './pages/StartPage';
import { useCallback, useState } from 'react';
import { SUPPORTED_HARNESSES } from '../core/constants';
import { CopilotReadyStartup, CopilotStartup, initializeStartup } from './startup';

const MIN_WIDTH = 60;
const WIDE_WIDTH = 95;

export function App({ initialStartup }: Readonly<{ initialStartup: CopilotStartup }>) {
  const { width, height } = useTerminalDimensions();
  const minHeight = width >= WIDE_WIDTH ? 27 : 33;
  const [startup, setStartup] = useState(initialStartup);
  const [startupError, setStartupError] = useState<string | null>(initialStartup.error ?? null);

  const hasConfiguredHarness = Object.values(startup.authStatuses).some(Boolean);
  const handleHarnessConfigured = useCallback(async () => {
    try {
      const nextStartup = await initializeStartup();
      setStartup(nextStartup);
      setStartupError(nextStartup.error ?? null);
    } catch (error) {
      setStartupError(error instanceof Error ? error.message : 'Failed to initialize Copilot.');
    }
  }, []);

  const handleStartupChanged = useCallback((nextStartup: CopilotStartup) => {
    setStartup(nextStartup);
    setStartupError(nextStartup.error ?? null);
  }, []);

  if (width < MIN_WIDTH || height < minHeight) {
    return <ResizePage width={width} height={height} minWidth={MIN_WIDTH} minHeight={minHeight} />;
  }

  if (startupError) {
    return (
      <box width="100%" height="100%" alignItems="center" justifyContent="center">
        <text fg="#F87171">{startupError}</text>
      </box>
    );
  }

  if (hasConfiguredHarness && startup.runtime && startup.currentModel && startup.plutonSession) {
    return (
      <ChatPage
        startup={startup as CopilotReadyStartup}
        terminalWidth={width}
        onStartupChanged={handleStartupChanged}
      />
    );
  }

  return (
    <StartPage
      harnessList={SUPPORTED_HARNESSES}
      onHarnessConfigured={handleHarnessConfigured}
    />
  );
}
