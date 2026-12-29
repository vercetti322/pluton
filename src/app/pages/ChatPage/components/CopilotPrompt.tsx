import type { TextareaRenderable, TextareaOptions } from '@opentui/core';
import { useRef } from 'react';
import { THEME } from '../../../../theme';

interface CopilotPromptProps {
  onSubmit: (value: string) => void;
}

const PROMPT_KEY_BINDINGS: TextareaOptions['keyBindings'] = [
  { name: 'return', action: 'submit' },
  { name: 'return', shift: true, action: 'newline' },
];

interface CopilotPromptProps {
  onSubmit: (value: string) => void;
  selectedModel: string;
  thinkingLevel?: string;
  fusionTier?: string;
  accountLogin?: string;
}

export function CopilotPrompt({
  onSubmit,
  selectedModel,
  thinkingLevel,
  fusionTier,
  accountLogin,
}: Readonly<CopilotPromptProps>) {
  const textareaRef = useRef<TextareaRenderable>(null);

  const handleSubmit = () => {
    const value = textareaRef.current?.plainText.trim();
    if (!value) return;

    onSubmit(value);
    textareaRef.current?.setText('');
  };

  return (
    <box
      width="100%"
      flexDirection="row"
      backgroundColor={THEME.colors.background}
      paddingX={1.5}
      paddingBottom={1}
    >
      <box
        flexGrow={1}
        flexDirection="column"
        backgroundColor={THEME.colors.surface}
        border={['left']}
        borderColor={THEME.colors.primary}
        borderStyle="heavy"
        paddingX={2}
        paddingY={1}
        gap={1}
      >
        <textarea
          ref={textareaRef}
          placeholder="Ask anything..."
          focused
          minHeight={1}
          keyBindings={PROMPT_KEY_BINDINGS}
          maxHeight={1}
          onSubmit={handleSubmit}
        />
        <box
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <text fg={THEME.colors.mutedForeground}>
            # Files · Directories · Attach image
          </text>
          <box flexDirection="row" alignItems="center" gap={1}>
            <box flexDirection="row" alignItems="center" gap={1}>
              {accountLogin && (
                <>
                  <text fg={THEME.colors.primary}>{accountLogin}</text>
                  <text fg={THEME.colors.mutedForeground}>·</text>
                </>
              )}

              <text fg={THEME.colors.foreground}>{selectedModel}</text>
              {thinkingLevel && (
                <>
                  <text fg={THEME.colors.mutedForeground}>·</text>
                  <text fg={THEME.colors.mutedForeground}>{thinkingLevel}</text>
                </>
              )}

              {selectedModel === 'fusion' && fusionTier && (
                <>
                  <text fg={THEME.colors.mutedForeground}>·</text>
                  <text fg={THEME.colors.mutedForeground}>{fusionTier}</text>
                </>
              )}
            </box>
          </box>
        </box>
      </box>
    </box>
  );
}
