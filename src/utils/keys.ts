import { useKeyboard, useRenderer } from '@opentui/react';
import { PlutonScreen, PlutonScreens } from './types';

/** Quits the app when ESC is pressed from the current screen */
export function useQuitOnEscape() {
  const renderer = useRenderer();
  useKeyboard((key) => {
    if (key.name === 'escape') renderer.destroy();
  });
}

/** Switches to the 'Choose AI Provider' screen from initial page */
export function useChooseProviderOnEnter(
  navigate: (screen: PlutonScreen) => void,
) {
  useKeyboard((key) => {
    if (key.name === 'return' || key.name === 'enter')
      navigate(PlutonScreens.chooseProvider);
  });
}
