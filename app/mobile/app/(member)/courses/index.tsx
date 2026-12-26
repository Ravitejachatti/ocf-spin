import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Menu, Text, TextInput } from 'react-native-paper';
import { memberApi, Course } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';
import { colors, spacing } from '../../../src/theme/tokens';

export default function Courses() {
  const { t } = useI18n();
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [certificates, setCertificates] = useState<{ course: { title: string }; issuedAt: string }[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cropId, setCropId] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'title'>('newest');

  useEffect(() => {
    void Promise.all([memberApi.courses(), memberApi.certificates()])
      .then(([items, issued]) => { setCourses(items); setCertificates(issued); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load courses.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppScreen>
      {loading ? <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /> : null}
      {certificates.length > 0 ? <View style={styles.box}>
        <Text variant="titleMedium">{t('Certificates', 'సర్టిఫికేట్లు')}</Text>
        {certificates.map((entry) => <Text key={entry.course.title}>{entry.course.title} · {new Date(entry.issuedAt).toLocaleDateString()}</Text>)}
      </View> : null}
      {error ? <ErrorState label={error} /> : null}
      <TextInput label={t('Search', 'వెతకండి')} value={search} onChangeText={setSearch} style={styles.field} />
      <MenuSelector label={t('Crop', 'పంట')} value={cropId} options={[{ id: '', label: t('All', 'అన్నీ') }, ...Array.from(new Map(courses.filter((course) => course.crop).map((course) => [course.crop!.id, course.crop!.name])).entries()).map(([id, label]) => ({ id, label }))]} onSelect={setCropId} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[{ id: 'newest', label: t('Newest', 'కొత్తవి') }, { id: 'oldest', label: t('Oldest', 'పాతవి') }, { id: 'title', label: t('Title', 'శీర్షిక') }]} onSelect={(value) => setSort(value as typeof sort)} />
      {!loading ? <FlatList data={courses.filter((course) =>
        (!search.trim() || course.title.toLowerCase().includes(search.trim().toLowerCase())) &&
        (!cropId || course.crop?.id === cropId),
      ).sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : sort === 'oldest' ? a.updatedAt.localeCompare(b.updatedAt) : b.updatedAt.localeCompare(a.updatedAt))} keyExtractor={(course) => course.id} renderItem={({ item }) => (
        <AppCard style={styles.card} onPress={() => router.push({ pathname: routes.courseDetail, params: { id: item.id } })}>
          <View style={styles.cardContent}>
            <Text variant="titleMedium">{item.title}</Text>
            <Text>{item.crop?.name ?? ''}{item._count ? ` · ${item._count.lessons} lessons` : ''}</Text>
          </View>
        </AppCard>
      )} ListEmptyComponent={<EmptyState label={t('No courses', 'కోర్సులు లేవు')} />} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  field: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  box: { backgroundColor: colors.surface, borderRadius: 10, padding: spacing.md, marginBottom: spacing.md },
  card: { marginBottom: spacing.sm },
  cardContent: { padding: spacing.md },
});

function MenuSelector({ label, value, options, onSelect }: { label: string; value: string; options: { id: string; label: string }[]; onSelect: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.id === value)?.label;
  return <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={<AppButton mode="outlined" accessibilityLabel={label} onPress={() => setVisible(true)}>{selected ? `${label}: ${selected}` : label}</AppButton>}>
    {options.map((option) => <Menu.Item key={option.id} title={option.label} onPress={() => { onSelect(option.id); setVisible(false); }} />)}
  </Menu>;
}
