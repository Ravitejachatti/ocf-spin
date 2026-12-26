import { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { expertApi } from '../../src/api/staff';
import type { ExpertProfileItem } from '../../src/api/domain';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../src/theme/tokens';

export default function ExpertCredentialsScreen() {
  const { logout } = useAuth();
  const { t, toggle, language } = useI18n();
  const router = useRouter();
  const [profile, setProfile] = useState<ExpertProfileItem | null>(null);
  const [qualification, setQualification] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const p = await expertApi.getMyCredentials();
      setProfile(p);
      setQualification(p.qualification ?? '');
      setLicenseNumber(p.licenseNumber ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load credentials.', 'వివరాలు లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const onSubmit = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await expertApi.submitCredentials({
        qualification: qualification.trim(),
        licenseNumber: licenseNumber.trim() || undefined,
      });
      setInfo(t('Credentials submitted for admin verification.', 'ధృవీకరణ కోసం పంపబడింది.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Submission failed.', 'సమర్పణ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader title={t('Expert account', 'నిపుణుల ఖాతా')} />
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}
      {profile ? (
        <AppCard>
          <Text style={styles.label}>{t('Credential status', 'ధృవీకరణ స్థితి')}</Text>
          <StatusBadge status={profile.credentialStatus} />
          <TextInput
            label={t('Qualification', 'అర్హత')}
            value={qualification}
            onChangeText={setQualification}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label={t('License number (optional)', 'లైసెన్స్ నంబర్ (ఐచ్ఛికం)')}
            value={licenseNumber}
            onChangeText={setLicenseNumber}
            mode="outlined"
            style={styles.input}
          />
          <AppButton onPress={onSubmit} loading={busy} disabled={busy || qualification.trim().length < 2}>
            {t('Submit credentials', 'వివరాలు సమర్పించండి')}
          </AppButton>
        </AppCard>
      ) : null}

      <AppCard>
        <AppButton mode="outlined" onPress={() => router.push(routes.changePassword)}>
          {t('Change password', 'పాస్‌వర్డ్ మార్చండి')}
        </AppButton>
        <AppButton mode="text" onPress={toggle}>
          {language === 'en' ? 'తెలుగులో చూడండి' : 'Switch to English'}
        </AppButton>
        <AppButton
          mode="text"
          textColor={colors.danger}
          onPress={async () => {
            await logout();
            router.replace(routes.login);
          }}
        >
          {t('Sign out', 'సైన్ అవుట్')}
        </AppButton>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 12 },
  input: { backgroundColor: colors.surface, marginTop: spacing.md },
  info: { color: colors.success, marginBottom: spacing.sm },
});
