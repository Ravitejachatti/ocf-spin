import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { useAuth } from '../../src/auth/AuthContext';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function ChangePassword() {
  const { changePassword } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const submit = async () => {
    setError('');
    try { await changePassword(currentPassword, newPassword); setSuccess(true); }
    catch (e: any) { setError(e.message); }
  };
  return (
    <AppScreen safeTop>
      <ScreenHeader title={t('Change password', 'పాస్‌వర్డ్ మార్చండి')} />
      <TextInput label={t('Current password', 'ప్రస్తుత పాస్‌వర్డ్')} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry style={styles.field} />
      <TextInput label={t('New password', 'కొత్త పాస్‌వర్డ్')} value={newPassword} onChangeText={setNewPassword} secureTextEntry style={styles.field} />
      {error ? <ErrorState label={error} /> : null}
      {success ? <Text style={styles.success}>{t('Password changed.', 'పాస్‌వర్డ్ మార్చబడింది.')}</Text> : null}
      <AppButton onPress={submit}>{t('Save', 'సేవ్ చేయండి')}</AppButton>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  field: { marginBottom: spacing.md, backgroundColor: colors.surface },
  success: { color: colors.success, marginBottom: spacing.sm },
});
