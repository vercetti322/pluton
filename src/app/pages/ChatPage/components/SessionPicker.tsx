import { useEffect, useRef, useState } from 'react';
import { useKeyboard } from '@opentui/react';
import type { ScrollBoxRenderable } from '@opentui/core';
import type { PlutonSession } from '../../../../core/types';
import { THEME } from '../../../../theme';

interface SessionPickerProps {
  sessions: readonly PlutonSession[];
  activeSessionId: string;
  onSelect: (sessionId: string) => Promise<void>;
  onClose: () => void;
}

export function SessionPicker({
  sessions,
  activeSessionId,
  onSelect,
  onClose,
}: Readonly<SessionPickerProps>) {
  const sessionListRef = useRef<ScrollBoxRenderable>(null);
  const selectingRef = useRef(false);
  const [selectedIndex, setSelectedIndex] = useState(() => {
    const index = sessions.findIndex(
      (session) => session.id === activeSessionId,
    );
    return index < 0 ? 0 : index;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    sessionListRef.current?.scrollTo({ x: 0, y: selectedIndex });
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
        setSelectedIndex((index) =>
          Math.min(sessions.length - 1, index + 1),
        );
        break;
      case 'return': {
        const session = sessions[selectedIndex];
        if (!session || selectingRef.current) return;

        selectingRef.current = true;
        setError(null);
        void onSelect(session.id).catch((cause: unknown) => {
          setError(
            cause instanceof Error ? cause.message : 'Failed to open session.',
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
          width="90%"
          maxWidth={120}
          flexDirection="column"
          gap={1}
          padding={1}
          backgroundColor={THEME.colors.surface}
        >
          <text fg={THEME.colors.primary}>Switch Pluton session</text>
          {sessions.length > 0 ? (
            <scrollbox
              ref={sessionListRef}
              width="100%"
              height={Math.min(sessions.length, 12)}
              scrollY
              verticalScrollbarOptions={{ visible: false }}
            >
              <box width="100%" flexDirection="column">
                {sessions.map((session, index) => (
                  <box
                    key={session.id}
                    width="100%"
                    paddingX={1}
                    backgroundColor={
                      index === selectedIndex
                        ? THEME.colors.selectedBackground
                        : THEME.colors.surface
                    }
                  >
                    <box flexDirection="row" gap={1}>
                      <text fg={THEME.colors.foreground}>
                        {index === selectedIndex ? '› ' : '  '}
                        {session.title}
                      </text>
                      <text fg={THEME.colors.mutedForeground}>
                        ({session.id})
                      </text>
                    </box>
                  </box>
                ))}
              </box>
            </scrollbox>
          ) : (
            <text fg={THEME.colors.mutedForeground}>
              No GitHub Copilot Pluton sessions found.
            </text>
          )}
          {error && <text fg={THEME.colors.error}>{error}</text>}
          <text fg={THEME.colors.mutedForeground}>
            ↑↓ select · Enter open · Esc close
          </text>
        </box>
      </box>
    </>
  );
}
