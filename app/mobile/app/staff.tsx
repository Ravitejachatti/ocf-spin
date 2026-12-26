import { useState } from 'react';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { useI18n } from '../src/i18n/I18nContext';
import { API_BASE_URL } from '../src/api/client';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { ErrorState } from '../src/components/ui/StateView';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { routes } from '../src/constants/routes';
import { spacing } from '../src/theme/tokens';

export default function Staff() {
  const { session, logout } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const webUrl =
    process.env.EXPO_PUBLIC_WEB_URL ??
    API_BASE_URL.replace(/\/api\/v1\/?$/, '/');

  const openStaffApp = async () => {
    setError(null);
    try {
      const supported = await Linking.canOpenURL('organic-carbon-staff://');
      if (!supported) {
        setError(t('Staff app is not installed on this device. Use the web portal below.', 'ఈ ఫోన్‌లో స్టాఫ్ యాప్ ఇన్‌స్టాల్ చేయలేదు. వెబ్ పోర్టల్ ఉపయోగించండి.'));
        return;
      }
      await Linking.openURL('organic-carbon-staff://');
    } catch {
      setError(t('Could not open the Staff app. Use the web portal below.', 'స్టాఫ్ యాప్ తెరవలేకపోయాము. వెబ్ పోర్టల్ ఉపయోగించండి.'));
    }
  };

  return (
    <AppScreen safeTop safeBottom>
      <ScreenHeader title={t('Staff app required', 'స్టాఫ్ యాప్ అవసరం')} />
      <Text style={styles.copy}>
        {t(
          'This mobile app is for members only. Open the Organic Carbon Staff app or use the role-protected web portal.',
          'ఈ మొబైల్ యాప్ సభ్యుల కోసం మాత్రమే. ఆర్గానిక్ కార్బన్ స్టాఫ్ యాప్ లేదా వెబ్ పోర్టల్ ఉపయోగించండి.',
        )}
      </Text>
      <Text style={styles.role}>{t('Role', 'పాత్ర')}: {session?.role ?? '-'}</Text>
      {error ? <ErrorState label={error} /> : null}
      <AppButton onPress={() => { void openStaffApp(); }}>{t('Open Staff app', 'స్టాఫ్ యాప్ తెరవండి')}</AppButton>
      <AppButton mode="outlined" onPress={() => { void Linking.openURL(webUrl); }}>{t('Open web portal', 'వెబ్ పోర్టల్ తెరవండి')}</AppButton>
      <AppButton mode="text" onPress={async () => { await logout(); router.replace(routes.landing); }}>{t('Sign out', 'సైన్ అవుట్')}</AppButton>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  copy: { marginBottom: spacing.md },
  role: { marginBottom: spacing.lg, fontWeight: '600' },
});
