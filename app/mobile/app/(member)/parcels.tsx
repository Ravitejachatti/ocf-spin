import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Checkbox, Menu, Text, TextInput } from 'react-native-paper';
import * as Location from 'expo-location';
import { Crop, CropDetail, domainApi, FarmLand, LandType } from '../../src/api/domain';
import { DISTRICTS_BY_STATE, INDIAN_STATES, MANDALS_BY_DISTRICT, VILLAGES_BY_MANDAL } from '../../src/data/indiaLocations';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState } from '../../src/components/ui/StateView';
import { colors, radius, spacing } from '../../src/theme/tokens';

type Details = Record<string, CropDetail>;
const OTHER_VALUE = '__other__';

function computeAcres(acres: string, cents: string, guntalu: string): number {
  const a = Number(acres) || 0;
  const c = Number(cents) || 0;
  const g = Number(guntalu) || 0;
  return Math.round(Math.max(0, a + c / 100 + g / 40) * 1000) / 1000;
}

function formatAcresCents(decimalAcres: number): { en: string; te: string } {
  const totalCents = Math.round(Math.max(0, decimalAcres || 0) * 100);
  const wholeAcres = Math.floor(totalCents / 100);
  const remCents = totalCents % 100;
  const en: string[] = [];
  const te: string[] = [];
  if (wholeAcres > 0 || remCents === 0) {
    en.push(`${wholeAcres} ${wholeAcres === 1 ? 'Acre' : 'Acres'}`);
    te.push(`${wholeAcres} ఎకరాలు`);
  }
  if (remCents > 0) {
    en.push(`${remCents} ${remCents === 1 ? 'Cent' : 'Cents'}`);
    te.push(`${remCents} సెంట్లు`);
  }
  return { en: en.join(' '), te: te.join(' ') };
}

export default function Parcels() {
  const { t } = useI18n();
  const [items, setItems] = useState<FarmLand[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [landType, setLandType] = useState<LandType>('MAGANI');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [mandal, setMandal] = useState('');
  const [village, setVillage] = useState('');
  const [customDistrict, setCustomDistrict] = useState(false);
  const [customMandal, setCustomMandal] = useState(false);
  const [customVillage, setCustomVillage] = useState(false);
  const [surveyNumber, setSurveyNumber] = useState('');
  const [surveyUnknown, setSurveyUnknown] = useState(false);
  const [acres, setAcres] = useState('');
  const [cents, setCents] = useState('');
  const [guntalu, setGuntalu] = useState('');
  const [crops, setCrops] = useState('');
  const [cropMaster, setCropMaster] = useState<Crop[]>([]);
  const [details, setDetails] = useState<Details>({});
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [search, setSearch] = useState('');

  const districts = DISTRICTS_BY_STATE[stateName] ?? [];
  const mandals = MANDALS_BY_DISTRICT[district] ?? [];
  const villages = VILLAGES_BY_MANDAL[mandal] ?? [];

  const totalAcres = useMemo(() => computeAcres(acres, cents, guntalu), [acres, cents, guntalu]);
  const formattedTotal = useMemo(() => formatAcresCents(totalAcres), [totalAcres]);
  const cropNames = useMemo(() => crops.split(',').map((v) => v.trim()).filter(Boolean), [crops]);
  const composedAddress = useMemo(
    () => [village, mandal, district, stateName].map((p) => p.trim()).filter(Boolean).join(', '),
    [village, mandal, district, stateName],
  );
  const parcelValid = label.trim().length >= 2 && composedAddress.length >= 5 && totalAcres > 0 && cropNames.length > 0;

  const load = async () => {
    try {
      setItems(await domainApi.farms());
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not load parcels.', 'భూములను లోడ్ చేయలేకపోయాము.'));
    }
  };

  useEffect(() => {
    let active = true;
    void Promise.all([domainApi.farms(), domainApi.crops().catch(() => [] as Crop[])])
      .then(([farmItems, masterItems]) => {
        if (!active) return;
        setItems(farmItems);
        setCropMaster(masterItems);
        setError('');
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : t('Could not load parcels.', 'భూములను లోడ్ చేయలేకపోయాము.'));
      });
    return () => {
      active = false;
    };
  }, [t]);

  const toggleCropChip = (name: string) => {
    const exists = cropNames.some((c) => c.toLowerCase() === name.toLowerCase());
    const next = exists
      ? cropNames.filter((c) => c.toLowerCase() !== name.toLowerCase())
      : [...cropNames, name];
    setCrops(next.join(', '));
  };

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setLandType('MAGANI');
    setStateName('');
    setDistrict('');
    setMandal('');
    setVillage('');
    setCustomDistrict(false);
    setCustomMandal(false);
    setCustomVillage(false);
    setSurveyNumber('');
    setSurveyUnknown(false);
    setAcres('');
    setCents('');
    setGuntalu('');
    setCrops('');
    setDetails({});
    setCoords(null);
    setShowForm(false);
  };

  const startEdit = (item: FarmLand) => {
    const totalCents = Math.round(Math.max(0, item.landSizeAcres || 0) * 100);
    setEditingId(item.id);
    setLabel(item.label);
    setLandType(item.landType ?? 'MAGANI');
    setStateName(item.state ?? '');
    setDistrict(item.district ?? '');
    setMandal(item.mandal ?? '');
    setVillage(item.village ?? '');
    setCustomDistrict(false);
    setCustomMandal(false);
    setCustomVillage(false);
    setSurveyNumber(item.surveyNumber ?? '');
    setSurveyUnknown(!!item.surveyNumberUnknown);
    setAcres(String(Math.floor(totalCents / 100) || ''));
    setCents(String(totalCents % 100 || ''));
    setGuntalu('');
    setCrops(item.primaryCrops.join(', '));
    setDetails(item.cropDetails ?? {});
    setCoords(item.latitude != null && item.longitude != null ? { latitude: item.latitude, longitude: item.longitude } : null);
    setShowForm(true);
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
    if (!parcelValid) {
      setError(t('Please fill land name, location, size, and at least one crop.', 'దయచేసి భూమి పేరు, స్థలం, పరిమాణం మరియు కనీసం ఒక పంట నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    setError('');
    const cropDetails = cropNames.flatMap((crop) => {
      const detail = details[crop.toLowerCase()];
      const variety = detail?.variety?.trim();
      if (!variety && !detail?.status) return [];
      return [{ crop, ...(variety ? { variety } : {}), ...(detail?.status ? { status: detail.status } : {}), ...(detail?.status && detail.date ? { date: detail.date } : {}) }];
    });
    try {
      const body = {
        label: label.trim(),
        address: composedAddress,
        landSizeAcres: totalAcres,
        primaryCrops: cropNames,
        landType,
        state: stateName || undefined,
        district: district || undefined,
        mandal: mandal || undefined,
        village: village || undefined,
        surveyNumber: surveyUnknown ? undefined : surveyNumber.trim() || undefined,
        surveyNumberUnknown: surveyUnknown,
        ...(cropDetails.length ? { cropDetails } : {}),
        ...(coords ? coords : {}),
      };
      if (editingId) await domainApi.updateFarm(editingId, body);
      else await domainApi.createFarm(body);
      resetForm();
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not save details.', 'వివరాలను భద్రపరచలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = (item: FarmLand) => {
    Alert.alert(
      t('Remove land?', 'భూమిని తీసివేయాలా?'),
      t('This land will be removed or hidden if cases depend on it.', 'కేసులు ఆధారపడి ఉంటే ఈ భూమి దాచబడుతుంది.'),
      [
        { text: t('Cancel', 'రద్దు'), style: 'cancel' },
        {
          text: t('Remove', 'తీసివేయి'),
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await domainApi.deleteFarm(item.id);
              if (selectedId === item.id) setSelectedId(null);
              await load();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : t('Could not remove land.', 'భూమిని తీసివేయలేకపోయాము.'));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const shownItems = items.filter((item) => {
    const q = search.trim().toLowerCase();
    return !q || [item.label, item.address, ...item.primaryCrops].some((v) => v.toLowerCase().includes(q));
  });
  const selectedItem = shownItems.find((i) => i.id === selectedId) ?? null;

  return (
    <AppScreen scroll safeTop>
      <ScreenHeader title={t('Please share your land details', 'మీ భూమి వివరాలు తెలియజేయండి')} />

      <AppButton onPress={() => (showForm ? resetForm() : setShowForm(true))}>
        {showForm
          ? t('Cancel', 'రద్దు')
          : items.length > 0
            ? t('+ Add another land', '+ మరొక భూమిని జోడించండి')
            : t('+ Add Land', '+ భూమిని జోడించండి')}
      </AppButton>

      {showForm ? (
        <AppCard style={styles.formCard}>
          <View style={styles.cardContent}>
            <TextInput label={t('Land name', 'భూమి పేరు')} value={label} onChangeText={setLabel} style={styles.field} />

            <Text style={styles.sectionLabel}>
              {t('What type of land are you cultivating?', 'మీరు సాగు చేస్తున్న భూమి ఏ రకం?')}
            </Text>
            <View style={styles.typeRow}>
              <Pressable
                style={[styles.typeTile, landType === 'MAGANI' && styles.typeTileSelected]}
                onPress={() => setLandType('MAGANI')}
              >
                <Text style={styles.typeText}>🌾 1. {t('Magani Bhoomi', 'మాగాణి భూమి')}</Text>
              </Pressable>
              <Pressable
                style={[styles.typeTile, landType === 'MERAKA' && styles.typeTileSelected]}
                onPress={() => setLandType('MERAKA')}
              >
                <Text style={styles.typeText}>🏜️ 2. {t('Meraka (Chalaka)', 'మెట్ట (చెలక)')}</Text>
              </Pressable>
            </View>

            <DropdownPicker
              label={t('State', 'రాష్ట్రం')}
              value={stateName}
              options={INDIAN_STATES}
              onSelect={(v) => {
                setStateName(v);
                setDistrict('');
                setMandal('');
                setVillage('');
                setCustomDistrict(false);
                setCustomMandal(false);
                setCustomVillage(false);
              }}
            />

            {districts.length > 0 && !customDistrict ? (
              <DropdownPicker
                label={t('District (Zila)', 'జిల్లా')}
                value={district}
                options={[...districts, OTHER_VALUE]}
                otherLabel={t('Other (type manually)', 'ఇతర (టైప్ చేయండి)')}
                onSelect={(v) => {
                  setMandal('');
                  setVillage('');
                  setCustomMandal(false);
                  setCustomVillage(false);
                  if (v === OTHER_VALUE) {
                    setCustomDistrict(true);
                    setDistrict('');
                  } else setDistrict(v);
                }}
              />
            ) : (
              <TextInput label={t('District (Zila)', 'జిల్లా')} value={district} onChangeText={setDistrict} style={styles.field} />
            )}

            {mandals.length > 0 && !customMandal ? (
              <DropdownPicker
                label={t('Mandal', 'మండలం')}
                value={mandal}
                options={[...mandals, OTHER_VALUE]}
                otherLabel={t('Other (type manually)', 'ఇతర (టైప్ చేయండి)')}
                onSelect={(v) => {
                  setVillage('');
                  setCustomVillage(false);
                  if (v === OTHER_VALUE) {
                    setCustomMandal(true);
                    setMandal('');
                  } else setMandal(v);
                }}
              />
            ) : (
              <TextInput label={t('Mandal', 'మండలం')} value={mandal} onChangeText={setMandal} style={styles.field} />
            )}

            {villages.length > 0 && !customVillage ? (
              <DropdownPicker
                label={t('Village (Gramam)', 'గ్రామం')}
                value={village}
                options={[...villages, OTHER_VALUE]}
                otherLabel={t('Other (type manually)', 'ఇతర (టైప్ చేయండి)')}
                onSelect={(v) => {
                  if (v === OTHER_VALUE) {
                    setCustomVillage(true);
                    setVillage('');
                  } else setVillage(v);
                }}
              />
            ) : (
              <TextInput label={t('Village (Gramam)', 'గ్రామం')} value={village} onChangeText={setVillage} style={styles.field} />
            )}

            <TextInput
              label={t('Survey Number', 'సర్వే నంబర్ నమోదు చేయండి')}
              value={surveyUnknown ? '' : surveyNumber}
              disabled={surveyUnknown}
              onChangeText={setSurveyNumber}
              style={styles.field}
            />
            <Pressable style={styles.checkRow} onPress={() => setSurveyUnknown((v) => !v)}>
              <Checkbox status={surveyUnknown ? 'checked' : 'unchecked'} onPress={() => setSurveyUnknown((v) => !v)} color={colors.primary} />
              <Text>{t("Don't know", 'తెలియదు')}</Text>
            </Pressable>
            <Text style={styles.hint}>
              {t(
                'Sharing these details makes it easier for us to inform you about Central and State Government schemes.',
                'పై వివరాలు తెలియజేయడం ద్వారా కేంద్ర మరియు రాష్ట్ర ప్రభుత్వాలు ప్రకటించే పథకాల యొక్క సమాచారం మీకు తెలియజేయడం మాకు సులభతరం అవుతుంది.',
              )}
            </Text>

            <View style={styles.sizeRow}>
              <TextInput label={t('Acres', 'ఎకరాలు')} value={acres} onChangeText={setAcres} keyboardType="decimal-pad" style={[styles.field, styles.sizeInput]} />
              <TextInput label={t('Cents', 'సెంట్లు')} value={cents} onChangeText={setCents} keyboardType="decimal-pad" style={[styles.field, styles.sizeInput]} />
              <TextInput label={t('Guntalu', 'గుంటలు')} value={guntalu} onChangeText={setGuntalu} keyboardType="decimal-pad" style={[styles.field, styles.sizeInput]} />
            </View>
            <View style={styles.totalBadge}>
              <Text style={styles.totalText}>
                {t('Total', 'మొత్తం')}: {formattedTotal.en} ({formattedTotal.te})
              </Text>
            </View>

            <Text style={styles.sectionLabel}>
              {t('Main crops — tap to select', 'ప్రధాన పంటలు — ఎంచుకోవడానికి తాకండి')}
            </Text>
            {cropMaster.length > 0 ? (
              <View style={styles.chipWrap}>
                {cropMaster.map((c) => {
                  const selected = cropNames.some((name) => name.toLowerCase() === c.name.toLowerCase());
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.cropChip, selected && styles.cropChipSelected]}
                      onPress={() => toggleCropChip(c.name)}
                    >
                      <Text style={[styles.cropChipText, selected && styles.cropChipTextSelected]}>
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <TextInput
              label={t('Or type other crops (comma separated)', 'లేదా ఇతర పంటలు టైప్ చేయండి (కామాతో)')}
              value={crops}
              onChangeText={setCrops}
              style={styles.field}
            />

            <AppButton mode="outlined" loading={locating} disabled={locating} onPress={captureLocation}>
              {t('Capture GPS location (optional)', 'GPS స్థానాన్ని క్యాప్చర్ చేయండి (ఐచ్ఛికం)')}
            </AppButton>
            {coords ? <Text style={styles.location}>{coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</Text> : null}
            {error ? <ErrorState label={error} /> : null}
            <AppButton loading={busy} disabled={busy || !parcelValid} onPress={() => void save()}>
              {t('Save Details', 'వివరాలను భద్రపరచండి')}
            </AppButton>
          </View>
        </AppCard>
      ) : null}

      {items.length > 1 ? (
        <TextInput label={t('Search lands', 'భూములను వెతకండి')} value={search} onChangeText={setSearch} style={styles.field} />
      ) : null}

      {shownItems.length === 0 ? (
        <EmptyState label={t('No land details added yet', 'ఇంకా భూమి వివరాలు జోడించబడలేదు')} />
      ) : (
        <View style={styles.iconGrid}>
          {shownItems.map((item) => {
            const active = selectedId === item.id;
            const size = formatAcresCents(item.landSizeAcres);
            const icon = item.landType === 'MAGANI' ? '🌾' : item.landType === 'MERAKA' ? '🏜️' : '📍';
            return (
              <Pressable
                key={item.id}
                style={[styles.gridTile, active && styles.gridTileSelected]}
                onPress={() => setSelectedId((curr) => (curr === item.id ? null : item.id))}
              >
                <Text style={styles.tileIcon}>{icon}</Text>
                <Text style={styles.tileName} numberOfLines={2}>{item.label}</Text>
                <Text style={styles.tileMeta}>{size.en}</Text>
                {item.landType ? (
                  <Text style={styles.tileBadge}>{item.landType === 'MAGANI' ? 'మాగాణి' : 'మెట్ట'}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}

      {selectedItem ? (
        <AppCard style={styles.card}>
          <View style={styles.cardContent}>
            <Text variant="titleMedium">
              {selectedItem.landType === 'MAGANI' ? '🌾 ' : selectedItem.landType === 'MERAKA' ? '🏜️ ' : '📍 '}
              {selectedItem.label}
            </Text>
            <Text style={styles.detailLine}>{selectedItem.address}</Text>
            <Text style={styles.detailLine}>
              {formatAcresCents(selectedItem.landSizeAcres).en} ({formatAcresCents(selectedItem.landSizeAcres).te})
            </Text>
            <Text style={styles.detailLine}>{selectedItem.primaryCrops.join(', ')}</Text>
            {selectedItem.surveyNumberUnknown || selectedItem.surveyNumber ? (
              <Text style={styles.detailLine}>
                {t('Survey No', 'సర్వే నం')}: {selectedItem.surveyNumberUnknown ? t("Don't know", 'తెలియదు') : selectedItem.surveyNumber}
              </Text>
            ) : null}
            <Text style={styles.hint}>
              {t('Added on', 'జోడించిన తేదీ')}:{' '}
              {new Date(selectedItem.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
            <View style={styles.actions}>
              <AppButton mode="text" onPress={() => startEdit(selectedItem)}>{t('Edit', 'మార్చు')}</AppButton>
              <AppButton mode="text" onPress={() => remove(selectedItem)}>{t('Remove', 'తీసివేయి')}</AppButton>
            </View>
          </View>
        </AppCard>
      ) : null}
    </AppScreen>
  );
}

function DropdownPicker({
  label,
  value,
  options,
  otherLabel,
  onSelect,
}: {
  label: string;
  value: string;
  options: string[];
  otherLabel?: string;
  onSelect: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Menu
      visible={visible}
      onDismiss={() => setVisible(false)}
      anchor={
        <AppButton mode="outlined" style={styles.pickerBtn} onPress={() => setVisible(true)}>
          {value ? `${label}: ${value}` : label}
        </AppButton>
      }
    >
      <ScrollView style={{ maxHeight: 280 }}>
        {options.map((opt) => (
          <Menu.Item
            key={opt}
            title={opt === OTHER_VALUE ? (otherLabel ?? 'Other') : opt}
            onPress={() => {
              onSelect(opt);
              setVisible(false);
            }}
          />
        ))}
      </ScrollView>
    </Menu>
  );
}

const styles = StyleSheet.create({
  formCard: { marginTop: spacing.md, marginBottom: spacing.md },
  card: { marginTop: spacing.md, marginBottom: spacing.lg },
  cardContent: { padding: spacing.md },
  field: { marginTop: spacing.sm, backgroundColor: colors.surface },
  sectionLabel: { marginTop: spacing.md, fontWeight: '600', color: colors.ink },
  typeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  typeTile: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  typeTileSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  typeText: { fontSize: 13, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  pickerBtn: { marginTop: spacing.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  hint: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: spacing.xs },
  sizeRow: { flexDirection: 'row', gap: spacing.xs },
  sizeInput: { flex: 1 },
  totalBadge: {
    marginTop: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.control,
    backgroundColor: colors.primarySoft,
  },
  totalText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  location: { color: colors.primary, marginTop: spacing.xs },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  gridTile: {
    width: '31%',
    minWidth: 96,
    padding: spacing.sm,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  gridTileSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primarySoft,
  },
  tileIcon: { fontSize: 28, marginBottom: 4 },
  tileName: { fontSize: 13, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  tileMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
  tileBadge: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  detailLine: { color: colors.ink, marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs, marginBottom: spacing.xs },
  cropChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cropChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  cropChipText: { fontSize: 12, color: colors.ink },
  cropChipTextSelected: { color: colors.primary, fontWeight: '600' },
});
