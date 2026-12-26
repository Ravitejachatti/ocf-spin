import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip, Text } from 'react-native-paper';
import type { CaseCategoryItem } from '../../api/domain';
import { useI18n } from '../../i18n/I18nContext';
import { colors, spacing } from '../../theme/tokens';

export function CategoryPicker({
  categories,
  selectedId,
  disabled,
  onSelect,
}: {
  categories: CaseCategoryItem[];
  selectedId?: string | null;
  disabled?: boolean;
  onSelect: (categoryId: string) => void;
}) {
  const { t } = useI18n();
  if (categories.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{t('Category (tap to update)', 'వర్గం (మార్చడానికి నొక్కండి)')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {categories.map((cat) => {
          const selected = cat.id === selectedId;
          return (
            <Chip
              key={cat.id}
              selected={selected}
              disabled={disabled || selected}
              onPress={() => onSelect(cat.id)}
              style={[styles.chip, selected && styles.selectedChip]}
              textStyle={selected ? styles.selectedText : undefined}
            >
              {cat.name}
            </Chip>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.md },
  label: { color: colors.muted, fontSize: 12, marginBottom: spacing.xs },
  row: { gap: spacing.xs },
  chip: { backgroundColor: colors.surfaceAlt },
  selectedChip: { backgroundColor: colors.primarySoft },
  selectedText: { color: colors.primaryDark, fontWeight: '700' },
});
