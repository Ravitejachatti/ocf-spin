import React from 'react';
import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import { radius, spacing, touchTarget } from '../../theme/tokens';

export function AppButton({
  children,
  mode = 'contained',
  loading,
  disabled,
  onPress,
  style,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  mode?: 'text' | 'outlined' | 'contained' | 'elevated' | 'contained-tonal';
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: object;
  accessibilityLabel?: string;
}) {
  return (
    <Button
      mode={mode}
      loading={loading}
      disabled={disabled}
      onPress={onPress}
      contentStyle={styles.content}
      style={[styles.button, style]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
    >
      {children}
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.control,
    marginTop: spacing.sm,
  },
  content: {
    minHeight: touchTarget,
  },
});
