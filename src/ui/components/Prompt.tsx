import { useState } from 'react';
import { homedir } from 'node:os';
import { sep } from 'node:path';
import { useTerminalDimensions } from '@opentui/react';

const PROMPT_WIDTH_PERCENT = 0.85;
const MIN_WIDTH = 40;
const MAX_WIDTH = 120;

const BAR_ROWS = 3;
const BAR_CHAR = '▌';

const DEFAULT_STATUS = 'No provider connected'; // shown when nothing is configured

const theme = {
  bar: '#FFFFFF',
  inputBg: '#1F1F1F',
  text: '#F2F2F2',
  status: '#FFFFFF',
  placeholder: '#6B6B6B',
};

type Props = {
  placeholder?: string;
  cwd?: string;
  provider?: string;
  model?: string;
  variant?: string;
};

function shortenHome(path: string): string {
  const home = homedir();
  if (path === home) return '~';
  if (path.startsWith(home + sep)) return '~' + path.slice(home.length);
  return path;
}

// Keeps the end of the path, since that's the useful part
function truncateStart(text: string, max: number): string {
  if (max <= 1) return '';
  if (text.length <= max) return text;
  return '…' + text.slice(text.length - (max - 1));
}

export function Prompt({
  placeholder = 'Ask pluton anything...',
  cwd = process.cwd(),
  provider,
  model,
  variant,
}: Readonly<Props>) {
  const [value, setValue] = useState('');
  const { width: termWidth } = useTerminalDimensions();

  const width = Math.max(
    MIN_WIDTH,
    Math.min(MAX_WIDTH, Math.floor(termWidth * PROMPT_WIDTH_PERCENT)),
  );

  // Right side of the status row
  const configured = Boolean(model || provider);
  const rightText = configured
    ? [model, variant, provider].filter(Boolean).join(' · ')
    : DEFAULT_STATUS;

  // Left side: shrink the path so it never collides with the right side
  // (keeps a 2-column minimum gap)
  const cwdText = truncateStart(
    shortenHome(cwd),
    Math.max(8, width - rightText.length - 2),
  );

  return (
    <box flexDirection="column" width={width} flexShrink={0}>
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
            textColor={theme.text}
            placeholderColor={theme.placeholder}
            backgroundColor={theme.inputBg}
            focusedBackgroundColor={theme.inputBg}
            cursorColor={theme.text}
          />
        </box>
      </box>

      {/* Status row: same width as the prompt, edges line up with it */}
      <box
        flexDirection="row"
        marginTop={1}
        justifyContent="space-between"
        width="100%"
      >
        <text fg={theme.status}>{cwdText}</text>
        <text fg={theme.status}>{rightText}</text>
      </box>
    </box>
  );
}
