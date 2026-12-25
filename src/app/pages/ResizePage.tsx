import { THEME } from '../../ui/theme';

type ResizePageProps = {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
};

export function ResizePage({
  width,
  height,
  minWidth,
  minHeight,
}: Readonly<ResizePageProps>) {
  return (
    <box
      width="100%"
      height="100%"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      gap={1}
      backgroundColor={THEME.colors.background}
    >
      <text fg={THEME.colors.yellow}>Please resize your terminal</text>
      <text fg={THEME.colors.muted}>
        need {minWidth}×{minHeight}, now {width}×{height}
      </text>
    </box>
  );
}
