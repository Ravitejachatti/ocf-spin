import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { TextInput } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { roleHomeRoute } from '../src/auth/roleGuard';
import { routes } from '../src/constants/routes';
import { useI18n } from '../src/i18n/I18nContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppCard } from '../src/components/ui/AppCard';
import { AppButton } from '../src/components/ui/AppButton';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { ErrorState } from '../src/components/ui/StateView';
import { colors, spacing } from '../src/theme/tokens';

export default function ChangePasswordScreen() {
  const { session, changePassword, logout } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSave = async () => {
    setError(null);
    if (!currentPassword || newPassword.length < 6) {
      setError(t('Enter current password and a new password (min 6 chars).', 'ప్రస్తుత పాస్‌వర్డ్ మరియు కొత్త పాస్‌వర్డ్ నమోదు చేయండి.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('New passwords do not match.', 'కొత్త పాస్‌వర్డ్‌లు సరిపోలలేదు.'));
      return;
    }
    setBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      if (session) router.replace(roleHomeRoute(session.role));
      else router.replace(routes.login);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to change password.', 'పాస్‌వర్డ్ మార్పు విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={t('Change password', 'పాస్‌వర్డ్ మార్చండి')}
        subtitle={
          session?.mustChangePassword
            ? t('You must set a personal password before continuing.', 'కొనసాగే ముందు కొత్త పాస్‌వర్డ్ సెట్ చేయండి.')
            : t('Update your staff account password.', 'మీ స్టాఫ్ ఖాతా పాస్‌వర్డ్‌ను అప్‌డేట్ చేయండి.')
        }
      />
      <AppCard>
        <TextInput
          label={t('Current / temporary password', 'ప్రస్తుత / తాత్కాలిక పాస్‌వర్డ్')}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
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
        <TextInput
          label={t('Confirm new password', 'కొత్త పాస్‌వర్డ్ నిర్ధారించండి')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          mode="outlined"
          style={styles.input}
        />
        {error ? <ErrorState label={error} /> : null}
        <AppButton onPress={onSave} loading={busy} disabled={busy}>
          {t('Save password', 'పాస్‌వర్డ్ సేవ్ చేయండి')}
        </AppButton>
        {session?.mustChangePassword ? (
          <AppButton
            mode="text"
            onPress={async () => {
              await logout();
              router.replace(routes.login);
            }}
          >
            {t('Sign out', 'సైన్ అవుట్')}
          </AppButton>
        ) : (
          <AppButton mode="text" onPress={() => router.back()}>
            {t('Cancel', 'రద్దు చేయండి')}
          </AppButton>
        )}
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { marginBottom: spacing.md, backgroundColor: colors.surface },
});
