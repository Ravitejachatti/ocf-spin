import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useI18n } from '../../i18n/I18nContext';
import { safeOpenUrl } from '../../utils/safeActions';
import { colors, radius, spacing } from '../../theme/tokens';

function isImageUrl(url: string): boolean {
  return /\.(jpg|jpeg|png|webp|gif|heic)(\?|$)/i.test(url) || !/\.(mp4|mov|webm|mp3|m4a|wav|ogg|pdf)(\?|$)/i.test(url);
}

export function EvidenceGallery({ urls, title }: { urls?: string[]; title?: string }) {
  const { t } = useI18n();
  if (!urls || urls.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{title ?? t('Evidence photos / media', 'సాక్ష్య ఫోటోలు / మీడియా')} ({urls.length})</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {urls.map((url, idx) => (
          <Pressable
            key={`${url}-${idx}`}
            onPress={() => {
              void safeOpenUrl(url);
            }}
            style={styles.thumbWrap}
            accessibilityRole="button"
            accessibilityLabel={t(`Open evidence ${idx + 1}`, `సాక్ష్యం ${idx + 1} తెరవండి`)}
          >
            {isImageUrl(url) ? (
              <Image source={{ uri: url }} style={styles.thumb} resizeMode="cover" />
            ) : (
              <View style={styles.fileTile}>
                <Text style={styles.fileText}>{t('Open file', 'ఫైల్ తెరవండి')} #{idx + 1}</Text>
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.md },
  label: { color: colors.muted, fontSize: 12, marginBottom: spacing.xs },
  row: { gap: spacing.sm },
  thumbWrap: { borderRadius: radius.control, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  thumb: { width: 112, height: 112, backgroundColor: colors.surfaceAlt },
  fileTile: {
    width: 112,
    height: 112,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  fileText: { color: colors.primaryDark, fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
