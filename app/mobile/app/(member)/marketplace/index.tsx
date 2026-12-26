import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Menu, Switch, Text, TextInput } from 'react-native-paper';
import { memberApi, Product } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { routes } from '../../../src/constants/routes';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { colors, spacing } from '../../../src/theme/tokens';

export default function Marketplace() {
  const { t } = useI18n();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [sort, setSort] = useState<'newest' | 'priceAsc' | 'priceDesc' | 'title'>('newest');

  useEffect(() => {
    void Promise.all([memberApi.products(), memberApi.productCategories(), memberApi.wishlist()])
      .then(([items, list, wishlist]) => {
        setProducts(items);
        setCategories(list.filter((item) => item.isActive).map((item) => ({ id: item.id, name: item.name })));
        setWishlistIds(new Set(wishlist.map((item) => item.id)));
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load products.'))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) =>
      (!query || product.name.toLowerCase().includes(query) || product.description.toLowerCase().includes(query)) &&
      (!categoryId || product.categoryId === categoryId) &&
      (!wishlistOnly || wishlistIds.has(product.id)),
    )
      .sort((a, b) => sort === 'priceAsc' ? a.price - b.price : sort === 'priceDesc' ? b.price - a.price : sort === 'title' ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt));
  }, [products, search, sort, categoryId, wishlistOnly, wishlistIds]);

  return (
    <AppScreen>
      {loading ? <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /> : null}
      <View style={styles.actions}>
        <AppButton mode="text" onPress={() => router.push(routes.cart)}>{t('Cart', 'కార్ట్')}</AppButton>
        <AppButton mode="text" onPress={() => router.push(routes.orders)}>{t('My orders', 'నా ఆర్డర్లు')}</AppButton>
      </View>
      <TextInput label={t('Search', 'వెతకండి')} value={search} onChangeText={setSearch} style={styles.field} />
      <MenuSelector label={t('Category', 'వర్గం')} value={categoryId} options={[{ id: '', label: t('All', 'అన్నీ') }, ...categories.map((category) => ({ id: category.id, label: category.name }))]} onSelect={setCategoryId} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[
        { id: 'newest', label: t('Newest', 'కొత్తవి') },
        { id: 'priceAsc', label: t('Price low to high', 'ధర తక్కువ నుండి ఎక్కువ') },
        { id: 'priceDesc', label: t('Price high to low', 'ధర ఎక్కువ నుండి తక్కువ') },
        { id: 'title', label: t('Title', 'శీర్షిక') },
      ]} onSelect={(value) => setSort(value as typeof sort)} />
      <View style={styles.row}>
        <Text style={styles.label}>{t('Wishlist only', 'విష్లిస్టు మాత్రమే')}</Text>
        <Switch accessibilityLabel={t('Wishlist only', 'విష్లిస్టు మాత్రమే')} value={wishlistOnly} onValueChange={setWishlistOnly} />
      </View>
      {error ? <ErrorState label={error} /> : null}
      {!loading ? <FlatList data={visible} keyExtractor={(product) => product.id} renderItem={({ item }) => (
        <AppCard style={styles.card} onPress={() => router.push({ pathname: routes.productDetail, params: { id: item.id } })}>
          <View style={styles.cardContent}>
            <Text variant="titleMedium">{item.name}</Text>
            <Text>₹{item.price.toFixed(2)} · {item.unit}</Text>
            <Text>{item.stockQuantity} {t('in stock', 'స్టాక్‌లో ఉన్నాయి')}</Text>
          </View>
        </AppCard>
      )} ListEmptyComponent={<EmptyState label={t('No products', 'ఉత్పత్తులు లేవు')} />} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  field: { backgroundColor: colors.surface, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  label: { flex: 1 },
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
