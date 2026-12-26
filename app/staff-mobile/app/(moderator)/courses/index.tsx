import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { coursesApi } from '../../../src/api/staff';
import type { CourseItem } from '../../../src/api/domain';
import { useAuth } from '../../../src/auth/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function CoursesManageScreen() {
  const { session } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const baseGroup = session?.role === 'ADMINISTRATOR' ? '/(admin)' : '/(moderator)';
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setCourses(await coursesApi.listAll());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load courses.', 'కోర్సులు లోడ్ కాలేదు.'));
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

  const onCreate = async () => {
    if (title.trim().length < 3 || description.trim().length < 10) {
      setError(t('Enter title (min 3 chars) and description (min 10 chars).', 'శీర్షిక మరియు వివరణ నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await coursesApi.create({ title: title.trim(), description: description.trim() });
      setTitle('');
      setDescription('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to create course.', 'కోర్సు సృష్టి విఫలమైంది.'));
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
        title={t('Courses', 'కోర్సులు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}

      <AppCard>
        <Text style={styles.section}>{t('Create course', 'కొత్త కోర్సు')}</Text>
        <TextInput label={t('Title', 'శీర్షిక')} value={title} onChangeText={setTitle} mode="outlined" style={styles.input} />
        <TextInput label={t('Description (min 10 chars)', 'వివరణ')} value={description} onChangeText={setDescription} multiline mode="outlined" style={styles.input} />
        <AppButton onPress={() => { void onCreate(); }} loading={busy} disabled={busy}>
          {t('Create course', 'కోర్సు సృష్టించు')}
        </AppButton>
      </AppCard>

      {loading ? <LoadingState label={t('Loading courses...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && courses.length === 0 ? <EmptyState label={t('No courses yet.', 'కోర్సులు లేవు.')} /> : null}
      {courses.map((c) => (
        <AppCard key={c.id} onPress={() => router.push(`${baseGroup}/courses/${c.id}` as never)}>
          <Text style={styles.title}>{c.title}</Text>
          <Text numberOfLines={2} style={styles.desc}>{c.description}</Text>
          <StatusBadge status={c.status} />
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  title: { fontWeight: '700', color: colors.ink, fontSize: 16 },
  desc: { color: colors.muted, marginTop: spacing.xs },
});
