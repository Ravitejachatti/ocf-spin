import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useI18n } from '../../i18n/I18nContext';
import { colors, radius, spacing } from '../../theme/tokens';
import { statusLabels } from './statusLabels';

export function StatusBadge({ status, tone }: { status: string; tone?: 'default' | 'danger' | 'warning' | 'info' }) {
  const { t } = useI18n();
  const label = statusLabels[status];
  const bg =
    tone === 'danger' || status === 'REJECTED' || status === 'CANCELLED' || status === 'PRIORITY'
      ? colors.dangerSoft
      : tone === 'warning' || status === 'PENDING_REVIEW' || status === 'CLAIMED' || status === 'WAITING_FARMER'
        ? colors.warningSoft
        : tone === 'info'
          ? colors.infoSoft
          : colors.primarySoft;
  const fg =
    tone === 'danger' || status === 'REJECTED' || status === 'CANCELLED' || status === 'PRIORITY'
      ? colors.danger
      : tone === 'warning' || status === 'PENDING_REVIEW' || status === 'CLAIMED' || status === 'WAITING_FARMER'
        ? colors.warning
        : tone === 'info'
          ? colors.info
          : colors.primaryDark;

  return (
    <Text style={[styles.badge, { backgroundColor: bg, color: fg }]}>
      {label ? t(label.en, label.te) : status}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    fontSize: 12,
    fontWeight: '600',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    overflow: 'hidden',
  },
});
