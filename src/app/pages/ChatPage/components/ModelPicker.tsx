import { useEffect, useRef, useState } from 'react';
import { useKeyboard } from '@opentui/react';
import type { ScrollBoxRenderable } from '@opentui/core';
import type { PlutonCopilotModel } from '../../../../adapters/copilot/types';
import { THEME } from '../../../../theme';

interface ModelPickerProps {
  models: readonly PlutonCopilotModel[];
  selectedModelId?: string;
  onSelect: (modelId: string) => Promise<void>;
  onClose: () => void;
}

export function ModelPicker({
  models,
  selectedModelId,
  onSelect,
  onClose,
}: Readonly<ModelPickerProps>) {
  const modelListRef = useRef<ScrollBoxRenderable>(null);
  const selectingRef = useRef(false);
  const [selectedIndex, setSelectedIndex] = useState(() => {
    const index = models.findIndex((model) => model.id === selectedModelId);
    return index < 0 ? 0 : index;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    modelListRef.current?.scrollTo({ x: 0, y: selectedIndex });
  }, [selectedIndex]);

  useKeyboard((key) => {
    key.preventDefault();
    key.stopPropagation();

    switch (key.name) {
      case 'escape':
        onClose();
        break;
      case 'up':
        setSelectedIndex((index) => Math.max(0, index - 1));
        break;
      case 'down':
        setSelectedIndex((index) => Math.min(models.length - 1, index + 1));
        break;
      case 'return': {
        const model = models[selectedIndex];
        if (!model || selectingRef.current) return;

        selectingRef.current = true;
        setError(null);
        void onSelect(model.id).catch((cause: unknown) => {
          setError(
            cause instanceof Error ? cause.message : 'Failed to select model.',
          );
          selectingRef.current = false;
        });
        break;
      }
    }
  });

  return (
    <>
      <box
        position="absolute"
        top={0}
        right={0}
        bottom={0}
        left={0}
        zIndex={100}
        backgroundColor="#000000"
        opacity={0.65}
      />
      <box
        position="absolute"
        top={0}
        right={0}
        bottom={0}
        left={0}
        zIndex={101}
        alignItems="center"
        justifyContent="center"
      >
        <box
          width="75%"
          maxWidth={80}
          flexDirection="column"
          gap={1}
          padding={1}
          border
          borderStyle="heavy"
          borderColor={THEME.colors.primary}
          backgroundColor={THEME.colors.surface}
        >
          <text fg={THEME.colors.primary}>Select a model</text>
          {models.length > 0 ? (
            <scrollbox
              ref={modelListRef}
              width="100%"
              height={Math.min(models.length, 12)}
              scrollY
              verticalScrollbarOptions={{ visible: false }}
            >
              <box width="100%" flexDirection="column">
                {models.map((model, index) => (
                  <box
                    key={model.id}
                    width="100%"
                    paddingX={1}
                    backgroundColor={
                      index === selectedIndex
                        ? THEME.colors.selectedBackground
                        : THEME.colors.surface
                    }
                  >
                    <text fg={THEME.colors.foreground}>
                      {index === selectedIndex ? '› ' : '  '}
                      {model.name} ({model.id})
                    </text>
                  </box>
                ))}
              </box>
            </scrollbox>
          ) : (
            <text fg={THEME.colors.mutedForeground}>
              No Copilot models are available.
            </text>
          )}
          {error && <text fg={THEME.colors.error}>{error}</text>}
          <text fg={THEME.colors.mutedForeground}>
            ↑↓ select · Enter confirm · Esc close
          </text>
        </box>
      </box>
    </>
  );
}
