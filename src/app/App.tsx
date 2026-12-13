import {
  useKeyboard,
  useRenderer,
  useTerminalDimensions,
} from '@opentui/react';
import { theme } from '../ui/theme';
import { StartPage } from './screens/StartPage';

const MIN_WIDTH = 60;
const MIN_HEIGHT = 16;

export function App() {
  const renderer = useRenderer();
  const { width, height } = useTerminalDimensions();
  const tooSmall = width < MIN_WIDTH || height < MIN_HEIGHT;

  useKeyboard((key) => {
    if (key.name === 'escape') renderer.destroy();
  });

  return (
    <box
      width="100%"
      height="100%"
      flexDirection="column"
      backgroundColor={theme.background}
    >
      {tooSmall ? (
        <box flexGrow={1} justifyContent="center" alignItems="center">
          <text fg={theme.text}>
            Resize to at least {MIN_WIDTH}×{MIN_HEIGHT} (now {width}×{height})
          </text>
        </box>
      ) : (
        <StartPage />
      )}
    </box>
  );
}
