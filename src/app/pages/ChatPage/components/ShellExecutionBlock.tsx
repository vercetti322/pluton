import { THEME } from '../../../../theme';
import type { PlutonCopilotToolExecution } from '../../../../adapters/copilot/types';

interface ShellExecutionBlockProps {
  execution: PlutonCopilotToolExecution;
}

function getCommand(execution: PlutonCopilotToolExecution): string {
  const args = execution.arguments;
  const command = args?.command ?? args?.cmd ?? args?.script;

  if (typeof command === 'string') return command;
  return command ? JSON.stringify(command) : 'bash';
}

export function ShellExecutionBlock({
  execution,
}: Readonly<ShellExecutionBlockProps>) {
  return (
    <box
      width="100%"
      paddingX={5}
      flexDirection="column"
      gap={1}
    >
      <box flexDirection="row" gap={1}>
        <text fg={THEME.colors.accent}>$</text>
        <text fg={THEME.colors.foreground}>{getCommand(execution)}</text>
        <text fg={THEME.colors.mutedForeground}>
          {execution.status === 'running'
            ? 'running'
            : execution.status === 'failed'
              ? 'failed'
              : 'completed'}
        </text>
      </box>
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
