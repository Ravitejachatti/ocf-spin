import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Switch, Text, TextInput } from 'react-native-paper';
import { configApi, seasonalApi } from '../../src/api/staff';
import { confirmAction } from '../../src/utils/safeActions';
import type { CropItem, SeasonalTipItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function SeasonalTipsScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [tips, setTips] = useState<SeasonalTipItem[]>([]);
  const [crops, setCrops] = useState<CropItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleEn, setTitleEn] = useState('');
  const [titleTe, setTitleTe] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyTe, setBodyTe] = useState('');
  const [startMonth, setStartMonth] = useState('1');
  const [endMonth, setEndMonth] = useState('12');
  const [cropId, setCropId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [list, cropList] = await Promise.all([
        seasonalApi.list(),
        configApi.listCrops().catch(() => []),
      ]);
      setTips(list);
      setCrops(cropList.filter((c) => c.isActive));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load seasonal tips.', 'సీజనల్ చిట్కాలు లోడ్ కాలేదు.'));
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

  const clearForm = () => {
    setEditingId(null);
    setTitleEn('');
    setTitleTe('');
    setBodyEn('');
    setBodyTe('');
    setStartMonth('1');
    setEndMonth('12');
    setCropId('');
  };

  const onSave = async () => {
    const s = Number(startMonth);
    const e = Number(endMonth);
    if (
      titleEn.trim().length < 3 ||
      titleTe.trim().length < 3 ||
      bodyEn.trim().length < 10 ||
      bodyTe.trim().length < 10 ||
      !Number.isInteger(s) || s < 1 || s > 12 ||
      !Number.isInteger(e) || e < 1 || e > 12
    ) {
      setError(t('Fill English & Telugu titles (3+ chars), bodies (10+ chars), and months (1–12).', 'అన్ని వివరాలు సరిగా నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const payload = {
        titleEn: titleEn.trim(),
        titleTe: titleTe.trim(),
        bodyEn: bodyEn.trim(),
        bodyTe: bodyTe.trim(),
        startMonth: s,
        endMonth: e,
        cropId: cropId || (editingId ? null : undefined),
      };
      if (editingId) {
        await seasonalApi.update(editingId, payload);
        setInfo(t('Seasonal tip updated.', 'అప్‌డేట్ అయింది.'));
      } else {
        await seasonalApi.create({ ...payload, cropId: cropId || undefined });
        setInfo(t('Seasonal tip created.', 'సృష్టించబడింది.'));
      }
      clearForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Save failed.', 'సేవ్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Seasonal tips', 'సీజనల్ చిట్కాలు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}

      <AppCard>
        <Text style={styles.section}>{editingId ? t('Edit tip', 'చిట్కా సవరణ') : t('Create seasonal tip', 'కొత్త సీజనల్ చిట్కా')}</Text>
        <TextInput label={t('Title (English)', 'శీర్షిక (ఇంగ్లీష్)')} value={titleEn} onChangeText={setTitleEn} mode="outlined" style={styles.input} />
        <TextInput label={t('Title (Telugu)', 'శీర్షిక (తెలుగు)')} value={titleTe} onChangeText={setTitleTe} mode="outlined" style={styles.input} />
        <TextInput label={t('Body (English)', 'వివరణ (ఇంగ్లీష్)')} value={bodyEn} onChangeText={setBodyEn} multiline mode="outlined" style={styles.input} />
        <TextInput label={t('Body (Telugu)', 'వివరణ (తెలుగు)')} value={bodyTe} onChangeText={setBodyTe} multiline mode="outlined" style={styles.input} />
        <View style={styles.row}>
          <TextInput label={t('Start month (1-12)', 'ప్రారంభ నెల')} value={startMonth} onChangeText={setStartMonth} keyboardType="number-pad" mode="outlined" style={[styles.input, styles.flex]} />
          <TextInput label={t('End month (1-12)', 'ముగింపు నెల')} value={endMonth} onChangeText={setEndMonth} keyboardType="number-pad" mode="outlined" style={[styles.input, styles.flex]} />
        </View>
        {crops.length > 0 ? (
          <FilterChips
            value={cropId}
            onChange={setCropId}
            options={[{ value: '', label: t('All crops', 'అన్ని పంటలు') }, ...crops.map((c) => ({ value: c.id, label: c.name }))]}
          />
        ) : null}
        <View style={styles.row}>
          <AppButton style={styles.flex} onPress={() => { void onSave(); }} loading={busy} disabled={busy}>
            {editingId ? t('Save changes', 'సేవ్ చేయి') : t('Create tip', 'సృష్టించు')}
          </AppButton>
          {editingId ? <AppButton mode="text" onPress={clearForm}>{t('Cancel', 'రద్దు')}</AppButton> : null}
        </View>
      </AppCard>

      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && tips.length === 0 ? <EmptyState label={t('No seasonal tips yet.', 'చిట్కాలు లేవు.')} /> : null}
      {tips.map((tip) => (
        <AppCard key={tip.id}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{tip.titleEn} / {tip.titleTe}</Text>
              <Text style={styles.meta}>Months {tip.startMonth}–{tip.endMonth}{tip.crop?.name ? ` · ${tip.crop.name}` : ' · All crops'}</Text>
            </View>
            <Switch value={tip.isActive} disabled={busy} onValueChange={(next) => { void run(() => seasonalApi.update(tip.id, { isActive: next })); }} />
          </View>
          <Text style={styles.body}>{tip.bodyEn}</Text>
          <View style={styles.row}>
            <AppButton
              style={styles.flex}
              mode="outlined"
              onPress={() => {
                setEditingId(tip.id);
                setTitleEn(tip.titleEn);
                setTitleTe(tip.titleTe);
                setBodyEn(tip.bodyEn);
                setBodyTe(tip.bodyTe);
                setStartMonth(String(tip.startMonth));
                setEndMonth(String(tip.endMonth));
                setCropId(tip.cropId ?? '');
              }}
            >
              {t('Edit', 'సవరించు')}
            </AppButton>
            <AppButton
              style={styles.flex}
              mode="text"
              textColor={colors.danger}
              disabled={busy}
              onPress={() => {
                confirmAction(
                  t('Delete seasonal tip?', 'చిట్కా తొలగించాలా?'),
                  t(`Delete "${tip.titleEn}"?`, `"${tip.titleTe}" తొలగించాలా?`),
                  t('Delete', 'తొలగించు'),
                  () => { void run(() => seasonalApi.remove(tip.id)); },
                );
              }}
            >
              {t('Delete', 'తొలగించు')}
            </AppButton>
          </View>
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  title: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.info, fontSize: 12, marginTop: 2 },
  body: { color: colors.muted, marginTop: spacing.xs },
  info: { color: colors.success, marginBottom: spacing.sm },
});
