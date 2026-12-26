import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControlProps, ScrollView, StyleSheet, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../../theme/tokens';

export function AppScreen({
  children,
  scroll = false,
  safeTop = false,
  safeBottom = false,
  contentStyle,
  refreshControl,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  safeTop?: boolean;
  safeBottom?: boolean;
  contentStyle?: ViewStyle;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}) {
  const insets = useSafeAreaInsets();
  const safeStyle: ViewStyle = {
    paddingTop: (safeTop ? insets.top : 0) + spacing.lg,
    paddingBottom: (safeBottom ? insets.bottom : 0) + spacing.xl,
  };

  if (scroll) {
    return (
      <ScrollView
        style={styles.scrollBg}
        contentContainerStyle={[styles.content, contentStyle, safeStyle]}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.flex, contentStyle, safeStyle]}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollBg: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
  content: { flexGrow: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
});
