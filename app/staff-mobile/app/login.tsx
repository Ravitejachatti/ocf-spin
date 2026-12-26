import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { roleHomeRoute } from '../src/auth/roleGuard';
import { routes } from '../src/constants/routes';
import { useI18n } from '../src/i18n/I18nContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { AppCard } from '../src/components/ui/AppCard';
import { ErrorState } from '../src/components/ui/StateView';
import { colors, spacing, typography } from '../src/theme/tokens';

export default function LoginScreen() {
  const { login } = useAuth();
  const { t, toggle, language } = useI18n();
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    const trimmed = mobileNumber.trim();
    if (!trimmed || !password) {
      setError(t('Enter mobile number and password.', 'మొబైల్ నంబర్ మరియు పాస్‌వర్డ్ నమోదు చేయండి.'));
      return;
    }
    setSubmitting(true);
    try {
      const result = await login(trimmed, password);
      if (result.mustChangePassword) {
        router.replace(routes.changePassword);
      } else {
        router.replace(roleHomeRoute(result.role));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Sign in failed.', 'సైన్ ఇన్ విఫలమైంది.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppScreen scroll safeTop safeBottom contentStyle={styles.center}>
      <View style={styles.brandBlock}>
        <Text style={styles.eyebrow}>{t('ORGANIC CARBON', 'ఆర్గానిక్ కార్బన్')}</Text>
        <Text variant="headlineMedium" style={styles.title}>
          {t('Staff & Partner Portal', 'స్టాఫ్ & పార్టనర్ పోర్టల్')}
        </Text>
        <Text style={styles.subtitle}>
          {t(
            'For Administrators, Moderators, Experts, Vendors, and Support Agents.',
            'అడ్మినిస్ట్రేటర్లు, మోడరేటర్లు, నిపుణులు, విక్రేతలు మరియు సపోర్ట్ ఏజెంట్ల కోసం.',
          )}
        </Text>
      </View>

      <AppCard>
        <TextInput
          label={t('Mobile number', 'మొబైల్ నంబర్')}
          value={mobileNumber}
          onChangeText={setMobileNumber}
          keyboardType="phone-pad"
          autoCapitalize="none"
          mode="outlined"
          style={styles.input}
        />
        <TextInput
          label={t('Password', 'పాస్‌వర్డ్')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={secure}
          mode="outlined"
          right={<TextInput.Icon icon={secure ? 'eye' : 'eye-off'} onPress={() => setSecure(!secure)} />}
          style={styles.input}
        />
        {error ? <ErrorState label={error} /> : null}
        <AppButton onPress={onSubmit} loading={submitting} disabled={submitting}>
          {t('Sign in', 'సైన్ ఇన్')}
        </AppButton>
        <AppButton mode="text" onPress={() => router.push(routes.resetPassword)}>
          {t('Forgot password?', 'పాస్‌వర్డ్ మర్చిపోయారా?')}
        </AppButton>
      </AppCard>

      <AppButton mode="text" onPress={toggle}>
        {language === 'en' ? 'తెలుగులో చూడండి' : 'Switch to English'}
      </AppButton>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center' },
  brandBlock: { marginBottom: spacing.xl },
  eyebrow: { color: colors.info, fontWeight: '700', fontSize: typography.label, letterSpacing: 1.2 },
  title: { color: colors.primary, marginTop: spacing.xs, fontWeight: '700' },
  subtitle: { color: colors.muted, marginTop: spacing.xs, fontSize: typography.body },
  input: { marginBottom: spacing.md, backgroundColor: colors.surface },
});
