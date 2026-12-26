import type { PlutonProvider } from '../../../../sdk/auth/types';
import { THEME } from '../../../../theme';
import { useEffect, useRef } from 'react';
import type { ScrollBoxRenderable } from '@opentui/core';

function ProviderRow({
  name,
  selected,
}: Readonly<{ name: string; selected: boolean }>) {
  return (
    <box
      height={1}
      width="100%"
      paddingLeft={1}
      backgroundColor={
        selected
          ? THEME.colors.selectedBackground
          : THEME.colors.background
      }
    >
      <text fg={THEME.colors.foreground}>
        {selected ? <strong> {name}</strong> : ` ${name}`}
      </text>
    </box>
  );
}

type ProviderListProps = {
  providers: PlutonProvider[];
  selectedIndex: number;
};

export function ProviderList({
  providers,
  selectedIndex,
}: Readonly<ProviderListProps>) {
  const scrollRef = useRef<ScrollBoxRenderable>(null);

  useEffect(() => {
    scrollRef.current?.scrollChildIntoView(`provider-${selectedIndex}`);
  }, [selectedIndex, providers.length]);

  return (
    <scrollbox
      ref={scrollRef}
      width="100%"
      height={8}
      scrollY
      paddingLeft={2}
      verticalScrollbarOptions={{
        visible: false,
      }}
    >
      {providers.map((provider, index) => (
        <box key={provider.id} id={`provider-${index}`}>
          <ProviderRow
            name={provider.name}
            selected={index === selectedIndex}
          />
        </box>
      ))}
    </scrollbox>
  );
}
