import { pathToFiletype } from '@opentui/core';
import { useRenderer } from '@opentui/react';
import { THEME, getSyntaxStyle } from '../../../../theme';
import type { PlutonCopilotToolExecution } from '../../../../adapters/copilot/types';
import { ToolBlock } from './ToolBlock';

function ScrollOutput({
  text,
  color,
  terminalWidth,
}: Readonly<{ text: string; color: string; terminalWidth: number }>) {
  const columns = Math.max(1, terminalWidth - 12);
  const rows = text
    .split('\n')
    .reduce(
      (sum, line) => sum + Math.max(1, Math.ceil(line.length / columns)),
      0,
    );

  return (
    <scrollbox
      width="100%"
      height={Math.min(rows, 8)}
      stickyScroll
      stickyStart="bottom"
    >
      <text fg={color}>{text}</text>
    </scrollbox>
  );
}

export function ToolExecution({
  execution,
  terminalWidth,
}: Readonly<{ execution: PlutonCopilotToolExecution; terminalWidth: number }>) {
  const renderer = useRenderer();

  const { name, status, arguments: args } = execution;
  const raw = (
    execution.error ||
    execution.output ||
    execution.progress ||
    ''
  ).replace(/\n+$/, '');
  const exitCode = raw.match(
    /<shellId: \S+ completed with exit code (\d+)>/,
  )?.[1];
  const output = raw.replace(/\n?<shellId: [^>]*>/, '');
  const failed =
    status === 'failed' || (exitCode !== undefined && exitCode !== '0');
  const color = failed ? THEME.colors.error : THEME.colors.mutedForeground;

  // Edits: show a colored diff
  const start = output.search(/^--- /m);
  if (name === 'apply_patch' && !failed && start >= 0) {
    const patch = output.slice(start).replace(/^copilot:.*\n/m, '') + '\n';
    const path = (patch.match(/^\+\+\+ b\/(.*)$/m)?.[1] ?? 'file').replace(
      `${process.cwd()}/`,
      '',
    );
    const added = patch.match(/^\+(?!\+\+ )/gm)?.length ?? 0;
    const removed = patch.match(/^-(?!-- )/gm)?.length ?? 0;

    return (
      <ToolBlock
        icon={name}
        title={path}
        meta={`+${added} -${removed}`}
        status={status}
        defaultOpen
      >
        <diff
          width="100%"
          diff={patch}
          view="unified"
          addedBg={THEME.colors.accent}
          removedBg={THEME.colors.error}
          showLineNumbers
          filetype={pathToFiletype(path)}
          syntaxStyle={getSyntaxStyle(renderer)}
        />
      </ToolBlock>
    );
  }

  const command = args?.command ?? args?.cmd ?? args?.script;
  if (typeof command === 'string') {
    const firstLine = command.trim().split('\n')[0] ?? '';
    const room = Math.max(10, terminalWidth - 24);
    const shortened = command.trim() !== firstLine || firstLine.length > room;
    const title = shortened ? `${firstLine.slice(0, room)} …` : firstLine;

    return (
      <ToolBlock
        icon="$"
        title={title}
        meta={exitCode === undefined ? undefined : `exit ${exitCode}`}
        status={status}
        failed={failed}
        defaultOpen={status === 'running'}
      >
        <box flexDirection="column" gap={1}>
          {shortened && (
            <text fg={THEME.colors.foreground}>{command.trim()}</text>
          )}
          {output && (
            <ScrollOutput text={output} color={color} terminalWidth={terminalWidth} />
          )}
        </box>
      </ToolBlock>
    );
  }

  // Everything else
  const target = args?.path ?? args?.pattern;
  const summary = typeof target === 'string' ? target : '';

  return (
    <ToolBlock
      icon="✱"
      title={`${name}  ${summary}`}
      meta={output.startsWith('No files matched') ? 'no matches' : undefined}
      status={status}
      failed={failed}
    >
      {output && (
        <ScrollOutput text={output} color={color} terminalWidth={terminalWidth} />
      )}
    </ToolBlock>
  );
}
