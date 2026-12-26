import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import { isValidContactPhone, isValidUpiId } from '../../src/validation/upi';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminHariharaaSettingsScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [primaryUpiId, setPrimaryUpiId] = useState('');
  const [secondaryUpiId, setSecondaryUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [upiAid, setUpiAid] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [renewalWindowDays, setRenewalWindowDays] = useState('7');
  const [vendorProfileId, setVendorProfileId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const s = await adminApi.getSettings();
      setPrimaryUpiId(s.primaryUpiId ?? '');
      setSecondaryUpiId(s.secondaryUpiId ?? '');
      setPayeeName(s.payeeName ?? '');
      setUpiAid(s.upiAid ?? '');
      setContactPhone(s.contactPhone ?? '');
      setRenewalWindowDays(s.renewalWindowDays ? String(s.renewalWindowDays) : '7');
      setVendorProfileId(s.vendorProfileId ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load settings.', 'సెట్టింగ్స్ లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const onSave = async () => {
    setError(null);
    setInfo(null);
    if (!isValidUpiId(primaryUpiId)) {
      setError(t('Primary UPI ID must look like name@bank (e.g. shop@okaxis).', 'సరైన UPI ID నమోదు చేయండి (ఉదా: shop@okaxis).'));
      return;
    }
    if (secondaryUpiId.trim() && !isValidUpiId(secondaryUpiId)) {
      setError(t('Secondary UPI ID must look like name@bank.', 'సెకండరీ UPI ID సరైన రూపంలో ఉండాలి.'));
      return;
    }
    if (!isValidContactPhone(contactPhone)) {
      setError(t('Phone can only contain digits, spaces, + and - (7–20 chars).', 'సరైన ఫోన్ నంబర్ నమోదు చేయండి.'));
      return;
    }
    const renewal = Number(renewalWindowDays);
    if (!Number.isInteger(renewal) || renewal < 3 || renewal > 60) {
      setError(t('Renewal window must be between 3 and 60 days.', 'రిన్యూవల్ విండో 3 నుండి 60 రోజుల మధ్య ఉండాలి.'));
      return;
    }

    setBusy(true);
    try {
      await adminApi.updateSettings({
        primaryUpiId: primaryUpiId.trim(),
        secondaryUpiId: secondaryUpiId.trim(),
        payeeName: payeeName.trim() || undefined,
        upiAid: upiAid.trim(),
        contactPhone: contactPhone.trim(),
        renewalWindowDays: renewal,
        vendorProfileId: vendorProfileId.trim(),
      });
      setInfo(t('UPI & store settings saved.', 'UPI & స్టోర్ సెట్టింగ్స్ సేవ్ అయ్యాయి.'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to save settings.', 'సేవ్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Hariharaa UPI settings', 'హరిహరా UPI సెట్టింగ్స్')}
        subtitle={t('Used for all membership and order UPI payments.', 'సభ్యత్వం & ఆర్డర్ UPI చెల్లింపుల కోసం.')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {loading ? <LoadingState label={t('Loading settings...', 'లోడ్ అవుతోంది...')} /> : null}
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}

      <AppCard>
        <TextInput
          label={t('Primary UPI ID *', 'ప్రధాన UPI ID *')}
          value={primaryUpiId}
          onChangeText={setPrimaryUpiId}
          placeholder="shop@okaxis"
          autoCapitalize="none"
          mode="outlined"
          style={styles.input}
        />
        <TextInput
          label={t('Secondary UPI ID (optional)', 'సెకండరీ UPI ID')}
          value={secondaryUpiId}
          onChangeText={setSecondaryUpiId}
          autoCapitalize="none"
          mode="outlined"
          style={styles.input}
        />
        <TextInput
          label={t('Payee name', 'పేయీ పేరు')}
          value={payeeName}
          onChangeText={setPayeeName}
          mode="outlined"
          style={styles.input}
        />
        <TextInput
          label={t('Google Pay Merchant AID (optional)', 'Google Pay Merchant AID')}
          value={upiAid}
          onChangeText={setUpiAid}
          autoCapitalize="none"
          mode="outlined"
          style={styles.input}
        />
        <TextInput
          label={t('Store contact phone', 'స్టోర్ ఫోన్ నంబర్')}
          value={contactPhone}
          onChangeText={setContactPhone}
          keyboardType="phone-pad"
          mode="outlined"
          style={styles.input}
        />
        <TextInput
          label={t('Renewal window (days, 3–60)', 'రిన్యూవల్ విండో (3–60 రోజులు)')}
          value={renewalWindowDays}
          onChangeText={setRenewalWindowDays}
          keyboardType="number-pad"
          mode="outlined"
          style={styles.input}
        />
        <TextInput
          label={t('Catalog Vendor Profile ID (optional)', 'వెండార్ ప్రొఫైల్ ID')}
          value={vendorProfileId}
          onChangeText={setVendorProfileId}
          autoCapitalize="none"
          mode="outlined"
          style={styles.input}
        />
        <AppButton onPress={() => { void onSave(); }} loading={busy} disabled={busy}>
          {t('Save settings', 'సెట్టింగ్స్ సేవ్ చేయి')}
        </AppButton>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  info: { color: colors.success, marginBottom: spacing.sm },
});
