import { useRenderer } from '@opentui/react';
import { THEME, getSyntaxStyle } from '../../../../theme';

interface AssistantMessageProps {
  content: string;
  model?: string;
  streaming?: boolean;
  durationMs?: number;
}

export function AssistantMessage({
  content,
  model,
  durationMs,
  streaming = false,
}: Readonly<AssistantMessageProps>) {
  const renderer = useRenderer();

  return (
    <box width="100%" flexDirection="column" paddingX={5} gap={1}>
      <markdown
        width="100%"
        content={content}
        streaming={streaming}
        syntaxStyle={getSyntaxStyle(renderer)}
        fg={THEME.colors.foreground}
        conceal
      />

      {!streaming && model && (
        <box flexDirection="row" gap={2}>
          <text fg={THEME.colors.mutedForeground}>{model}</text>
          {durationMs !== undefined && (
            <>
              <text fg={THEME.colors.mutedForeground}>·</text>
              <text fg={THEME.colors.mutedForeground}>{durationMs}ms</text>
            </>
          )}
        </box>
      )}
    </box>
  );
}
