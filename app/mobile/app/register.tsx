import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { TextInput } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { useI18n } from '../src/i18n/I18nContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { ErrorState } from '../src/components/ui/StateView';
import { routes } from '../src/constants/routes';
import { colors, spacing } from '../src/theme/tokens';

export default function Register() {
  const router = useRouter();
  const { register } = useAuth();
  const { t, language } = useI18n();
  const [name, setName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setError('');
    try {
      const result = await register(mobileNumber.trim(), password, name.trim(), language);
      router.push({ pathname: routes.otp, params: { mobileNumber: mobileNumber.trim(), devOtp: result.devOtp ?? '' } });
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  return (
    <AppScreen safeTop safeBottom>
      <View style={styles.card}>
        <ScreenHeader title={t('Create account', 'ఖాతా సృష్టించండి')} />
        <TextInput label={t('Name', 'పేరు')} value={name} onChangeText={setName} style={styles.field} />
        <TextInput label={t('Mobile number', 'మొబైల్ నంబర్')} value={mobileNumber} onChangeText={setMobileNumber} keyboardType="phone-pad" style={styles.field} />
        <TextInput label={t('Password (8+ characters)', 'పాస్‌వర్డ్ (8+ అక్షరాలు)')} value={password} onChangeText={setPassword} secureTextEntry style={styles.field} />
        {error ? <ErrorState label={error} /> : null}
        <AppButton loading={busy} disabled={busy} onPress={submit}>{t('Send verification code', 'ధృవీకరణ కోడ్ పంపండి')}</AppButton>
        <AppButton mode="text" onPress={() => router.push(routes.login)}>{t('Already registered?', 'ఇప్పటికే నమోదు అయ్యారా?')}</AppButton>
      </View>
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { maxWidth: 480, width: '100%', alignSelf: 'center' },
  field: { marginBottom: spacing.md, backgroundColor: colors.surface },
});
