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

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useI18n();
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setError('');
    try {
      const result = await login(mobileNumber.trim(), password);
      if (result.role !== 'MEMBER') router.replace(routes.staff);
      else if (result.mustChangePassword) router.replace(routes.changePassword);
      else router.replace(routes.member);
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  return (
    <AppScreen safeTop safeBottom>
      <View style={styles.card}>
        <ScreenHeader title={t('Sign in', 'సైన్ ఇన్')} />
        <TextInput label={t('Mobile number', 'మొబైల్ నంబర్')} value={mobileNumber} onChangeText={setMobileNumber} keyboardType="phone-pad" style={styles.field} />
        <TextInput label={t('Password', 'పాస్‌వర్డ్')} value={password} onChangeText={setPassword} secureTextEntry style={styles.field} />
        {error ? <ErrorState label={error} /> : null}
        <AppButton loading={busy} disabled={busy} onPress={submit}>{t('Continue', 'కొనసాగించండి')}</AppButton>
        <AppButton mode="text" onPress={() => router.push(routes.resetPassword)}>{t('Password reset help', 'పాస్‌వర్డ్ రీసెట్ సహాయం')}</AppButton>
        <AppButton mode="text" onPress={() => router.push(routes.register)}>{t('Create account', 'ఖాతా సృష్టించండి')}</AppButton>
      </View>
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { maxWidth: 480, width: '100%', alignSelf: 'center' },
  field: { marginBottom: spacing.md, backgroundColor: colors.surface },
});
