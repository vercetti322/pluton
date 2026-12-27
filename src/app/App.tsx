import { useTerminalDimensions } from '@opentui/react';
import { ChatPage } from './pages/ChatPage';
import { ResizePage } from './pages/ResizePage';
import { PlutonHarnessId } from '../core/types';
import { StartPage } from './pages/StartPage';
import { useCallback, useState, useEffect } from 'react';
import { getAllAuthStatuses } from '../core/api';
import { SUPPORTED_HARNESSES } from '../core/constants';

const MIN_WIDTH = 60;
const WIDE_WIDTH = 95; // keep in sync with StartPage

export function App() {
  const { width, height } = useTerminalDimensions();
  const minHeight = width >= WIDE_WIDTH ? 27 : 33;

  const [authStatuses, setAuthStatuses] = useState<
    Partial<Record<PlutonHarnessId, boolean>>
  >({});

  useEffect(() => {
    void getAllAuthStatuses().then(setAuthStatuses);
  }, []);

  const hasConfiguredHarness = Object.values(authStatuses).some(Boolean);
  const handleHarnessConfigured = useCallback(
    () =>
      setAuthStatuses((prev) => ({
        ...prev,
        // Update the configured harness here if its ID is available.
      })),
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

  if (hasConfiguredHarness) {
    return <ChatPage />;
  }

  return (
    <StartPage
      harnessList={SUPPORTED_HARNESSES}
      onHarnessConfigured={handleHarnessConfigured}
    />
  );
}
