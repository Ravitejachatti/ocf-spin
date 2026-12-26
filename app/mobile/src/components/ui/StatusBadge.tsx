import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useI18n } from '../../i18n/I18nContext';
import { colors, radius, spacing } from '../../theme/tokens';
import { statusLabels } from './statusLabels';

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const label = statusLabels[status];
  return (
    <Text style={styles.badge}>
      {label ? t(label.en, label.te) : status}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    color: colors.primaryDark,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
