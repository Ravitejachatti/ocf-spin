import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { useI18n } from '../src/i18n/I18nContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { ErrorState } from '../src/components/ui/StateView';
import { colors, spacing } from '../src/theme/tokens';

export default function ResetPassword() {
  const { requestPasswordReset } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await requestPasswordReset(mobileNumber.trim());
      setSent(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not send request.', 'అభ్యర్థన పంపలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AppScreen safeTop safeBottom>
      <View style={styles.card}>
        <ScreenHeader title={t('Password help', 'పాస్‌వర్డ్ సహాయం')} />
        <Text style={styles.copy}>{t('This app does not reset passwords with an SMS code. We will notify the store administrators.', 'ఈ యాప్ SMS కోడ్‌తో పాస్‌వర్డ్ రీసెట్ చేయదు. మేము స్టోర్ అడ్మినిస్ట్రేటర్లకు తెలియజేస్తాము.')}</Text>
        <TextInput label={t('Mobile number', 'మొబైల్ నంబర్')} value={mobileNumber} onChangeText={setMobileNumber} keyboardType="phone-pad" style={styles.field} />
        {sent ? <Text style={styles.success}>{t('Request sent. Contact the store for a temporary password.', 'అభ్యర్థన పంపబడింది. తాత్కాలిక పాస్‌వర్డ్ కోసం స్టోర్‌ను సంప్రదించండి.')}</Text> : null}
        {error ? <ErrorState label={error} /> : null}
        <AppButton loading={busy} disabled={busy || mobileNumber.trim().length !== 10} onPress={submit}>{t('Notify administrator', 'అడ్మినిస్ట్రేటర్‌కు తెలియజేయండి')}</AppButton>
        <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
        </View>
      </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { maxWidth: 480, width: '100%', alignSelf: 'center' },
  copy: { marginBottom: spacing.md },
  field: { backgroundColor: colors.surface, marginBottom: spacing.md },
  success: { color: colors.success, marginBottom: spacing.md },
});
