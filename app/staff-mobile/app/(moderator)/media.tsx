import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { mediaApi } from '../../src/api/staff';
import { safeOpenUrl } from '../../src/utils/safeActions';
import type { MediaLibraryItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, radius, spacing } from '../../src/theme/tokens';

const SOURCE_LABELS: Record<MediaLibraryItem['source'], { en: string; te: string }> = {
  CASE_EVIDENCE: { en: 'Case', te: 'కేసు' },
  ARTICLE_EVIDENCE: { en: 'Article', te: 'వ్యాసం' },
  LESSON: { en: 'Lesson', te: 'పాఠం' },
  SOIL_REPORT: { en: 'Soil report', te: 'మట్టి రిపోర్ట్' },
  PRODUCT_IMAGE: { en: 'Product', te: 'ఉత్పత్తి' },
};

export default function MediaLibraryScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<MediaLibraryItem[]>([]);
  const [kindFilter, setKindFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await mediaApi.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load media library.', 'మీడియా లైబ్రరీ లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const visible = useMemo(() => {
    let rows = items;
    if (kindFilter) rows = rows.filter((i) => i.kind === kindFilter);
    if (sourceFilter) rows = rows.filter((i) => i.source === sourceFilter);
    const sorted = [...rows];
    sorted.sort((a, b) => (sortDesc ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)));
    return sorted;
  }, [items, kindFilter, sortDesc, sourceFilter]);

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Media library', 'మీడియా లైబ్రరీ')}
        subtitle={t('All uploaded files across the platform.', 'ప్లాట్‌ఫారమ్‌లో అప్‌లోడ్ చేసిన అన్ని ఫైళ్లు.')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}

      {items.length > 0 ? (
        <>
          <FilterChips
            value={kindFilter}
            onChange={setKindFilter}
            options={[
              { value: '', label: t('All types', 'అన్నీ') },
              { value: 'IMAGE', label: 'Image' },
              { value: 'VIDEO', label: 'Video' },
              { value: 'AUDIO', label: 'Audio' },
              { value: 'PDF', label: 'PDF' },
              { value: 'OTHER', label: 'Other' },
            ]}
          />
          <FilterChips
            value={sourceFilter}
            onChange={setSourceFilter}
            options={[
              { value: '', label: t('All sources', 'అన్నీ') },
              { value: 'CASE_EVIDENCE', label: t('Case', 'కేసు') },
              { value: 'ARTICLE_EVIDENCE', label: t('Article', 'వ్యాసం') },
              { value: 'LESSON', label: t('Lesson', 'పాఠం') },
              { value: 'SOIL_REPORT', label: t('Soil report', 'మట్టి రిపోర్ట్') },
              { value: 'PRODUCT_IMAGE', label: t('Product', 'ఉత్పత్తి') },
            ]}
          />
          <FilterChips
            value={sortDesc ? 'newest' : 'oldest'}
            onChange={(v) => setSortDesc(v === 'newest')}
            options={[
              { value: 'newest', label: t('Newest first', 'కొత్తవి ముందు') },
              { value: 'oldest', label: t('Oldest first', 'పాతవి ముందు') },
            ]}
          />
        </>
      ) : null}

      {loading ? <LoadingState label={t('Loading media...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && items.length === 0 ? <EmptyState label={t('No media uploaded yet.', 'ఇంకా మీడియా అప్‌లోడ్ చేయలేదు.')} /> : null}
      {!loading && items.length > 0 && visible.length === 0 ? (
        <EmptyState label={t('No files match your filters.', 'సరిపోయే ఫైళ్లు లేవు.')} />
      ) : null}

      {visible.map((item, idx) => {
        const srcLabel = SOURCE_LABELS[item.source];
        return (
          <AppCard
            key={`${item.url}-${idx}`}
            onPress={() => {
              void safeOpenUrl(item.url, setError);
            }}
          >
            <View style={styles.row}>
              {item.kind === 'IMAGE' ? (
                <Image source={{ uri: item.url }} style={styles.thumb} resizeMode="cover" />
              ) : (
                <View style={styles.fileBadge}>
                  <Text style={styles.fileKind}>{item.kind}</Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.owner} numberOfLines={2}>{item.ownerLabel}</Text>
                <Text style={styles.meta}>
                  {t(srcLabel.en, srcLabel.te)} · {item.kind}
                </Text>
                <Text style={styles.meta}>
                  {new Date(item.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </Text>
              </View>
            </View>
          </AppCard>
        );
      })}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: 64, height: 64, borderRadius: radius.control, backgroundColor: colors.surfaceAlt },
  fileBadge: {
    width: 64,
    height: 64,
    borderRadius: radius.control,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileKind: { color: colors.primaryDark, fontWeight: '700', fontSize: 12 },
  owner: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
