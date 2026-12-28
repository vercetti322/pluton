import { useState } from 'react';
import { useRenderer } from '@opentui/react';
import { THEME, getSyntaxStyle } from '../../../../theme';

interface ThinkingBlockProps {
  content: string;
  streaming?: boolean;
}

export function ThinkingBlock({
  content,
  streaming = false,
}: Readonly<ThinkingBlockProps>) {
  const renderer = useRenderer();
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const expanded = userChoice; // open while thinking

  return (
    <box width="100%" paddingX={5} flexDirection="column" gap={1}>
      <box flexDirection="row" onMouseUp={() => setUserChoice(!expanded)}>
        <text fg={THEME.colors.mutedForeground}>
          {expanded ? '▾' : '▸'} {streaming ? 'Thinking...' : 'Thought'}
        </text>
      </box>
      {expanded && (
        <box
          paddingLeft={2}
          border={['left']}
          borderColor={THEME.colors.mutedForeground}
        >
          <markdown
            width="100%"
            content={content}
            streaming={streaming}
            syntaxStyle={getSyntaxStyle(renderer)}
            fg={THEME.colors.mutedForeground}
            conceal
          />
        </box>
      )}
    </box>
  );
}
