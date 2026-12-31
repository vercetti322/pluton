import type {
  KeyEvent,
  TextareaRenderable,
  TextareaOptions,
} from '@opentui/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { THEME } from '../../../../theme';
import { SlashCommandMenu, SLASH_COMMANDS } from './SlashCommandMenu';

interface CopilotPromptProps {
  onSubmit: (value: string) => void;
  onSlashMenuOpenChange: (open: boolean) => void;
}

const PROMPT_KEY_BINDINGS: TextareaOptions['keyBindings'] = [
  { name: 'return', action: 'submit' },
  { name: 'return', shift: true, action: 'newline' },
];

interface CopilotPromptProps {
  onSubmit: (value: string) => void;
  selectedModel: string;
  activeTurnModel?: string;
  thinkingLevel?: string;
  fusionTier?: string;
  accountLogin?: string;
}

export function CopilotPrompt({
  onSubmit,
  onSlashMenuOpenChange,
  selectedModel,
  activeTurnModel,
  thinkingLevel,
  fusionTier,
  accountLogin,
}: Readonly<CopilotPromptProps>) {
  const textareaRef = useRef<TextareaRenderable>(null);
  const [promptText, setPromptText] = useState('');
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  const [dismissedQuery, setDismissedQuery] = useState<string | null>(null);

  const slashQuery = promptText.match(/^\s*(\/\S*)$/)?.[1] ?? null;
  const filteredCommands = useMemo(
    () =>
      slashQuery
        ? SLASH_COMMANDS.filter(({ command }) =>
            command.startsWith(slashQuery.toLowerCase()),
          )
        : [],
    [slashQuery],
  );
  const isSlashMenuOpen =
    slashQuery !== null && dismissedQuery !== slashQuery;

  useEffect(() => {
    onSlashMenuOpenChange(isSlashMenuOpen);
  }, [isSlashMenuOpen, onSlashMenuOpenChange]);

  const handleSubmit = () => {
    const value = textareaRef.current?.plainText.trim();
    if (!value) return;

    onSubmit(value);
    textareaRef.current?.setText('');
    setPromptText('');
  };

  const handleContentChange = () => {
    const value = textareaRef.current?.plainText ?? '';
    setPromptText(value);
    setSelectedCommandIndex(0);
    if (value !== dismissedQuery) {
      setDismissedQuery(null);
    }
  };

  const handleKeyDown = (key: KeyEvent) => {
    if (!isSlashMenuOpen) return;

    if (key.name === 'up' || key.name === 'down') {
      key.preventDefault();
      key.stopPropagation();
      if (filteredCommands.length === 0) return;
      setSelectedCommandIndex((index) =>
        key.name === 'up'
          ? (index - 1 + filteredCommands.length) % filteredCommands.length
          : (index + 1) % filteredCommands.length,
      );
      return;
    }

    if (key.name === 'escape') {
      key.preventDefault();
      key.stopPropagation();
      setDismissedQuery(slashQuery);
      return;
    }

    if (key.name === 'return' && filteredCommands.length > 0) {
      key.preventDefault();
      key.stopPropagation();
      const selectedCommand = filteredCommands[selectedCommandIndex];
      if (!selectedCommand) return;

      onSubmit(selectedCommand.command);
      textareaRef.current?.setText('');
      setPromptText('');
      setDismissedQuery(null);
    }
  };

  return (
    <box
      width="100%"
      flexDirection="column"
      backgroundColor={THEME.colors.background}
      paddingX={1.5}
      paddingBottom={1}
    >
      {isSlashMenuOpen && (
        <SlashCommandMenu
          commands={filteredCommands}
          selectedIndex={selectedCommandIndex}
        />
      )}
      {!isSlashMenuOpen && (
        <box
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          paddingLeft={1}
          // paddingRight={1}
          marginBottom={1}
        >
          <text fg={THEME.colors.mutedForeground}>
            # Files · Directories · Attach image
          </text>
          <box flexDirection="row" alignItems="center" gap={1}>
            {accountLogin && (
              <>
                <text fg={THEME.colors.primary}>@{accountLogin}</text>
                <text fg={THEME.colors.mutedForeground}>·</text>
              </>
            )}

            <text fg={THEME.colors.foreground}>
              {selectedModel}
              {activeTurnModel &&
              (selectedModel === 'Copilot Fusion' || selectedModel === 'Auto')
                ? ` (${activeTurnModel})`
                : ''}
            </text>
            {thinkingLevel && (
              <>
                <text fg={THEME.colors.mutedForeground}>·</text>
                <text fg={THEME.colors.mutedForeground}>{thinkingLevel}</text>
              </>
            )}
            {fusionTier && (
              <>
                <text fg={THEME.colors.mutedForeground}>·</text>
                <text fg={THEME.colors.mutedForeground}>{fusionTier}</text>
              </>
            )}
          </box>
        </box>
      )}
      <box
        flexGrow={1}
        flexDirection="column"
        backgroundColor={THEME.colors.surface}
        border={['left']}
        borderColor={THEME.colors.primary}
        borderStyle="heavy"
        paddingX={1}
        paddingY={1}
      >
        <textarea
          ref={textareaRef}
          placeholder="Ask anything..."
          focused
          minHeight={1}
          keyBindings={PROMPT_KEY_BINDINGS}
          maxHeight={2}
          onSubmit={handleSubmit}
          onContentChange={handleContentChange}
          onKeyDown={handleKeyDown}
        />
      </box>
    </box>
  );
}
