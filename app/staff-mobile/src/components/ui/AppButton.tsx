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
  buttonColor,
  textColor,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  mode?: 'text' | 'outlined' | 'contained' | 'elevated' | 'contained-tonal';
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: object;
  buttonColor?: string;
  textColor?: string;
  accessibilityLabel?: string;
}) {
  return (
    <Button
      mode={mode}
      loading={loading}
      disabled={disabled}
      onPress={onPress}
      buttonColor={buttonColor}
      textColor={textColor}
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
