import { useState, type ReactNode } from 'react';
import { THEME } from '../../../../theme';
import type { PlutonCopilotToolExecution } from '../../../../adapters/copilot/types';

interface ToolBlockProps {
  icon: string;
  title: string;
  meta?: string;
  status: PlutonCopilotToolExecution['status'];
  failed?: boolean;
  defaultOpen?: boolean;
  children?: ReactNode;
}

export function ToolBlock({
  icon,
  title,
  meta,
  status,
  failed = false,
  defaultOpen = false,
  children,
}: Readonly<ToolBlockProps>) {
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const open = userChoice ?? (failed || defaultOpen);
  let label = meta;
  if (status === 'running') label = 'running';
  else if (failed) label = meta ?? 'failed';

  return (
    <box width="100%" paddingX={2}>
      <box width="100%" flexDirection="column" paddingX={3}>
        <box flexDirection="row" gap={1} onMouseUp={() => setUserChoice(!open)}>
          <text flexShrink={0} fg={THEME.colors.mutedForeground}>
            {open ? '▾' : '▸'}
          </text>
          <text flexShrink={0} fg={THEME.colors.accent}>
            {icon}
          </text>
          <text flexShrink={1} fg={THEME.colors.foreground}>
            {title}
          </text>
          {label && (
            <text
              flexShrink={0}
              fg={failed ? THEME.colors.error : THEME.colors.mutedForeground}
            >
              {label}
            </text>
          )}
        </box>
        {open && (
          <box
            paddingLeft={2}
            paddingY={1}
            flexDirection="column"
            border={['left']}
            borderColor={THEME.colors.mutedForeground}
          >
            {children}
          </box>
        )}
      </box>
    </box>
  );
}
