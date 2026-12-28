import { THEME } from '../../../../theme';
import type { PlutonCopilotToolExecution } from '../../../../adapters/copilot/types';

interface ToolBlockProps {
  execution: PlutonCopilotToolExecution;
}

function formatArguments(args?: Record<string, unknown>): string {
  if (!args || Object.keys(args).length === 0) return '';
  return Object.entries(args)
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' · ');
}

export function ToolBlock({ execution }: Readonly<ToolBlockProps>) {
  return (
    <box
      width="100%"
      paddingX={5}
      flexDirection="column"
      gap={1}
    >
      <box flexDirection="row" gap={1}>
        <text fg={THEME.colors.primary}>Tool</text>
        <text fg={THEME.colors.foreground}>{execution.name}</text>
        <text fg={THEME.colors.mutedForeground}>
          {execution.status === 'running'
            ? 'running'
            : execution.status === 'failed'
              ? 'failed'
              : 'completed'}
        </text>
      </box>
      {formatArguments(execution.arguments) && (
        <text fg={THEME.colors.mutedForeground}>
          {formatArguments(execution.arguments)}
        </text>
      )}
      {execution.progress && (
        <text fg={THEME.colors.mutedForeground}>{execution.progress}</text>
      )}
      {(execution.output || execution.error) && (
        <box
          paddingLeft={2}
          border={['left']}
          borderColor={THEME.colors.mutedForeground}
        >
          <text fg={execution.error ? THEME.colors.error : THEME.colors.mutedForeground}>
            {execution.error ?? execution.output}
          </text>
        </box>
      )}
    </box>
  );
}
