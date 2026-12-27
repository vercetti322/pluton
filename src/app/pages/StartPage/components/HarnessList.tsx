import { THEME } from '../../../../theme';
import { useEffect, useRef } from 'react';
import type { ScrollBoxRenderable } from '@opentui/core';
import { PlutonHarness } from '../../../../core/types';

function HarnessRow({
  name,
  selected,
}: Readonly<{ name: string; selected: boolean }>) {
  return (
    <box
      height={1}
      width="100%"
      paddingLeft={1}
      backgroundColor={
        selected ? THEME.colors.selectedBackground : THEME.colors.background
      }
    >
      <text fg={THEME.colors.foreground}>
        {selected ? <strong> {name}</strong> : ` ${name}`}
      </text>
    </box>
  );
}

type HarnessListProps = {
  harnessList: readonly PlutonHarness[];
  selectedIndex: number;
};

export function HarnessList({
  harnessList,
  selectedIndex,
}: Readonly<HarnessListProps>) {
  const scrollRef = useRef<ScrollBoxRenderable>(null);

  useEffect(() => {
    scrollRef.current?.scrollChildIntoView(`provider-${selectedIndex}`);
  }, [selectedIndex, harnessList.length]);

  return (
    <scrollbox
      ref={scrollRef}
      width="100%"
      height={6}
      scrollY
      verticalScrollbarOptions={{
        visible: false,
      }}
    >
      {harnessList.map((harness, index) => (
        <box key={harness.id} id={`provider-${index}`}>
          <HarnessRow name={harness.name} selected={index === selectedIndex} />
        </box>
      ))}
    </scrollbox>
  );
}
