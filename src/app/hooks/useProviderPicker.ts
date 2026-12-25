import { useState } from 'react';
import { useKeyboard, useRenderer } from '@opentui/react';
import { PlutonProvider } from '../../sdk/auth/types';

export function useProviderPicker(providers: PlutonProvider[]) {
  const renderer = useRenderer();
  const [filter, setFilter] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filteredProviders = providers.filter((provider) =>
    provider.name.toLowerCase().includes(filter.toLowerCase()),
  );

  useKeyboard((key) => {
    if (key.ctrl && key.name === 'c') {
      renderer.destroy();
      return;
    }

    switch (key.name) {
      case 'up':
        setSelectedIndex((index) => Math.max(0, index - 1));
        break;

      case 'down':
        setSelectedIndex((index) =>
          filteredProviders.length > 0
            ? (index + 1) % filteredProviders.length
            : 0,
        );
        break;

      case 'backspace':
        setFilter((value) => value.slice(0, -1));
        setSelectedIndex(0);
        break;

      default: {
        const isPrintable =
          !key.ctrl &&
          !key.meta &&
          key.sequence.length === 1 &&
          key.sequence >= ' ';

        if (isPrintable) {
          setFilter((value) => value + key.sequence);
          setSelectedIndex(0);
        }
      }
    }
  });

  return { filter, filteredProviders, selectedIndex };
}
