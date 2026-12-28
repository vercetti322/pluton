import { useState } from 'react';
import { THEME } from '../../../../theme';

interface ThinkingBlockProps {
  content: string;
}

export function ThinkingBlock({ content }: Readonly<ThinkingBlockProps>) {
  const [expanded, setExpanded] = useState(false);

  return (
    <box
      width="100%"
      paddingX={5}
      flexDirection="column"
      gap={1}
    >
      <box
        flexDirection="row"
        onMouseDown={() => setExpanded((value) => !value)}
      >
        <text fg={THEME.colors.mutedForeground}>
          {expanded ? '▾' : '▸'} Thinking...
        </text>
      </box>
      {expanded && (
        <box
          paddingLeft={2}
          border={['left']}
          borderColor={THEME.colors.mutedForeground}
        >
          <text fg={THEME.colors.mutedForeground}>{content}</text>
        </box>
      )}
    </box>
  );
}
