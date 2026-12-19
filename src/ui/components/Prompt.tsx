import { useState } from 'react';
import { useTerminalDimensions } from '@opentui/react';

const PROMPT_WIDTH_PERCENT = 0.85; // 75% of the terminal width
const MIN_WIDTH = 40;
const MAX_WIDTH = 120;

// Input is 1 line + paddingTop 1 + paddingBottom 1 = 3 rows.
// If you change the padding or the input height, change this too.
const BAR_ROWS = 3;
const BAR_CHAR = '▌'; // left 1/4 block. Try '▏' (1/8, thinner) or '▌' (1/2, thicker)

const theme = {
  bar: '#FFFFFF',
  inputBg: '#1F1F1F',
  text: '#F2F2F2',
  placeholder: '#6B6B6B',
  muted: '#666666',
};

type Props = {
  placeholder?: string;
  onSubmit?: (value: string) => void;
};

export function Prompt({
  placeholder = 'Ask pluton anything...',
  onSubmit,
}: Readonly<Props>) {
  const [value, setValue] = useState('');
  const { width: termWidth } = useTerminalDimensions();

  const width = Math.max(
    MIN_WIDTH,
    Math.min(MAX_WIDTH, Math.floor(termWidth * PROMPT_WIDTH_PERCENT)),
  );

  const handleSubmit = (submitted: string) => {
    const text = submitted.trim();
    if (!text) return;
    onSubmit?.(text);
    setValue('');
  };

  return (
    <box flexDirection="column" width={width} flexShrink={0}>
      {/* gap={1} puts one empty column between the bar and the gray box */}
      <box flexDirection="row" width="100%">
        {/* Thin bar: partial-width block characters, one per row */}
        <box width={1} flexShrink={0} flexDirection="column">
          {Array.from({ length: BAR_ROWS }, (_, i) => (
            <text key={i} fg={theme.bar}>
              {BAR_CHAR}
            </text>
          ))}
        </box>

        <box
          flexGrow={1}
          flexBasis={0}
          minWidth={0}
          backgroundColor={theme.inputBg}
          paddingLeft={1}
          paddingRight={1}
          paddingTop={1}
          paddingBottom={1}
        >
          <input
            focused
            value={value}
            placeholder={placeholder}
            onInput={setValue}
            onSubmit={handleSubmit}
            textColor={theme.text}
            placeholderColor={theme.placeholder}
            backgroundColor={theme.inputBg}
            focusedBackgroundColor={theme.inputBg}
            cursorColor={theme.text}
            cursorStyle={{ style: 'block', blinking: true }}
          />
        </box>
      </box>
    </box>
  );
}
