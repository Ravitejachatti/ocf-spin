import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Menu, Switch, Text, TextInput } from 'react-native-paper';
import { memberApi, Article } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';
import { colors, spacing } from '../../../src/theme/tokens';

export default function Knowledge() {
  const { t } = useI18n();
  const router = useRouter();
  const [articles, setArticles] = useState<Article[]>([]);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [recent, setRecent] = useState<Article[]>([]);
  const [search, setSearch] = useState('');
  const [cropId, setCropId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [sort, setSort] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([memberApi.publishedArticles(), memberApi.bookmarks(), memberApi.recentlyViewed()])
      .then(([items, saved, viewed]) => {
        setArticles(items);
        setBookmarks(new Set(saved.map((item) => item.id)));
        setRecent(viewed);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load knowledge.'))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rows = articles.filter((article) =>
      (!query || article.title.toLowerCase().includes(query)) &&
      (!cropId || article.crop?.id === cropId) &&
      (!categoryId || article.category?.id === categoryId) &&
      (!bookmarkedOnly || bookmarks.has(article.id)),
    );
    return [...rows].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      const left = a.publishedAt ?? a.createdAt;
      const right = b.publishedAt ?? b.createdAt;
      return sort === 'oldest' ? left.localeCompare(right) : right.localeCompare(left);
    });
  }, [articles, search, cropId, categoryId, bookmarkedOnly, bookmarks, sort]);

  const crops = Array.from(new Map(articles.filter((article) => article.crop).map((article) => [article.crop!.id, article.crop!.name])).entries());
  const categories = Array.from(new Map(articles.filter((article) => article.category).map((article) => [article.category!.id, article.category!.name])).entries());

  return (
    <AppScreen>
      {loading ? <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /> : null}
      <TextInput label={t('Search', 'వెతకండి')} value={search} onChangeText={setSearch} style={styles.field} />
      <MenuSelector label={t('Crop', 'పంట')} value={cropId} options={[{ id: '', label: t('All', 'అన్నీ') }, ...crops.map(([id, label]) => ({ id, label }))]} onSelect={setCropId} />
      <MenuSelector label={t('Category', 'వర్గం')} value={categoryId} options={[{ id: '', label: t('All', 'అన్నీ') }, ...categories.map(([id, label]) => ({ id, label }))]} onSelect={setCategoryId} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[
        { id: 'newest', label: t('Newest', 'కొత్తవి') },
        { id: 'oldest', label: t('Oldest', 'పాతవి') },
        { id: 'title', label: t('Title', 'శీర్షిక') },
      ]} onSelect={(value) => setSort(value as typeof sort)} />
      <View style={styles.row}>
        <Text style={styles.label}>{t('Bookmarked only', 'బుక్‌మార్క్ చేసినవి మాత్రమే')}</Text>
        <Switch accessibilityLabel={t('Bookmarked only', 'బుక్‌మార్క్ చేసినవి మాత్రమే')} value={bookmarkedOnly} onValueChange={setBookmarkedOnly} />
      </View>
      {recent.length > 0 ? (
        <View style={styles.box}>
          <Text variant="titleMedium">{t('Recently viewed', 'ఇటీవల చూసినవి')}</Text>
          {recent.slice(0, 3).map((article) => (
            <AppButton mode="text" key={article.id} onPress={() => router.push({ pathname: routes.knowledgeDetail, params: { id: article.id } })}>{article.title}</AppButton>
          ))}
        </View>
      ) : null}
      {error ? <ErrorState label={error} /> : null}
      {!loading ? <FlatList data={visible} keyExtractor={(article) => article.id} renderItem={({ item }) => (
        <AppCard style={styles.card} onPress={() => router.push({ pathname: routes.knowledgeDetail, params: { id: item.id } })}>
          <View style={styles.cardContent}>
            <Text variant="titleMedium">{item.title}</Text>
            <Text>{item.crop?.name ?? item.cropName ?? item.category?.name}</Text>
            {bookmarks.has(item.id) ? <Text style={styles.bookmark}>{t('Bookmarked', 'బుక్‌మార్క్ చేయబడింది')}</Text> : null}
          </View>
        </AppCard>
      )} ListEmptyComponent={<EmptyState label={t('No articles', 'వ్యాసాలు లేవు')} />} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  field: { backgroundColor: colors.surface, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  label: { flex: 1 },
  box: { backgroundColor: colors.surface, borderRadius: 10, padding: spacing.md, marginBottom: spacing.md },
  card: { marginBottom: spacing.sm },
  cardContent: { padding: spacing.md },
  bookmark: { color: colors.primary, marginTop: spacing.sm },
});

function MenuSelector({ label, value, options, onSelect }: { label: string; value: string; options: { id: string; label: string }[]; onSelect: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.id === value)?.label;
  return <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={<AppButton mode="outlined" accessibilityLabel={label} onPress={() => setVisible(true)}>{selected ? `${label}: ${selected}` : label}</AppButton>}>
    {options.map((option) => <Menu.Item key={option.id} title={option.label} onPress={() => { onSelect(option.id); setVisible(false); }} />)}
  </Menu>;
}
