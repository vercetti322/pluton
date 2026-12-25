import { gradientAt } from '../utils';
import { PLUTON_GRADIENT_COLORS } from '../theme';

const LOGO = [
  '        ██           ██',
  '██████  ██   ██  ██  ██████  ██████  ██████',
  '██  ██  ██   ██  ██  ██      ██  ██  ██  ██',
  '██  ██  ██   ██  ██  ██  ██  ██  ██  ██  ██',
  '██████  ███  ██████  ██████  ██████  ██  ██',
  '██',
];

const WIDTH = Math.max(...LOGO.map((row) => row.length));

// Compute gradient colors once.
const COLORS = Array.from({ length: WIDTH }, (_, x) =>
  gradientAt(x, WIDTH, PLUTON_GRADIENT_COLORS),
);

// Precompute logo rows and their colors once.
const ROWS = LOGO.map((row) =>
  [...row.padEnd(WIDTH)].map((char, x) => ({
    char,
    color: COLORS[x]!,
  })),
);

export default function PlutonLogo() {
  return (
    <box flexDirection="column">
      {ROWS.map((cells, y) => (
        <text key={y}>
          {cells.map((cell, x) => (
            <span key={x} fg={cell.color}>
              {cell.char}
            </span>
          ))}
        </text>
      ))}
    </box>
  );
}
