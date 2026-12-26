import { MD3LightTheme } from 'react-native-paper';
import { colors, radius } from './tokens';

export const paperTheme = {
  ...MD3LightTheme,
  roundness: radius.control,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: colors.primarySoft,
    onPrimaryContainer: colors.primaryDark,
    background: colors.background,
    onBackground: colors.ink,
    surface: colors.surface,
    onSurface: colors.ink,
    surfaceVariant: colors.surfaceAlt,
    outline: colors.border,
    error: colors.danger,
  },
};
