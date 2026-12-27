import { useState } from 'react';
import { useKeyboard, useRenderer } from '@opentui/react';
import { PlutonHarness } from '../../core/types';

export function useHarnessPicker(
  harnessList: readonly PlutonHarness[],
  onHarnessSelected: (provider: PlutonHarness) => void,
  onHarnessDeselected: () => void,
  selectedHarness: PlutonHarness | undefined,
) {
  const renderer = useRenderer();
  const [filter, setFilter] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filteredHarnessList = harnessList.filter((harness) =>
    harness.name.toLowerCase().includes(filter.toLowerCase()),
  );

  const handleEnter = () => {
    const provider = filteredHarnessList[selectedIndex];
    if (!provider) return;
    onHarnessSelected(provider);
  };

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
          filteredHarnessList.length > 0
            ? (index + 1) % filteredHarnessList.length
            : 0,
        );
        break;

      case 'backspace':
        setFilter((value) => value.slice(0, -1));
        setSelectedIndex(0);
        break;

      case 'left':
        if (selectedHarness) {
          onHarnessDeselected();
        }
        break;

      case 'return':
        handleEnter();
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

  return { filter, filteredHarnessList, selectedIndex };
}
