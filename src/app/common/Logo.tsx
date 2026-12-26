import {
  bg,
  StyledText,
  stringToStyledText,
  type TextChunk,
} from '@opentui/core';
import { THEME } from '../../theme';

const LOGO = [
  '        ██           ██',
  '██████  ██   ██  ██  ██████  ██████  ██████',
  '██  ██  ██   ██  ██  ██      ██  ██  ██  ██',
  '██  ██  ██   ██  ██  ██  ██  ██  ██  ██  ██',
  '██████  ███  ██████  ██████  ██████  ██  ██',
  '██',
];

/** Face color for each row of LOGO, light at the top. */
const GRADIENT = [
  '#BDD4FF',
  '#9DC0FF',
  '#7AA9FF',
  THEME.colors.primary,
  '#3A74E0',
  THEME.colors.selectedBackground,
];
const WIDTH = Math.max(...LOGO.map((row) => row.length));

export default function PlutonLogo() {
  return (
    <box flexDirection="column" flexShrink={0}>
      {Array.from({ length: LOGO.length }, (_, y) => (
        <text key={y} content={createStyledRow(y)} wrapMode="none" />
      ))}
    </box>
  );
}

function createStyledRow(y: number): StyledText {
  const chunks: TextChunk[] = [];
  for (let x = 0; x < WIDTH; x++) {
    const color = LOGO[y]?.[x] === '█' ? GRADIENT[y] : undefined;
    chunks.push(color ? bg(color)(' ') : stringToStyledText(' ').chunks[0]!);
  }
  return new StyledText(chunks);
}
