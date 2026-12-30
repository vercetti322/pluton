import { useRenderer } from '@opentui/react';
import { THEME, getSyntaxStyle } from '../../../../theme';

interface AssistantMessageProps {
  content: string;
  model?: string;
  streaming?: boolean;
  durationMs?: number;
}

function formatDuration(durationMs: number): string {
  const totalTenths = Math.max(0, Math.round(durationMs / 100));
  const hours = Math.floor(totalTenths / 36_000);
  const minutes = Math.floor((totalTenths % 36_000) / 600);
  const secondsTenths = totalTenths % 600;
  const seconds =
    hours === 0 && minutes === 0
      ? (secondsTenths / 10).toFixed(1)
      : secondsTenths % 10 === 0
        ? String(secondsTenths / 10)
        : (secondsTenths / 10).toFixed(1);

  return [
    hours && `${hours}hr`,
    minutes && `${minutes}m`,
    secondsTenths && `${seconds}s`,
  ].filter(Boolean).join(' ') || '0.0s';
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
              <text fg={THEME.colors.mutedForeground}>{formatDuration(durationMs)}</text>
            </>
          )}
        </box>
      )}
    </box>
  );
}
