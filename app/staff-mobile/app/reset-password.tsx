import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { routes } from '../src/constants/routes';
import { useI18n } from '../src/i18n/I18nContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppCard } from '../src/components/ui/AppCard';
import { AppButton } from '../src/components/ui/AppButton';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { ErrorState } from '../src/components/ui/StateView';
import { colors, spacing } from '../src/theme/tokens';

export default function ResetPasswordScreen() {
  const { requestPasswordReset, resetPasswordWithOtp } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [mobileNumber, setMobileNumber] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const onRequest = async () => {
    setError(null);
    setInfo(null);
    if (!mobileNumber.trim()) {
      setError(t('Enter your mobile number.', 'మీ మొబైల్ నంబర్ నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    try {
      await requestPasswordReset(mobileNumber.trim());
      setInfo(
        t(
          'Request sent to Administrators. Contact an Administrator to receive a temporary password.',
          'అడ్మినిస్ట్రేటర్‌కు అభ్యర్థన పంపబడింది. తాత్కాలిక పాస్‌వర్డ్ కోసం అడ్మినిస్ట్రేటర్‌ను సంప్రదించండి.',
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to request OTP.', 'OTP అభ్యర్థన విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const onReset = async () => {
    setError(null);
    if (!code.trim() || newPassword.length < 8) {
      setError(t('Enter reset token and a new password (min 8 chars).', 'రీసెట్ టోకెన్ మరియు కొత్త పాస్‌వర్డ్ (కనీసం 8 అక్షరాలు) నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    try {
      await resetPasswordWithOtp(mobileNumber.trim(), code.trim(), newPassword);
      router.replace(routes.login);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to reset password.', 'పాస్‌వర్డ్ రీసెట్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={t('Reset password', 'పాస్‌వర్డ్ రీసెట్')}
        subtitle={t('Verify via OTP to set a new password.', 'కొత్త పాస్‌వర్డ్ కోసం OTP ద్వారా ధృవీకరించండి.')}
      />
      <AppCard>
        <TextInput
          label={t('Mobile number', 'మొబైల్ నంబర్')}
          value={mobileNumber}
          onChangeText={setMobileNumber}
          keyboardType="phone-pad"
          mode="outlined"
          disabled={step === 'verify'}
          style={styles.input}
        />
        {step === 'verify' ? (
          <>
            <TextInput
              label={t('OTP code', 'OTP కోడ్')}
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label={t('New password', 'కొత్త పాస్‌వర్డ్')}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              mode="outlined"
              style={styles.input}
            />
          </>
        ) : null}
        {info ? <Text style={styles.info}>{info}</Text> : null}
        {error ? <ErrorState label={error} /> : null}
        <AppButton onPress={step === 'request' ? onRequest : onReset} loading={busy} disabled={busy}>
          {step === 'request' ? t('Request OTP', 'OTP అడగండి') : t('Set new password', 'కొత్త పాస్‌వర్డ్ సెట్ చేయండి')}
        </AppButton>
        <AppButton mode="text" onPress={() => router.back()}>
          {t('Back to sign in', 'తిరిగి వెళ్ళండి')}
        </AppButton>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { marginBottom: spacing.md, backgroundColor: colors.surface },
  info: { color: colors.success, marginBottom: spacing.sm },
});
