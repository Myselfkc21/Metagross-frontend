import { useTheme } from '@/lib/theme';

/**
 * Chart colours by role, with dark-mode steps chosen for the dark surface
 * rather than flipped. Status colours are reserved for run outcomes and are
 * always paired with a text label.
 */
const PALETTE = {
  light: {
    surface: '#ffffff',
    grid: '#e7e7e7',
    axis: '#666666',
    series: '#257de0',
    good: '#0aac23',
    critical: '#dc3c3d',
    other: '#a1a1aa',
  },
  dark: {
    surface: '#18181b',
    grid: '#303030',
    axis: '#9c9c9c',
    series: '#338ced',
    good: '#0aac23',
    critical: '#dc3c3d',
    other: '#52525b',
  },
};

export function useChartPalette() {
  return PALETTE[useTheme().resolved];
}
