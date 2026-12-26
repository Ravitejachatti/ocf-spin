import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { coursesApi } from '../../../src/api/staff';
import type { CourseItem, LessonItem } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { FilterChips } from '../../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function CourseEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [contentType, setContentType] = useState<'VIDEO' | 'AUDIO' | 'PDF' | 'ASSIGNMENT'>('ASSIGNMENT');
  const [assignmentText, setAssignmentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const [c, ls] = await Promise.all([coursesApi.get(id), coursesApi.listLessons(id)]);
      setCourse(c);
      setTitle(c.title);
      setDescription(c.description);
      setLessons(ls);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load course.', 'కోర్సు లోడ్ కాలేదు.'));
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

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
      setInfo(msg);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /></AppScreen>;

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={t('Course details', 'కోర్సు వివరాలు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}

      {course ? (
        <>
          <AppCard>
            <StatusBadge status={course.status} />
            <TextInput label={t('Title', 'శీర్షిక')} value={title} onChangeText={setTitle} mode="outlined" style={styles.input} />
            <TextInput label={t('Description', 'వివరణ')} value={description} onChangeText={setDescription} multiline mode="outlined" style={styles.input} />
            <AppButton disabled={busy} onPress={() => { void run(() => coursesApi.update(course.id, { title: title.trim(), description: description.trim() }), t('Course updated.', 'అప్‌డేట్ అయింది.')); }}>
              {t('Save course', 'సేవ్ చేయి')}
            </AppButton>
            {course.status === 'DRAFT' ? (
              <AppButton mode="contained-tonal" disabled={busy} onPress={() => { void run(() => coursesApi.publish(course.id), t('Course published.', 'ప్రచురించబడింది.')); }}>
                {t('Publish course', 'ప్రచురించు')}
              </AppButton>
            ) : (
              <AppButton mode="outlined" disabled={busy} onPress={() => { void run(() => coursesApi.unpublish(course.id), t('Course moved to draft.', 'డ్రాఫ్ట్‌కు మార్చబడింది.')); }}>
                {t('Unpublish', 'అన్‌పబ్లిష్')}
              </AppButton>
            )}
          </AppCard>

          <AppCard>
            <Text style={styles.section}>{t('Add lesson', 'కొత్త పాఠం')}</Text>
            <TextInput label={t('Lesson title', 'పాఠం శీర్షిక')} value={lessonTitle} onChangeText={setLessonTitle} mode="outlined" style={styles.input} />
            <FilterChips
              value={contentType}
              onChange={(v) => setContentType(v as 'VIDEO' | 'AUDIO' | 'PDF' | 'ASSIGNMENT')}
              options={[
                { value: 'ASSIGNMENT', label: 'Assignment' },
                { value: 'VIDEO', label: 'Video' },
                { value: 'AUDIO', label: 'Audio' },
                { value: 'PDF', label: 'PDF' },
              ]}
            />
            {contentType === 'ASSIGNMENT' ? (
              <TextInput label={t('Assignment text (min 5 chars)', 'అసైన్‌మెంట్ వివరాలు')} value={assignmentText} onChangeText={setAssignmentText} multiline mode="outlined" style={styles.input} />
            ) : null}
            <AppButton
              disabled={busy || lessonTitle.trim().length < 3 || (contentType === 'ASSIGNMENT' && assignmentText.trim().length < 5)}
              onPress={() => {
                void run(
                  async () => {
                    await coursesApi.addLesson(course.id, {
                      title: lessonTitle.trim(),
                      contentType,
                      assignmentText: contentType === 'ASSIGNMENT' ? assignmentText.trim() : undefined,
                    });
                    setLessonTitle('');
                    setAssignmentText('');
                  },
                  t('Lesson added.', 'పాఠం జోడించబడింది.'),
                );
              }}
            >
              {t('Add lesson', 'పాఠం జోడించు')}
            </AppButton>
          </AppCard>

          <AppCard>
            <Text style={styles.section}>{t('Lessons', 'పాఠాలు')} ({lessons.length})</Text>
            {lessons.length === 0 ? <EmptyState label={t('No lessons yet.', 'పాఠాలు లేవు.')} /> : null}
            {lessons.map((l) => (
              <View key={l.id} style={styles.lessonRow}>
                <Text style={styles.lessonTitle}>{l.order}. {l.title}</Text>
                <Text style={styles.meta}>{l.contentType}</Text>
              </View>
            ))}
          </AppCard>
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginTop: spacing.sm },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  lessonRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  lessonTitle: { fontWeight: '600', color: colors.ink },
  meta: { color: colors.info, fontSize: 12 },
  info: { color: colors.success, marginBottom: spacing.sm },
});
