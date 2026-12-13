import { Logo } from '../ui/components/Logo';
import { theme } from '../ui/theme';

export function App() {
  return (
    <box
      width="100%"
      height="100%"
      justifyContent="center"
      alignItems="center"
      backgroundColor={theme.background}
    >
      <Logo />
    </box>
  );
}
