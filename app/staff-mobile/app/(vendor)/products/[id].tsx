import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Switch, Text, TextInput } from 'react-native-paper';
import { configApi, vendorApi } from '../../../src/api/staff';
import type { ProductCategoryItem, StockMovementItem } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { EvidenceGallery } from '../../../src/components/ui/EvidenceGallery';
import { FilterChips } from '../../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { colors, spacing } from '../../../src/theme/tokens';

export default function VendorProductEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { t } = useI18n();
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('per kg');
  const [stock, setStock] = useState('0');
  const [lowStockAt, setLowStockAt] = useState('');
  const [requiresBookingDetails, setRequiresBookingDetails] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [categories, setCategories] = useState<ProductCategoryItem[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [movements, setMovements] = useState<StockMovementItem[]>([]);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const cats = await configApi.listProductCategories().catch(() => []);
      setCategories(cats.filter((c) => c.isActive !== false));
      if (isNew || !id) return;
      const [p, hist] = await Promise.all([
        vendorApi.getProduct(id),
        vendorApi.listStockMovements(id).catch(() => ({ stockQuantity: 0, movements: [] })),
      ]);
      setName(p.name);
      setDescription(p.description);
      setPrice(String(p.price));
      setUnit(p.unit);
      setStock(String(p.stockQuantity));
      setLowStockAt(p.lowStockAt != null ? String(p.lowStockAt) : '');
      setRequiresBookingDetails(!!p.requiresBookingDetails);
      setCategoryId(p.categoryId ?? '');
      setIsActive(p.isActive);
      setImageUrls(p.imageUrls ?? []);
      setMovements(hist.movements ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load product.', 'ఉత్పత్తి లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
    }
  }, [id, isNew, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const onSave = async () => {
    setError(null);
    setInfo(null);
    const numPrice = Number(price);
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError(t('Enter a valid price greater than 0.', '0 కంటే ఎక్కువ ధర నమోదు చేయండి.'));
      return;
    }
    if (lowStockAt.trim() !== '') {
      const threshold = Number(lowStockAt);
      if (!Number.isInteger(threshold) || threshold < 0) {
        setError(t('Low stock threshold must be a non-negative whole number.', 'తక్కువ స్టాక్ సంఖ్య 0 లేదా అంతకంటే ఎక్కువ పూర్ణ సంఖ్య ఉండాలి.'));
        return;
      }
    }
    setBusy(true);
    try {
      if (isNew) {
        await vendorApi.createProduct({
          name: name.trim(),
          description: description.trim(),
          price: numPrice,
          unit: unit.trim(),
          stockQuantity: Number(stock) || 0,
          categoryId: categoryId || undefined,
          lowStockAt: lowStockAt.trim() === '' ? undefined : Number(lowStockAt),
          requiresBookingDetails,
        });
        router.back();
      } else if (id) {
        await vendorApi.updateProduct(id, {
          name: name.trim(),
          description: description.trim(),
          price: numPrice,
          unit: unit.trim(),
          categoryId: categoryId || undefined,
          isActive,
          lowStockAt: lowStockAt.trim() === '' ? null : Number(lowStockAt),
          requiresBookingDetails,
        });
        setInfo(t('Product saved.', 'ఉత్పత్తి సేవ్ అయింది.'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Save failed.', 'సేవ్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const onAdjustStock = async (mode: 'ADD' | 'REDUCE' | 'SET') => {
    if (!id || isNew) return;
    const qty = Number(adjustQty);
    if (!Number.isInteger(qty) || (mode === 'SET' ? qty < 0 : qty <= 0)) {
      setError(t(mode === 'SET' ? 'Enter a valid non-negative count.' : 'Enter a valid positive integer quantity.', 'సరైన సంఖ్య నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const updated = await vendorApi.adjustStock(id, {
        mode,
        quantity: qty,
        reason: adjustReason.trim() || undefined,
      });
      setStock(String(updated.stockQuantity));
      setAdjustQty('');
      setAdjustReason('');
      setInfo(t('Stock updated.', 'స్టాక్ అప్‌డేట్ అయింది.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Stock update failed.', 'స్టాక్ అప్‌డేట్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const onPickAndUploadImage = async () => {
    if (!id || isNew) return;
    setError(null);
    setInfo(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t('Photo library permission is required.', 'ఫోటో లైబ్రరీ అనుమతి అవసరం.'));
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    setBusy(true);
    try {
      const updated = await vendorApi.uploadProductImage(
        id,
        asset.uri,
        asset.fileName ?? `product-${Date.now()}.jpg`,
        asset.mimeType ?? 'image/jpeg',
      );
      setImageUrls(updated.imageUrls ?? []);
      setInfo(t('Product image uploaded.', 'ఉత్పత్తి ఫోటో అప్‌లోడ్ అయింది.'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Image upload failed.', 'ఫోటో అప్‌లోడ్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /></AppScreen>;

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={isNew ? t('Add product', 'ఉత్పత్తి జోడించు') : t('Edit product', 'ఉత్పత్తి సవరణ')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}
      <AppCard>
        <TextInput label={t('Product name', 'పేరు')} value={name} onChangeText={setName} mode="outlined" style={styles.input} />
        <TextInput label={t('Description (min 10 chars)', 'వివరణ')} value={description} onChangeText={setDescription} multiline mode="outlined" style={styles.input} />
        <TextInput label={t('Price (₹)', 'ధర (₹)')} value={price} onChangeText={setPrice} keyboardType="decimal-pad" mode="outlined" style={styles.input} />
        <TextInput label={t('Unit (e.g. per kg)', 'యూనిట్')} value={unit} onChangeText={setUnit} mode="outlined" style={styles.input} />
        <TextInput
          label={t('Low stock warning threshold (default 5)', 'తక్కువ స్టాక్ హెచ్చరిక సంఖ్య (డిఫాల్ట్ 5)')}
          value={lowStockAt}
          onChangeText={setLowStockAt}
          keyboardType="number-pad"
          mode="outlined"
          style={styles.input}
        />
        <View style={styles.switchRow}>
          <Text style={styles.stockLine}>{t('Requires booking details (e.g. field visit)', 'బుకింగ్ వివరాలు అవసరం')}</Text>
          <Switch value={requiresBookingDetails} onValueChange={setRequiresBookingDetails} />
        </View>
        {categories.length > 0 ? (
          <>
            <Text style={styles.label}>{t('Category', 'వర్గం')}</Text>
            <FilterChips
              value={categoryId}
              onChange={setCategoryId}
              options={[{ value: '', label: t('None', 'ఏదీ లేదు') }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
            />
          </>
        ) : null}
        {!isNew ? (
          <View style={styles.switchRow}>
            <Text style={styles.stockLine}>{t('Visible in shop (active)', 'దుకాణంలో కనిపించు (యాక్టివ్)')}</Text>
            <Switch value={isActive} onValueChange={setIsActive} />
          </View>
        ) : null}
        {isNew ? (
          <TextInput label={t('Opening stock', 'ప్రారంభ స్టాక్')} value={stock} onChangeText={setStock} keyboardType="number-pad" mode="outlined" style={styles.input} />
        ) : (
          <Text style={styles.stockLine}>{t('Current stock:', 'ప్రస్తుత స్టాక్:')} {stock}</Text>
        )}
        <AppButton onPress={onSave} loading={busy} disabled={busy}>
          {isNew ? t('Create product', 'సృష్టించు') : t('Save changes', 'మార్పులు సేవ్ చేయి')}
        </AppButton>
      </AppCard>

      {!isNew ? (
        <>
          <AppCard>
            <Text style={styles.section}>{t('Product images', 'ఉత్పత్తి ఫోటోలు')}</Text>
            <EvidenceGallery urls={imageUrls} title={t('Uploaded photos', 'అప్‌లోడ్ చేసిన ఫోటోలు')} />
            <AppButton mode="outlined" disabled={busy} loading={busy} onPress={onPickAndUploadImage}>
              {t('Upload product photo', 'ఉత్పత్తి ఫోటో అప్‌లోడ్ చేయండి')}
            </AppButton>
          </AppCard>

          <AppCard>
            <Text style={styles.section}>{t('Quick stock adjustment', 'స్టాక్ మార్పు')}</Text>
            <TextInput label={t('Quantity', 'పరిమాణం')} value={adjustQty} onChangeText={setAdjustQty} keyboardType="number-pad" mode="outlined" style={styles.input} />
            <TextInput label={t('Reason (optional)', 'కారణం')} value={adjustReason} onChangeText={setAdjustReason} mode="outlined" style={styles.input} />
            <AppButton mode="outlined" disabled={busy} onPress={() => onAdjustStock('ADD')}>
              {t('+ Add stock', '+ స్టాక్ జోడించు')}
            </AppButton>
            <AppButton mode="outlined" textColor={colors.danger} disabled={busy} onPress={() => onAdjustStock('REDUCE')}>
              {t('- Reduce stock', '- స్టాక్ తగ్గించు')}
            </AppButton>
            <AppButton mode="contained-tonal" disabled={busy} onPress={() => onAdjustStock('SET')}>
              {t('Set exact count (stock-take)', 'ఖచ్చితమైన సంఖ్య సెట్ చేయి')}
            </AppButton>
          </AppCard>

          {movements.length > 0 ? (
            <AppCard>
              <Text style={styles.section}>{t('Stock history', 'స్టాక్ చరిత్ర')}</Text>
              {movements.slice(0, 15).map((m) => (
                <View key={m.id} style={styles.moveRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.moveType}>{m.type} ({m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}) → {m.balanceAfter}</Text>
                    {m.reason ? <Text style={styles.moveMeta}>{m.reason}</Text> : null}
                    <Text style={styles.moveMeta}>{m.actorName ? `${m.actorName} · ` : ''}{new Date(m.createdAt).toLocaleString()}</Text>
                  </View>
                </View>
              ))}
            </AppCard>
          ) : null}
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  info: { color: colors.success, marginBottom: spacing.sm },
  stockLine: { fontWeight: '700', color: colors.primaryDark, marginVertical: spacing.sm },
  label: { color: colors.muted, fontSize: 12, marginBottom: spacing.xs },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  moveRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  moveType: { fontWeight: '600', color: colors.ink, fontSize: 13 },
  moveMeta: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
