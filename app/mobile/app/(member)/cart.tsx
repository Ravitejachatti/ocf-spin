import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { memberApi, Cart } from '../../src/api/member';
import { useI18n } from '../../src/i18n/I18nContext';
import { routes } from '../../src/constants/routes';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState } from '../../src/components/ui/StateView';
import { spacing } from '../../src/theme/tokens';

export default function CartPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState('');

  const load = () => memberApi.cart().then(setCart).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load cart.'));
  useEffect(() => { void load(); }, []);

  const change = async (productId: string, quantity: number) => {
    try {
      setCart(await memberApi.setCartItem(productId, quantity));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not update cart.');
    }
  };

  const remove = async (productId: string) => {
    try {
      setCart(await memberApi.removeCartItem(productId));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not remove item.');
    }
  };

  return (
    <AppScreen safeTop>
      <ScreenHeader title={t('Cart', 'కార్ట్')} />
      {error ? <ErrorState label={error} /> : null}
      <FlatList data={cart?.items ?? []} keyExtractor={(item) => item.id} renderItem={({ item }) => (
        <AppCard style={styles.card}><View style={styles.cardContent}>
          <Text variant="titleMedium">{item.product.name}</Text>
          <Text>₹{item.product.price.toFixed(2)} × {item.quantity}</Text>
          <View style={styles.row}>
            <AppButton mode="text" onPress={() => void change(item.productId, Math.max(1, item.quantity - 1))}>-</AppButton>
            <AppButton mode="text" onPress={() => void change(item.productId, item.quantity + 1)}>+</AppButton>
            <AppButton mode="text" onPress={() => void remove(item.productId)}>{t('Remove', 'తీసివేయి')}</AppButton>
          </View>
        </View></AppCard>
      )} ListEmptyComponent={<EmptyState label={t('Your cart is empty.', 'మీ కార్ట్ ఖాళీగా ఉంది.')} />} />
      {cart?.items.length ? (
        <View style={styles.footer}>
          <Text variant="titleMedium">{t('Total', 'మొత్తం')}: ₹{cart.total.toFixed(2)}</Text>
          <AppButton onPress={() => router.push(routes.checkout)}>{t('Checkout', 'చెకౌట్')}</AppButton>
        </View>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.sm },
  cardContent: { padding: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  footer: { marginTop: spacing.md },
});
