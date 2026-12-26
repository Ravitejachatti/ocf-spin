import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { colors, spacing, typography } from '../../theme/tokens';

export function ScreenHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <>
      <Text variant="headlineMedium" style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.primary,
    fontSize: typography.headline,
    marginBottom: spacing.sm,
  },
  subtitle: {
    color: colors.muted,
    fontSize: typography.body,
    marginBottom: spacing.lg,
  },
});
