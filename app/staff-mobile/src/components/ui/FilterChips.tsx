import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';
import { colors, spacing } from '../../theme/tokens';

export interface FilterOption {
  value: string;
  label: string;
}

export function FilterChips({
  options,
  value,
  onChange,
}: {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.wrap}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Chip
            key={opt.value}
            selected={selected}
            onPress={() => onChange(opt.value)}
            style={[styles.chip, selected && styles.selectedChip]}
            textStyle={selected ? styles.selectedText : undefined}
          >
            {opt.label}
          </Chip>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md, flexGrow: 0 },
  row: { gap: spacing.xs },
  chip: { backgroundColor: colors.surfaceAlt },
  selectedChip: { backgroundColor: colors.primarySoft },
  selectedText: { color: colors.primaryDark, fontWeight: '700' },
});
