import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { Menu, Text, TextInput } from 'react-native-paper';
import * as Location from 'expo-location';
import { CropDetail, domainApi, FarmLand } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

type Details = Record<string, CropDetail>;

export default function Parcels() {
  const { t } = useI18n();
  const [items, setItems] = useState<FarmLand[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const [acres, setAcres] = useState('');
  const [crops, setCrops] = useState('');
  const [details, setDetails] = useState<Details>({});
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'name' | 'size'>('newest');
  const cropNames = useMemo(() => crops.split(',').map((value) => value.trim()).filter(Boolean), [crops]);
  const parcelValid = label.trim().length >= 2
    && address.trim().length >= 5
    && Number(acres) > 0
    && cropNames.length > 0;
  const load = async () => {
    try {
      setItems(await domainApi.farms());
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not load parcels.', 'పరసెలను లోడ్ చేయలేకపోయాము.'));
    }
  };

  useEffect(() => {
    void domainApi.farms()
      .then((farmItems) => {
        setItems(farmItems);
        setError('');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : t('Could not load parcels.', 'పరసెలను లోడ్ చేయలేకపోయాము.')));
  }, [t]);

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setAddress('');
    setAcres('');
    setCrops('');
    setDetails({});
    setCoords(null);
  };

  const startEdit = (item: FarmLand) => {
    setEditingId(item.id);
    setLabel(item.label);
    setAddress(item.address);
    setAcres(String(item.landSizeAcres));
    setCrops(item.primaryCrops.join(', '));
    setDetails(item.cropDetails ?? {});
    setCoords(item.latitude != null && item.longitude != null
      ? { latitude: item.latitude, longitude: item.longitude }
      : null);
  };

  const captureLocation = async () => {
    setLocating(true);
    setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError(t('Location permission is denied.', 'స్థాన అనుమతి నిరాకరించబడింది.'));
        return;
      }
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ latitude: location.coords.latitude, longitude: location.coords.longitude });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not capture location.', 'స్థానాన్ని క్యాప్చర్ చేయలేకపోయాము.'));
    } finally {
      setLocating(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError('');
    const primaryCrops = cropNames;
    const cropDetails = primaryCrops.flatMap((crop) => {
      const detail = details[crop.toLowerCase()];
      const variety = detail?.variety?.trim();
      if (!variety && !detail?.status) return [];
      return [{ crop, ...(variety ? { variety } : {}), ...(detail?.status ? { status: detail.status } : {}), ...(detail?.status && detail.date ? { date: detail.date } : {}) }];
    });
    try {
      const body = {
        label: label.trim(),
        address: address.trim(),
        landSizeAcres: Number(acres),
        primaryCrops,
        ...(cropDetails.length ? { cropDetails } : {}),
        ...(coords ? coords : {}),
      };
      if (editingId) await domainApi.updateFarm(editingId, body);
      else await domainApi.createFarm(body);
      resetForm();
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not save parcel.', 'పరసెలను సేవ్ చేయలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = (item: FarmLand) => {
    Alert.alert(t('Remove parcel?', 'పరసెలను తీసివేయాలా?'), t('This parcel will be removed or hidden if cases depend on it.', 'కేసులు ఆధారపడి ఉంటే ఈ పరసెలు దాచబడుతుంది.'), [
      { text: t('Cancel', 'రద్దు'), style: 'cancel' },
      {
        text: t('Remove', 'తీసివేయి'),
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await domainApi.deleteFarm(item.id);
            await load();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : t('Could not remove parcel.', 'పరసెలను తీసివేయలేకపోయాము.'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const setCropDetail = (crop: string, patch: Partial<CropDetail>) => {
    const key = crop.toLowerCase();
    setDetails((current) => ({ ...current, [key]: { ...current[key], ...patch } }));
  };

  return (
    <AppScreen safeTop>
    <Text style={styles.helper}>
      {parcelValid
        ? t('Parcel is ready to save.', 'పరసెలు సేవ్ చేయడానికి సిద్ధంగా ఉంది.')
        : t('Enter name, address, acres and at least one crop.', 'పేరు, చిరునామా, ఎకరాలు మరియు కనీసం ఒక పంట నమోదు చేయండి.')}
    </Text>
      <FlatList
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title={editingId ? t('Edit parcel', 'పరసెలు మార్చండి') : t('New parcel', 'కొత్త పరсел')} />
            <TextInput label={t('Name', 'పేరు')} value={label} onChangeText={setLabel} style={styles.field} />
            <TextInput label={t('Address', 'చిరునామా')} value={address} onChangeText={setAddress} style={styles.field} />
            <TextInput label={t('Acres', 'ఎకరాలు')} value={acres} onChangeText={setAcres} keyboardType="decimal-pad" style={styles.field} />
            <TextInput label={t('Crops, comma separated', 'పంటలు, కామాతో విడదీయండి')} value={crops} onChangeText={setCrops} style={styles.field} />
            <TextInput label={t('Search parcels', 'పరసెలను వెతకండి')} value={search} onChangeText={setSearch} style={styles.field} />
            <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[
              { id: 'newest', label: t('Newest', 'కొత్తవి') },
              { id: 'oldest', label: t('Oldest', 'పాతవి') },
              { id: 'name', label: t('Name', 'పేరు') },
              { id: 'size', label: t('Size', 'పరిమాణం') },
            ]} onSelect={(value) => setSort(value as typeof sort)} />
            {cropNames.map((crop) => {
              const detail = details[crop.toLowerCase()] ?? {};
              return (
                <AppCard key={crop.toLowerCase()} style={styles.detailCard}>
                  <View style={styles.cardContent}>
                    <Text variant="titleSmall">{crop}</Text>
                    <TextInput label={t('Variety (optional)', 'రకం (ఐచ్ఛికం)')} value={detail.variety ?? ''} onChangeText={(value) => setCropDetail(crop, { variety: value })} style={styles.field} />
                    <StatusMenu value={detail.status} onSelect={(status) => setCropDetail(crop, { status, date: status ? detail.date : undefined })} t={t} />
                    {detail.status ? <TextInput label={detail.status === 'PLANTED' ? t('Planted date (YYYY-MM-DD)', 'నాటిన తేదీ (YYYY-MM-DD)') : t('Planned date (YYYY-MM-DD)', 'ప్లాన్ తేదీ (YYYY-MM-DD)')} value={detail.date ?? ''} onChangeText={(value) => setCropDetail(crop, { date: value })} style={styles.field} /> : null}
                  </View>
                </AppCard>
              );
            })}
            <AppButton mode="outlined" loading={locating} disabled={locating} onPress={captureLocation}>{t('Capture parcel location', 'పరసెల స్థానాన్ని క్యాప్చర్ చేయండి')}</AppButton>
            {coords ? <Text style={styles.location}>{coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</Text> : null}
            {error ? <ErrorState label={error} /> : null}
            <AppButton loading={busy} disabled={busy || !label.trim() || address.trim().length < 5 || !acres || cropNames.length === 0} onPress={save}>
              {editingId ? t('Update parcel', 'పరసెలును నవీకరించండి') : t('Save parcel', 'పరసెలు సేవ్ చేయండి')}
            </AppButton>
            {editingId ? <AppButton mode="text" onPress={resetForm}>{t('Cancel edit', 'మార్పును రద్దు చేయండి')}</AppButton> : null}
          </View>
        }
        data={items.filter((item) => {
          const query = search.trim().toLowerCase();
          return !query || [item.label, item.address, ...item.primaryCrops].some((value) => value.toLowerCase().includes(query));
        }).sort((a, b) => sort === 'name' ? a.label.localeCompare(b.label) : sort === 'size' ? b.landSizeAcres - a.landSizeAcres : sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt))}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <AppCard style={styles.card}>
            <View style={styles.cardContent}>
              <Text variant="titleMedium">{item.label}</Text>
              <Text>{item.address}</Text>
              <Text>{item.landSizeAcres} {t('acres', 'ఎకరాలు')} · {item.primaryCrops.join(', ')}</Text>
              {item.latitude != null && item.longitude != null ? <Text style={styles.location}>{item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}</Text> : null}
              <View style={styles.actions}>
                <AppButton mode="text" onPress={() => startEdit(item)}>{t('Edit', 'మార్చు')}</AppButton>
                <AppButton mode="text" onPress={() => remove(item)}>{t('Remove', 'తీసివేయి')}</AppButton>
              </View>
            </View>
          </AppCard>
        )}
        ListEmptyComponent={<EmptyState label={t('No parcels yet', 'పరసెలు ఇంకా లేవు')} />}
      />
    </AppScreen>
  );
}

function StatusMenu({ value, onSelect, t }: { value?: 'PLANTED' | 'PLANNED'; onSelect: (status?: 'PLANTED' | 'PLANNED') => void; t: (english: string, telugu: string) => string }) {
  const [visible, setVisible] = useState(false);
  return (
    <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={
      <AppButton mode="outlined" onPress={() => setVisible(true)}>
        {value === 'PLANTED' ? t('Planted', 'నాటినది') : value === 'PLANNED' ? t('Planning', 'ప్లాన్ చేస్తున్నారు') : t('Crop status (optional)', 'పంట స్థితి (ఐచ్ఛికం)')}
      </AppButton>
    }>
      <Menu.Item title={t('No status', 'స్థితి లేదు')} onPress={() => { onSelect(undefined); setVisible(false); }} />
      <Menu.Item title={t('Planted', 'నాటినది')} onPress={() => { onSelect('PLANTED'); setVisible(false); }} />
      <Menu.Item title={t('Planning', 'ప్లాన్ చేస్తున్నారు')} onPress={() => { onSelect('PLANNED'); setVisible(false); }} />
    </Menu>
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
  header: { padding: spacing.lg },
  field: { marginTop: spacing.sm, backgroundColor: colors.surface },
  detailCard: { marginTop: spacing.sm },
  location: { color: colors.primary, marginTop: spacing.sm },
  card: { marginBottom: spacing.sm },
  cardContent: { padding: spacing.md },
  helper: { color: colors.muted, marginBottom: spacing.md },
  list: { paddingTop: spacing.md },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
});
