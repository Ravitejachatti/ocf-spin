import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { Menu, Text, TextInput } from 'react-native-paper';
import { Address, AddressInput, memberApi } from '../../src/api/member';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

const empty: AddressInput = { recipientName: '', phone: '', line1: '', city: '', state: '', pincode: '' };

export default function Addresses() {
  const { t } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<Address[]>([]);
  const [form, setForm] = useState<AddressInput>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'default' | 'name' | 'city'>('default');
  const [busy, setBusy] = useState(false);

  const load = () => memberApi.addresses().then(setItems).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load addresses.'));
  useEffect(() => { void load(); }, []);

  const save = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (editing) await memberApi.updateAddress(editing, form);
      else await memberApi.createAddress(form);
      setNotice(editing
        ? t('Address updated.', 'చిరునామా నవీకరించబడింది.')
        : t('Address saved.', 'చిరునామా సేవ్ చేయబడింది.'));
      setForm(empty);
      setEditing(null);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not save address.');
    } finally {
      setBusy(false);
    }
  };

  const remove = (id: string) => Alert.alert(t('Remove address?', 'చిరునామా తీసివేయాలా?'), '', [
    { text: t('Cancel', 'రద్దు'), style: 'cancel' },
    { text: t('Remove', 'తీసివేయి'), style: 'destructive', onPress: async () => {
      try { await memberApi.deleteAddress(id); await load(); } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Could not remove address.'); }
    } },
  ]);

  const edit = (address: Address) => {
    setEditing(address.id);
    setNotice('');
    setForm({
      label: address.label ?? undefined,
      recipientName: address.recipientName,
      phone: address.phone,
      alternatePhone: address.alternatePhone ?? undefined,
      email: address.email ?? undefined,
      line1: address.line1,
      line2: address.line2 ?? undefined,
      landmark: address.landmark ?? undefined,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      isDefault: address.isDefault,
    });
  };

  const cancelEdit = () => {
    setEditing(null);
    setForm(empty);
    setError('');
  };

  const shown = items.filter((item) => {
    const query = search.trim().toLowerCase();
    return !query || [item.label, item.recipientName, item.city, item.state, item.pincode, item.line1].some((value) => (value ?? '').toLowerCase().includes(query));
  }).sort((a, b) => sort === 'name'
    ? (a.label ?? a.recipientName).localeCompare(b.label ?? b.recipientName)
    : sort === 'city'
      ? a.city.localeCompare(b.city)
      : Number(b.isDefault) - Number(a.isDefault) || (a.label ?? a.recipientName).localeCompare(b.label ?? b.recipientName));
  const addressValid = form.recipientName.trim().length >= 2
    && form.phone.trim().length >= 10
    && form.line1.trim().length >= 5
    && form.city.trim().length >= 2
    && form.state.trim().length >= 2
    && form.pincode.trim().length >= 6;

  return (
    <AppScreen scroll safeTop>
      <AppButton mode="text" style={styles.backButton} onPress={() => router.back()}>
        {t('Back', 'వెనుకకు')}
      </AppButton>
      <ScreenHeader title={t('Addresses', 'చిరునామాలు')} />

      <AppCard style={styles.card}>
        <View style={styles.cardContent}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            {editing ? t('Edit address', 'చిరునామా మార్చండి') : t('Add delivery address', 'డెలివరీ చిరునామా జోడించండి')}
          </Text>

          <TextInput mode="outlined" label={t('Recipient name *', 'స్వీకర్త పేరు *')} value={form.recipientName} onChangeText={(value) => setForm({ ...form, recipientName: value })} style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <TextInput mode="outlined" label={t('Phone *', 'ఫోన్ *')} value={form.phone} onChangeText={(value) => setForm({ ...form, phone: value })} keyboardType="phone-pad" style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <TextInput mode="outlined" label={t('Address line *', 'చిరునామా లైన్ *')} value={form.line1} onChangeText={(value) => setForm({ ...form, line1: value })} style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <TextInput mode="outlined" label={t('City *', 'పట్టణం *')} value={form.city} onChangeText={(value) => setForm({ ...form, city: value })} style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <View style={styles.splitRow}>
            <TextInput mode="outlined" label={t('State *', 'రాష్ట్రం *')} value={form.state} onChangeText={(value) => setForm({ ...form, state: value })} style={[styles.field, styles.splitField]} outlineColor={colors.border} activeOutlineColor={colors.primary} />
            <TextInput mode="outlined" label={t('Pincode *', 'పిన్‌కోడ్ *')} value={form.pincode} onChangeText={(value) => setForm({ ...form, pincode: value })} keyboardType="number-pad" maxLength={6} style={[styles.field, styles.splitField]} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          </View>

          <Text style={styles.optionalHeading}>{t('Optional details', 'ఐచ్ఛిక వివరాలు')}</Text>
          <TextInput mode="outlined" label={t('Label (e.g. Home, Farm)', 'లేబుల్ (ఉదా. ఇల్లు, పొలం)')} value={form.label ?? ''} onChangeText={(value) => setForm({ ...form, label: value })} style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <TextInput mode="outlined" label={t('Address line 2', 'చిరునామా లైన్ 2')} value={form.line2 ?? ''} onChangeText={(value) => setForm({ ...form, line2: value })} style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <TextInput mode="outlined" label={t('Landmark', 'ల్యాండ్‌మార్క్')} value={form.landmark ?? ''} onChangeText={(value) => setForm({ ...form, landmark: value })} style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <TextInput mode="outlined" label={t('Alternate phone', 'ప్రత్యామ్నాయ ఫోన్')} value={form.alternatePhone ?? ''} onChangeText={(value) => setForm({ ...form, alternatePhone: value })} keyboardType="phone-pad" style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
          <TextInput mode="outlined" label={t('Email', 'ఈమెయిల్')} value={form.email ?? ''} onChangeText={(value) => setForm({ ...form, email: value })} keyboardType="email-address" style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />

          {error ? <ErrorState label={error} /> : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          <Text style={[styles.helper, addressValid && styles.helperValid]}>
            {addressValid
              ? t('Address is ready to save.', 'చిరునామా సేవ్ చేయడానికి సిద్ధంగా ఉంది.')
              : t('Enter recipient, phone, address, city, state and pincode.', 'స్వీకర్త, ఫోన్, చిరునామా, పట్టణం, రాష్ట్రం మరియు పిన్‌కోడ్ నమోదు చేయండి.')}
          </Text>
          <AppButton loading={busy} disabled={busy || !addressValid} onPress={() => void save()}>
            {editing ? t('Update address', 'చిరునామా నవీకరించండి') : t('Add address', 'చిరునామా జోడించండి')}
          </AppButton>
          {editing ? (
            <AppButton mode="text" disabled={busy} onPress={cancelEdit}>
              {t('Cancel edit', 'మార్పు రద్దు చేయండి')}
            </AppButton>
          ) : null}
        </View>
      </AppCard>

      <Text variant="titleMedium" style={styles.listHeading}>{t('Saved addresses', 'సేవ్ చేసిన చిరునామాలు')}</Text>
      <TextInput mode="outlined" label={t('Search', 'వెతకండి')} value={search} onChangeText={setSearch} style={styles.field} outlineColor={colors.border} activeOutlineColor={colors.primary} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[{ id: 'default', label: t('Default', 'డిఫాల్ట్') }, { id: 'name', label: t('Name', 'పేరు') }, { id: 'city', label: t('City', 'పట్టణం') }]} onSelect={(value) => setSort(value as typeof sort)} />

      {shown.length === 0 ? (
        <EmptyState label={t('No addresses', 'చిరునామాలు లేవు')} />
      ) : (
        shown.map((item) => (
          <AppCard key={item.id} style={styles.card}>
            <View style={styles.cardContent}>
              <Text variant="titleMedium">{item.label || item.recipientName}</Text>
              <Text>{item.line1}, {item.city}, {item.state} {item.pincode}</Text>
              <View style={styles.row}>
                <AppButton mode="text" onPress={() => edit(item)}>{t('Edit', 'మార్చు')}</AppButton>
                {!item.isDefault ? <AppButton mode="text" onPress={async () => { await memberApi.defaultAddress(item.id); await load(); }}>{t('Make default', 'డిఫాల్ట్ చేయి')}</AppButton> : null}
                <AppButton mode="text" onPress={() => remove(item.id)}>{t('Remove', 'తీసివేయి')}</AppButton>
              </View>
            </View>
          </AppCard>
        ))
      )}
    </AppScreen>
  );
}

function MenuSelector({ label, value, options, onSelect }: { label: string; value: string; options: { id: string; label: string }[]; onSelect: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.id === value)?.label;
  return <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={<AppButton mode="outlined" accessibilityLabel={label} onPress={() => setVisible(true)}>{selected ? `${label}: ${selected}` : label}</AppButton>}>
    {options.map((option) => <Menu.Item key={option.id} title={option.label} onPress={() => { onSelect(option.id); setVisible(false); }} />)}
  </Menu>;
}

const styles = StyleSheet.create({
  backButton: { alignSelf: 'flex-start', marginTop: 0, marginBottom: spacing.xs },
  card: { marginTop: spacing.sm },
  cardContent: { padding: spacing.md },
  sectionTitle: { color: colors.ink, fontWeight: '600', marginBottom: spacing.xs },
  optionalHeading: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: spacing.md },
  listHeading: { color: colors.ink, fontWeight: '600', marginTop: spacing.lg, marginBottom: spacing.xs },
  field: { backgroundColor: colors.surface, marginTop: spacing.sm },
  splitRow: { flexDirection: 'row', gap: spacing.sm },
  splitField: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: spacing.sm },
  helper: { color: colors.muted, marginTop: spacing.md },
  helperValid: { color: colors.success },
  notice: { color: colors.success, marginTop: spacing.sm, fontWeight: '500' },
});
