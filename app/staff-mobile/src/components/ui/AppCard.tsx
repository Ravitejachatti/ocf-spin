import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from 'react-native-paper';
import { colors, radius, spacing } from '../../theme/tokens';

export function AppCard({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  style?: object;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Card
      mode="elevated"
      style={[styles.card, style]}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <View style={styles.inner}>{children}</View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    marginBottom: spacing.md,
  },
  inner: {
    padding: spacing.lg,
  },
});
