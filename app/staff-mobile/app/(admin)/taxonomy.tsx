import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Switch, Text, TextInput } from 'react-native-paper';
import { configApi } from '../../src/api/staff';
import type { CaseCategoryItem, CropCategoryItem, CropItem, RegionItem, TagItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

type Section = 'crops' | 'cropCategories' | 'caseCategories' | 'tags' | 'regions';

export default function AdminTaxonomyScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [section, setSection] = useState<Section>('crops');
  const [crops, setCrops] = useState<CropItem[]>([]);
  const [cropCats, setCropCats] = useState<CropCategoryItem[]>([]);
  const [caseCats, setCaseCats] = useState<CaseCategoryItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Add form fields
  const [name, setName] = useState('');
  const [nameTe, setNameTe] = useState('');
  const [stateName, setStateName] = useState('');
  const [parentKey, setParentKey] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, cc, caseC, tg, rg] = await Promise.all([
        configApi.listCrops().catch(() => []),
        configApi.listCropCategories().catch(() => []),
        configApi.listCaseCategories().catch(() => []),
        configApi.listTags().catch(() => []),
        configApi.listRegions().catch(() => []),
      ]);
      setCrops(c);
      setCropCats(cc);
      setCaseCats(caseC);
      setTags(tg);
      setRegions(rg);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load taxonomy.', 'ట్యాక్సానమీ లోడ్ కాలేదు.'));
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

  const run = async (fn: () => Promise<unknown>, successMsg: string) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
      setName('');
      setNameTe('');
      setStateName('');
      setParentKey('');
      setInfo(successMsg);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Save failed.', 'సేవ్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const q = search.trim().toLowerCase();

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Taxonomy editor', 'ట్యాక్సానమీ')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      <FilterChips
        value={section}
        onChange={(v) => { setSection(v as Section); setInfo(null); setError(null); }}
        options={[
          { value: 'crops', label: t(`Crops (${crops.length})`, `పంటలు (${crops.length})`) },
          { value: 'cropCategories', label: t(`Groups (${cropCats.length})`, `గ్రూపులు (${cropCats.length})`) },
          { value: 'caseCategories', label: t(`Case cats (${caseCats.length})`, `కేసు వర్గాలు (${caseCats.length})`) },
          { value: 'tags', label: t(`Tags (${tags.length})`, `ట్యాగ్స్ (${tags.length})`) },
          { value: 'regions', label: t(`Regions (${regions.length})`, `ప్రాంతాలు (${regions.length})`) },
        ]}
      />
      <TextInput label={t('Search', 'వెతకండి')} value={search} onChangeText={setSearch} mode="outlined" style={styles.input} />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}

      <AppCard>
        <Text style={styles.section}>{t('Add new item', 'కొత్తది జోడించు')}</Text>
        <TextInput
          label={section === 'cropCategories' ? t('Name (English)', 'పేరు (ఇంగ్లీష్)') : t('Name', 'పేరు')}
          value={name}
          onChangeText={setName}
          mode="outlined"
          style={styles.input}
        />
        {(section === 'crops' || section === 'cropCategories') ? (
          <TextInput
            label={section === 'crops' ? t('Telugu name (optional)', 'తెలుగు పేరు (ఐచ్ఛికం)') : t('Telugu name (required)', 'తెలుగు పేరు')}
            value={nameTe}
            onChangeText={setNameTe}
            mode="outlined"
            style={styles.input}
          />
        ) : null}
        {section === 'cropCategories' ? (
          <TextInput
            label={t('Parent key (optional, for sub-group)', 'పేరెంట్ కీ (ఐచ్ఛికం)')}
            value={parentKey}
            onChangeText={setParentKey}
            autoCapitalize="none"
            mode="outlined"
            style={styles.input}
          />
        ) : null}
        {section === 'regions' ? (
          <TextInput
            label={t('State', 'రాష్ట్రం')}
            value={stateName}
            onChangeText={setStateName}
            mode="outlined"
            style={styles.input}
          />
        ) : null}
        <AppButton
          disabled={busy || name.trim().length < 2 || (section === 'regions' && stateName.trim().length < 2) || (section === 'cropCategories' && !nameTe.trim())}
          loading={busy}
          onPress={() => {
            if (section === 'crops') {
              void run(() => configApi.createCrop({ name: name.trim(), nameTe: nameTe.trim() || undefined }), t('Crop added.', 'పంట జోడించబడింది.'));
            } else if (section === 'cropCategories') {
              void run(() => configApi.createCropCategory({ nameEn: name.trim(), nameTe: nameTe.trim(), parentKey: parentKey.trim() || undefined }), t('Crop group added.', 'గ్రూప్ జోడించబడింది.'));
            } else if (section === 'caseCategories') {
              void run(() => configApi.createCaseCategory(name.trim()), t('Case category added.', 'కేసు వర్గం జోడించబడింది.'));
            } else if (section === 'tags') {
              void run(() => configApi.createTag(name.trim()), t('Tag added.', 'ట్యాగ్ జోడించబడింది.'));
            } else {
              void run(() => configApi.createRegion({ name: name.trim(), state: stateName.trim() }), t('Region added.', 'ప్రాంతం జోడించబడింది.'));
            }
          }}
        >
          {t('Add', 'జోడించు')}
        </AppButton>
      </AppCard>

      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}

      {section === 'crops' &&
        crops
          .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.nameTe ?? '').toLowerCase().includes(q))
          .map((c) => (
            <AppCard key={c.id}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{c.name}</Text>
                  {c.nameTe ? <Text style={styles.meta}>{c.nameTe}</Text> : null}
                </View>
                <Switch
                  value={c.isActive}
                  disabled={busy}
                  onValueChange={(next) => { void run(() => configApi.updateCrop(c.id, { isActive: next }), t('Crop updated.', 'అప్‌డేట్ అయింది.')); }}
                />
              </View>
            </AppCard>
          ))}

      {section === 'cropCategories' &&
        cropCats
          .filter((c) => !q || c.nameEn.toLowerCase().includes(q) || c.nameTe.toLowerCase().includes(q) || c.key.toLowerCase().includes(q))
          .map((c) => (
            <AppCard key={c.id}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{c.nameEn} / {c.nameTe}</Text>
                  <Text style={styles.meta}>key: {c.key}{c.parentKey ? ` · parent: ${c.parentKey}` : ''}</Text>
                </View>
                <Switch
                  value={c.isActive}
                  disabled={busy}
                  onValueChange={(next) => { void run(() => configApi.updateCropCategory(c.id, { isActive: next }), t('Group updated.', 'అప్‌డేట్ అయింది.')); }}
                />
              </View>
            </AppCard>
          ))}

      {section === 'caseCategories' &&
        caseCats
          .filter((c) => !q || c.name.toLowerCase().includes(q))
          .map((c) => (
            <AppCard key={c.id}>
              <Text style={styles.title}>{c.name}</Text>
            </AppCard>
          ))}

      {section === 'tags' &&
        tags
          .filter((tg) => !q || tg.name.toLowerCase().includes(q))
          .map((tg) => (
            <AppCard key={tg.id}>
              <Text style={styles.title}>#{tg.name}</Text>
            </AppCard>
          ))}

      {section === 'regions' &&
        regions
          .filter((r) => !q || r.name.toLowerCase().includes(q) || r.state.toLowerCase().includes(q))
          .map((r) => (
            <AppCard key={r.id}>
              <Text style={styles.title}>{r.name}</Text>
              <Text style={styles.meta}>{r.state}</Text>
            </AppCard>
          ))}

      {!loading &&
        ((section === 'crops' && crops.length === 0) ||
          (section === 'cropCategories' && cropCats.length === 0) ||
          (section === 'caseCategories' && caseCats.length === 0) ||
          (section === 'tags' && tags.length === 0) ||
          (section === 'regions' && regions.length === 0)) ? (
        <EmptyState label={t('No items yet.', 'అంశాలు లేవు.')} />
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  info: { color: colors.success, marginBottom: spacing.sm },
});
