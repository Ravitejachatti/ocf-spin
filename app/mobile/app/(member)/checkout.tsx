import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { Menu, Switch, Text, TextInput } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { memberApi, Address, BookingInput, Cart } from '../../src/api/member';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState } from '../../src/components/ui/StateView';
import { routes } from '../../src/constants/routes';
import { colors, spacing } from '../../src/theme/tokens';

export default function Checkout() {
  const { t } = useI18n();
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [bookingDrafts, setBookingDrafts] = useState<Record<string, BookingInput>>({});
  const [bookingPhotos, setBookingPhotos] = useState<Record<string, { uri: string; name: string; mimeType: string }[]>>({});

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([memberApi.cart(), memberApi.addresses()])
        .then(([currentCart, list]) => {
          if (!active) return;
          setCart(currentCart);
          setAddresses(list);
          setAddressId((prev) => (
            prev && list.some((item) => item.id === prev)
              ? prev
              : (list.find((item) => item.isDefault) ?? list[0])?.id ?? ''
          ));
        })
        .catch((e: unknown) => {
          if (active) setError(e instanceof Error ? e.message : 'Could not load checkout.');
        });
      return () => { active = false; };
    }, []),
  );

  const place = async () => {
    setBusy(true);
    setError('');
    try {
      const bookingItems = cart?.items.filter((item) => item.product.requiresBookingDetails) ?? [];
      const bookings = bookingItems.map((item) => bookingDrafts[item.productId] ?? { productId: item.productId, mode: 'PLANNING' as const });
      const incomplete = bookings.some((booking) => booking.mode === 'EXISTING_CROP'
        ? !booking.cropName?.trim() || !booking.cropAge?.trim() || !booking.variety?.trim() || !booking.extent?.trim()
        : false);
      if (incomplete) {
        setError(t('Complete all crop details for booking products.', 'బుకింగ్ ఉత్పత్తుల కోసం అన్ని పంట వివరాలను పూర్తి చేయండి.'));
        return;
      }
      const order = await memberApi.checkout(addressId, bookings);
      for (const booking of order.bookings ?? []) {
        for (const photo of bookingPhotos[booking.productId] ?? []) {
          try {
            await memberApi.uploadBookingPhoto(booking.id, photo.uri, photo.name, photo.mimeType);
          } catch {
            // The order is already placed; a photo failure must not undo it.
          }
        }
      }
      router.replace({ pathname: routes.orderDetail, params: { id: order.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not place order.');
    } finally {
      setBusy(false);
    }
  };

  const selected = addresses.find((address) => address.id === addressId);
  const bookingItems = cart?.items.filter((item) => item.product.requiresBookingDetails) ?? [];
  const updateDraft = (productId: string, patch: Partial<BookingInput>) =>
    setBookingDrafts((current) => ({
      ...current,
      [productId]: { ...current[productId], productId, mode: current[productId]?.mode ?? 'PLANNING', ...patch },
    }));

  const pickBookingPhotos = async (productId: string) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t('Photo permission is denied.', 'ఫోటో అనుమతి నిరాకరించబడింది.'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 4, quality: 0.7 });
    if (!result.canceled) {
      setBookingPhotos((current) => ({
        ...current,
        [productId]: result.assets.map((asset) => ({
          uri: asset.uri,
          name: asset.fileName ?? asset.uri.split('/').pop() ?? 'booking.jpg',
          mimeType: asset.mimeType ?? 'image/jpeg',
        })),
      }));
    }
  };

  const incompleteBooking = bookingItems.some((item) => {
    const draft = bookingDrafts[item.productId];
    return draft?.mode === 'EXISTING_CROP'
      && (!draft.cropName?.trim() || !draft.cropAge?.trim() || !draft.variety?.trim() || !draft.extent?.trim());
  });

  return (
    <AppScreen scroll safeTop>
      <ScreenHeader title={t('Checkout', 'చెకౌట్')} />
      {cart ? <AppCard><View style={styles.cardContent}>
        {cart.items.map((item) => <Text key={item.id}>{item.product.name} × {item.quantity} · ₹{(item.product.price * item.quantity).toFixed(2)}</Text>)}
        <Text variant="titleMedium">{t('Total', 'మొత్తం')}: ₹{cart.total.toFixed(2)}</Text>
      </View></AppCard> : null}
      {bookingItems.map((item) => {
        const draft = bookingDrafts[item.productId] ?? { productId: item.productId, mode: 'PLANNING' as const };
        return (
          <AppCard key={item.productId}><View style={styles.cardContent}>
            <Text variant="titleMedium">{item.product.name}</Text>
            <View style={styles.row}>
              <Text style={styles.label}>{t('I have a crop now', 'ఇప్పుడు పంట ఉంది')}</Text>
              <Switch accessibilityLabel={t('I have a crop now', 'ఇప్పుడు పంట ఉంది')} value={draft.mode === 'EXISTING_CROP'} onValueChange={(value) => updateDraft(item.productId, { mode: value ? 'EXISTING_CROP' : 'PLANNING' })} />
            </View>
            {draft.mode === 'EXISTING_CROP' ? <>
              <TextInput label={t('Crop name', 'పంట పేరు')} value={draft.cropName ?? ''} onChangeText={(value) => updateDraft(item.productId, { cropName: value })} style={styles.field} />
              <TextInput label={t('Crop age', 'పంట వయస్సు')} value={draft.cropAge ?? ''} onChangeText={(value) => updateDraft(item.productId, { cropAge: value })} style={styles.field} />
              <TextInput label={t('Variety', 'రకం')} value={draft.variety ?? ''} onChangeText={(value) => updateDraft(item.productId, { variety: value })} style={styles.field} />
              <TextInput label={t('Extent', 'విస్తీర్ణం')} value={draft.extent ?? ''} onChangeText={(value) => updateDraft(item.productId, { extent: value })} style={styles.field} />
            </> : null}
            <TextInput label={t('Note (optional)', 'గమనిక (ఐచ్ఛికం)')} value={draft.note ?? ''} onChangeText={(value) => updateDraft(item.productId, { note: value })} style={styles.field} />
            <AppButton mode="text" onPress={() => void pickBookingPhotos(item.productId)}>{t('Add crop photos', 'పంట ఫోటోలు జోడించండి')}</AppButton>
            <View style={styles.photos}>{(bookingPhotos[item.productId] ?? []).map((photo) => <Image key={photo.uri} source={{ uri: photo.uri }} style={styles.photo} />)}</View>
          </View></AppCard>
        );
      })}
      {addresses.length === 0 ? (
        <AppButton onPress={() => router.push(routes.addresses)}>{t('Add delivery address', 'డెలివరీ చిరునామా జోడించండి')}</AppButton>
      ) : (
        <AddressMenu label={t('Delivery address', 'డెలివరీ చిరునామా')} value={selected?.recipientName ?? ''} addresses={addresses} onSelect={setAddressId} />
      )}
      {error ? <ErrorState label={error} /> : null}
      {incompleteBooking ? (
        <Text style={styles.helper}>{t('Complete all crop details before placing the order.', 'ఆర్డర్ చేయడానికి ముందు అన్ని పంట వివరాలను పూర్తి చేయండి.')}</Text>
      ) : null}
      <AppButton loading={busy} disabled={busy || !addressId || !cart?.items.length || incompleteBooking} onPress={() => void place()}>{t('Place order', 'ఆర్డర్ చేయండి')}</AppButton>
    </AppScreen>
  );
}

function AddressMenu({ label, value, addresses, onSelect }: { label: string; value: string; addresses: Address[]; onSelect: (id: string) => void }) {
  const [visible, setVisible] = useState(false);
  return <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={<AppButton mode="outlined" accessibilityLabel={label} onPress={() => setVisible(true)}>{value ? `${label}: ${value}` : label}</AppButton>}>
    {addresses.map((address) => <Menu.Item key={address.id} title={`${address.recipientName}, ${address.city}`} onPress={() => { onSelect(address.id); setVisible(false); }} />)}
  </Menu>;
}

const styles = StyleSheet.create({
  cardContent: { padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  label: { flex: 1 },
  field: { backgroundColor: colors.surface, marginTop: spacing.sm },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  photo: { width: 72, height: 72, borderRadius: 8 },
  helper: { color: colors.muted, marginTop: spacing.md },
});
