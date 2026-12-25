export function gradientAt(
  col: number,
  width: number,
  stops: string[],
): string {
  if (stops.length === 0) return '#ffffff';
  if (stops.length === 1 || width <= 1) return stops[0]!;

  const t =
    (Math.max(0, Math.min(col, width - 1)) / (width - 1)) * (stops.length - 1);

  const i = Math.min(Math.floor(t), stops.length - 2);
  const f = t - i;

  const rgb = (hex: string) =>
    [1, 3, 5].map((p) => Number.parseInt(hex.slice(p, p + 2), 16));

  const from = rgb(stops[i]!);
  const to = rgb(stops[i + 1]!);

  return (
    '#' +
    from
      .map((v, k) =>
        Math.round(v + (to[k]! - v) * f)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
