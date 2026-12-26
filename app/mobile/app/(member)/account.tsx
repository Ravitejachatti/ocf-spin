import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Switch, Text, TextInput } from 'react-native-paper';
import { AccountUser, domainApi } from '../../src/api/domain';
import { useAuth } from '../../src/auth/AuthContext';
import { useI18n } from '../../src/i18n/I18nContext';
import { routes } from '../../src/constants/routes';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function Account() {
  const { logout } = useAuth();
  const { t, toggle } = useI18n();
  const router = useRouter();
  const [me, setMe] = useState<AccountUser | null>(null);
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    domainApi.me()
      .then((user) => {
        setMe(user);
        setAddress(user.postalAddress ?? '');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load account.'));
  }, []);

  const saveAddress = async () => {
    setBusy(true);
    setError('');
    try {
      const updated = await domainApi.updatePostalAddress(address.trim());
      setMe(updated);
      setAddress(updated.postalAddress ?? '');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not save address.', 'చిరునామాను సేవ్ చేయలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };

  const changeWhatsApp = async (value: boolean) => {
    setBusy(true);
    setError('');
    try {
      setMe(await domainApi.updatePreferences(value));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not update WhatsApp settings.', 'WhatsApp సెట్టింగులను నవీకరించలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen scroll safeTop>
      <ScreenHeader title={t('Account', 'ఖాతా')} />
      {me ? (
        <AppCard><View style={styles.cardContent}>
          <Text variant="titleMedium">{me.name}</Text>
          <Text>{me.mobileNumber}</Text>
          {me.userCode ? <Text>{me.userCode}</Text> : null}
        </View></AppCard>
      ) : null}
      <AppButton mode="outlined" onPress={toggle}>{t('Switch language', 'భాష మార్చండి')}</AppButton>
      <Text variant="titleMedium" style={styles.section}>{t('Postal address', 'తపాలా చిరునామా')}</Text>
      <TextInput
        label={t('Full postal address', 'పూర్తి తపాలా చిరునామా')}
        value={address}
        onChangeText={setAddress}
        multiline
        numberOfLines={3}
        maxLength={500}
        style={styles.field}
      />
      <AppButton loading={busy} disabled={busy} onPress={saveAddress}>
        {t('Save address', 'చిరునామా సేవ్ చేయండి')}
      </AppButton>
      {me?.whatsappAvailable ? (
        <AppCard><View style={styles.cardContent}>
          <Text variant="titleMedium">{t('WhatsApp updates', 'WhatsApp అప్‌డేట్‌లు')}</Text>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>{t('Send order, payment and membership updates on WhatsApp', 'WhatsAppలో ఆర్డర్, చెల్లింపు మరియు సభ్యత్వ అప్‌డేట్‌లను పంపండి')}</Text>
            <Switch accessibilityLabel={t('WhatsApp updates', 'WhatsApp అప్‌డేట్‌లు')} value={!!me.whatsappOptIn} disabled={busy} onValueChange={changeWhatsApp} />
          </View>
          <Text style={styles.hint}>{me.mobileNumber}</Text>
        </View></AppCard>
      ) : null}
      {error ? <ErrorState label={error} /> : null}
      <AppButton mode="outlined" onPress={() => router.push(routes.changePassword)}>{t('Change password', 'పాస్‌వర్డ్ మార్చండి')}</AppButton>
      <AppButton onPress={async () => { await logout(); router.replace(routes.landing); }}>{t('Sign out', 'సైన్ అవుట్')}</AppButton>
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  section: { color: colors.primary, marginTop: spacing.lg, marginBottom: spacing.sm },
  cardContent: { padding: spacing.md },
  field: { backgroundColor: colors.surface },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  switchLabel: { flex: 1 },
  hint: { color: colors.muted, marginTop: spacing.sm },
});
