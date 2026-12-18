import { processColor } from 'react-native';
export function fadeColorAtAlpha(color: string, alpha: number): string {
  const value = processColor(color);
  if (typeof value !== 'number') return 'transparent';
  const rgb = value >>> 0;
  return `rgba(${(rgb >>> 16) & 255},${(rgb >>> 8) & 255},${rgb & 255},${alpha})`;
}
export const transparentColor = (color: string) => fadeColorAtAlpha(color, 0);
// Sample a smoothstep curve: zero slope at both ends avoids visible seams.
export const FADE_STOPS = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1] as const;
const STOPS = FADE_STOPS;
const ALPHAS = [1, 0.93925, 0.784, 0.5, 0.216, 0.06075, 0] as const;
export function horizontalFadeColors(color: string, reverse = false): [string, string, ...string[]] {
  const values = ALPHAS.map((alpha) => fadeColorAtAlpha(color, alpha));
  return (reverse ? values.reverse() : values) as [string, string, ...string[]];
}
