import { THEME } from '../../ui/theme';

const LOGO = [
  '        ██           ██',
  '██████  ██   ██  ██  ██████  ██████  ██████',
  '██  ██  ██   ██  ██  ██      ██  ██  ██  ██',
  '██  ██  ██   ██  ██  ██  ██  ██  ██  ██  ██',
  '██████  ███  ██████  ██████  ██████  ██  ██',
  '██',
];

export default function PlutonLogo() {
  return (
    <box flexDirection="column">
      {LOGO.map((row, y) => (
        <text key={y} fg={THEME.colors.primary}>
          {row}
        </text>
      ))}
    </box>
  );
}
