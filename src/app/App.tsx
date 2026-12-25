import { useTerminalDimensions } from '@opentui/react';
import { ResizePage } from './pages/ResizePage';
import { StartPage } from './pages/StartPage';
import { getProviders } from '../sdk/auth/api';

const MIN_WIDTH = 60;
const WIDE_WIDTH = 95; // keep in sync with StartPage

export function App() {
  const { width, height } = useTerminalDimensions();
  const minHeight = width >= WIDE_WIDTH ? 27 : 33;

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

  return <StartPage providers={getProviders()} />;
}
