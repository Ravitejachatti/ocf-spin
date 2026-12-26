import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { memberApi, Product } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { colors, spacing } from '../../../src/theme/tokens';
import { routes } from '../../../src/constants/routes';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviews, setReviews] = useState<{ averageRating: number | null; totalCount: number; reviews: { id: string; rating: number; comment: string | null; user: { name: string } }[] } | null>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void Promise.all([memberApi.product(id), memberApi.reviews(id)])
      .then(([item, summary]) => { setProduct(item); setReviews(summary); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load product.'));
    void memberApi.wishlist()
      .then((items) => setWishlisted(items.some((item) => item.id === id)))
      .catch(() => undefined);
  }, [id]);

  const add = async () => {
    try {
      await memberApi.setCartItem(id, Math.max(1, Number(quantity) || 1));
      router.push(routes.cart);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not add to cart.');
    }
  };

  const submitReview = async () => {
    try {
      await memberApi.submitReview(id, rating, comment.trim() || undefined);
      setReviews(await memberApi.reviews(id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not submit review.');
    }
  };

  const toggleWishlist = async () => {
    try {
      const result = await memberApi.toggleWishlist(id);
      setWishlisted(result.wishlisted);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not update wishlist.');
    }
  };

  if (!product) return <AppScreen>{error ? <ErrorState label={error} /> : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}</AppScreen>;
  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <Text variant="headlineSmall" style={styles.title}>{product.name}</Text>
      <Text>{product.description}</Text>
      <Text style={styles.price}>₹{product.price.toFixed(2)} · {product.unit}</Text>
      <Text>{product.stockQuantity} {t('in stock', 'స్టాక్‌లో ఉన్నాయి')}</Text>
      <TextInput label={t('Quantity', 'పరిమాణం')} value={quantity} onChangeText={setQuantity} keyboardType="number-pad" style={styles.field} />
      <AppButton disabled={product.stockQuantity === 0} onPress={() => void add()}>{t('Add to cart', 'కార్ట్‌లో జోడించండి')}</AppButton>
      <AppButton mode="outlined" onPress={() => void toggleWishlist()}>
        {wishlisted ? t('Remove from wishlist', 'విష్లిస్టు నుండి తీసివేయి') : t('Add to wishlist', 'విష్లిస్టుకు జోడించండి')}
      </AppButton>
      <View style={styles.box}>
        <Text variant="titleMedium">{t('Reviews', 'రివ్యూలు')}</Text>
        {reviews?.reviews.map((review) => <Text key={review.id}>{review.user.name} · {review.rating}/5{review.comment ? ` · ${review.comment}` : ''}</Text>)}
        <Text>{t('Your rating', 'మీ రేటింగ్')}: {rating || '-'}</Text>
        <View style={styles.row}>{[1, 2, 3, 4, 5].map((value) => <AppButton mode="text" key={value} onPress={() => setRating(value)}>{String(value)}</AppButton>)}</View>
        <TextInput label={t('Comment', 'వ్యాఖ్య')} value={comment} onChangeText={setComment} multiline style={styles.field} />
        <AppButton disabled={rating === 0} onPress={() => void submitReview()}>{t('Submit review', 'రివ్యూ సమర్పించండి')}</AppButton>
      </View>
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.primary, marginTop: spacing.sm, marginBottom: spacing.md },
  price: { marginTop: spacing.md, fontWeight: 'bold' },
  field: { backgroundColor: colors.surface, marginTop: spacing.md },
  box: { backgroundColor: colors.surface, borderRadius: 10, padding: spacing.md, marginTop: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.sm },
});
