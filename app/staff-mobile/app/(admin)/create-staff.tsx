import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type { StaffRole } from '../../src/auth/roleGuard';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminCreateStaffScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [name, setName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('EXPERT');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const onCreate = async () => {
    setError(null);
    setInfo(null);
    if (name.trim().length < 2 || !mobileNumber.trim() || temporaryPassword.length < 8) {
      setError(t('Enter name, mobile number, and temporary password (min 8 chars).', 'పేరు, మొబైల్ నంబర్ మరియు కనీసం 8 అక్షరాల పాస్‌వర్డ్ నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    try {
      const created = await adminApi.createStaff({
        name: name.trim(),
        mobileNumber: mobileNumber.trim(),
        temporaryPassword,
        role,
      });
      setInfo(t(`Created ${created.role} account for ${created.name}.`, `${created.name} కోసం ${created.role} ఖాతా సృష్టించబడింది.`));
      setName('');
      setMobileNumber('');
      setTemporaryPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to create staff user.', 'స్టాఫ్ ఖాతా సృష్టి విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={t('Create staff account', 'కొత్త స్టాఫ్ ఖాతా')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}

      <AppCard>
        <Text style={styles.label}>{t('Role', 'పాత్ర')}</Text>
        <FilterChips
          value={role}
          onChange={(v) => setRole(v as StaffRole)}
          options={[
            { value: 'EXPERT', label: 'Expert' },
            { value: 'MODERATOR', label: 'Moderator' },
            { value: 'VENDOR', label: 'Vendor' },
            { value: 'SUPPORT_AGENT', label: 'Support' },
            { value: 'ADMINISTRATOR', label: 'Admin' },
          ]}
        />
        <TextInput label={t('Full name', 'పూర్తి పేరు')} value={name} onChangeText={setName} mode="outlined" style={styles.input} />
        <TextInput label={t('Mobile number', 'మొబైల్ నంబర్')} value={mobileNumber} onChangeText={setMobileNumber} keyboardType="phone-pad" mode="outlined" style={styles.input} />
        <TextInput label={t('Temporary password (min 8 chars)', 'తాత్కాలిక పాస్‌వర్డ్')} value={temporaryPassword} onChangeText={setTemporaryPassword} secureTextEntry mode="outlined" style={styles.input} />
        <AppButton onPress={() => { void onCreate(); }} loading={busy} disabled={busy}>
          {t('Create account', 'ఖాతా సృష్టించు')}
        </AppButton>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 12, marginBottom: spacing.xs },
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  info: { color: colors.success, marginBottom: spacing.sm },
});
