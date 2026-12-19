import { useKeyboard, useRenderer } from '@opentui/react';

/** Quits the app when ESC is pressed from the current screen */
export function useQuitOnEscape() {
  const renderer = useRenderer();
  useKeyboard((key) => {
    if (key.name === 'escape') renderer.destroy();
  });
}
