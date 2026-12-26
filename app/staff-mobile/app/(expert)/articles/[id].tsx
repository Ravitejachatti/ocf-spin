import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Chip, Text, TextInput } from 'react-native-paper';
import { configApi, expertApi } from '../../../src/api/staff';
import type { CaseCategoryItem, CropItem, KnowledgeArticleItem, TagItem } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { FilterChips } from '../../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function ExpertArticleEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [article, setArticle] = useState<KnowledgeArticleItem | null>(null);
  const [title, setTitle] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [solution, setSolution] = useState('');
  const [cropId, setCropId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [crops, setCrops] = useState<CropItem[]>([]);
  const [categories, setCategories] = useState<CaseCategoryItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const [a, cr, cats, tgs] = await Promise.all([
        expertApi.getArticle(id),
        configApi.listCrops().catch(() => []),
        configApi.listCaseCategories().catch(() => []),
        configApi.listTags().catch(() => []),
      ]);
      setArticle(a);
      setTitle(a.title);
      setSymptoms(a.symptoms ?? '');
      setSolution(a.expertSolution);
      setCropId(a.crop?.id ?? '');
      setCategoryId(a.category?.id ?? '');
      setCrops(cr.filter((c) => c.isActive !== false));
      setCategories(cats.filter((c) => c.isActive !== false));
      setTags(tgs.filter((tg) => tg.isActive !== false));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load article.', 'వ్యాసం లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const editable = article?.status === 'DRAFT' || article?.status === 'REJECTED';

  const onSave = async () => {
    if (!id) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await expertApi.updateArticle(id, {
        title: title.trim(),
        symptoms: symptoms.trim(),
        expertSolution: solution.trim(),
        cropId: cropId || undefined,
        categoryId: categoryId || undefined,
        tagIds: tagIds.length > 0 ? tagIds : undefined,
      });
      setInfo(t('Draft saved.', 'డ్రాఫ్ట్ సేవ్ అయింది.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Save failed.', 'సేవ్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async () => {
    if (!id) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await expertApi.updateArticle(id, {
        title: title.trim(),
        symptoms: symptoms.trim(),
        expertSolution: solution.trim(),
        cropId: cropId || undefined,
        categoryId: categoryId || undefined,
        tagIds: tagIds.length > 0 ? tagIds : undefined,
      });
      await expertApi.submitArticle(id);
      setInfo(t('Submitted for moderator review.', 'మోడరేటర్ సమీక్షకు పంపబడింది.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Submit failed.', 'సమర్పణ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /></AppScreen>;

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={t('Article', 'వ్యాసం')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}
      {article ? (
        <AppCard>
          <StatusBadge status={article.status} />
          {article.rejectionReason ? <Text style={styles.reason}>{t('Rejected:', 'తిరస్కరణ:')} {article.rejectionReason}</Text> : null}
          <TextInput label={t('Title', 'శీర్షిక')} value={title} onChangeText={setTitle} disabled={!editable} mode="outlined" style={styles.input} />
          <TextInput label={t('Symptoms', 'లక్షణాలు')} value={symptoms} onChangeText={setSymptoms} disabled={!editable} multiline mode="outlined" style={styles.input} />
          <TextInput label={t('Expert solution', 'నిపుణుడి పరిష్కారం')} value={solution} onChangeText={setSolution} disabled={!editable} multiline numberOfLines={5} mode="outlined" style={styles.input} />
          {editable && crops.length > 0 ? (
            <>
              <Text style={styles.label}>{t('Crop', 'పంట')}</Text>
              <FilterChips
                value={cropId}
                onChange={setCropId}
                options={[{ value: '', label: t('None', 'ఏదీ లేదు') }, ...crops.map((c) => ({ value: c.id, label: c.name }))]}
              />
            </>
          ) : null}
          {editable && categories.length > 0 ? (
            <>
              <Text style={styles.label}>{t('Category', 'వర్గం')}</Text>
              <FilterChips
                value={categoryId}
                onChange={setCategoryId}
                options={[{ value: '', label: t('None', 'ఏదీ లేదు') }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
              />
            </>
          ) : null}
          {editable && tags.length > 0 ? (
            <>
              <Text style={styles.label}>{t('Tags', 'ట్యాగ్స్')}</Text>
              <View style={styles.tagsWrap}>
                {tags.map((tg) => {
                  const active = tagIds.includes(tg.id);
                  return (
                    <Chip
                      key={tg.id}
                      selected={active}
                      onPress={() => setTagIds((prev) => (active ? prev.filter((x) => x !== tg.id) : [...prev, tg.id]))}
                      style={[styles.tagChip, active && styles.tagActive]}
                    >
                      #{tg.name}
                    </Chip>
                  );
                })}
              </View>
            </>
          ) : null}
          {editable ? (
            <>
              <AppButton mode="outlined" onPress={onSave} disabled={busy}>{t('Save draft', 'డ్రాఫ్ట్ సేవ్')}</AppButton>
              <AppButton onPress={onSubmit} loading={busy} disabled={busy}>{t('Submit for review', 'సమీక్షకు పంపండి')}</AppButton>
            </>
          ) : null}
        </AppCard>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginTop: spacing.md },
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.md, marginBottom: spacing.xs },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  tagChip: { backgroundColor: colors.surfaceAlt },
  tagActive: { backgroundColor: colors.primarySoft },
  info: { color: colors.success, marginBottom: spacing.sm },
  reason: { color: colors.danger, marginTop: spacing.sm },
});
