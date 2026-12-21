// Rounds the top of the chart up so the grid lines are clean numbers
export function niceScale(max: number) {
  const step = max <= 8 ? Math.max(1, Math.ceil(max / 4)) : Math.ceil(max / 4 / 5) * 5;
  return { step, max: step * 4 };
}