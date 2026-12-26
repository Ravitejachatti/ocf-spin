import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { colors, radius, spacing } from '../../theme/tokens';

export function KpiTile({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <View style={[styles.tile, highlight && styles.highlight]}>
      <Text style={[styles.value, highlight && styles.highlightText]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  highlight: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  highlightText: {
    color: colors.warning,
  },
  label: {
    fontSize: 12,
    color: colors.muted,
    marginTop: spacing.xs,
  },
});
