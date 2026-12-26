import { Redirect, useRouter } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useI18n } from '../src/i18n/I18nContext';
import { useAuth } from '../src/auth/AuthContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { routes } from '../src/constants/routes';
import { colors, spacing } from '../src/theme/tokens';
import { assets } from '../src/constants/assets';

export default function Landing() {
  const router = useRouter();
  const { t, toggle } = useI18n();
  const { session, loading } = useAuth();
  if (!loading && session?.role === 'MEMBER') return <Redirect href="/(member)" />;
  if (!loading && session) return <Redirect href="/staff" />;

  return (
    <AppScreen scroll safeTop safeBottom contentStyle={styles.page}>
      <View style={styles.header}>
        <Image source={assets.appIcon} style={styles.logo} />
        <Text variant="titleLarge">{t('Organic Carbon Farming', 'ఆర్గానిక్ కార్బన్ ఫార్మింగ్')}</Text>
        <AppButton mode="text" onPress={toggle}>{t('తెలుగు', 'English')}</AppButton>
      </View>
      <View style={styles.hero}>
        <Text variant="headlineMedium" style={styles.title}>{t('Healthy soil. Stronger harvests.', 'ఆరోగ్యకరమైన నేల. బలమైన పంట.')}</Text>
        <Text style={styles.copy}>{t('Manage parcels, ask for crop advice and follow every case in one place.', 'పరసెలు నిర్వహించండి, పంట సలహా అడగండి మరియు ప్రతి కేసును ట్రాక్ చేయండి.')}</Text>
        <AppButton onPress={() => router.push(routes.login)}>{t('Sign in', 'సైన్ ఇన్')}</AppButton>
        <AppButton mode="outlined" onPress={() => router.push(routes.register)}>{t('Create account', 'ఖాతా సృష్టించండి')}</AppButton>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  page: { padding: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { width: 48, height: 48, borderRadius: 12 },
  hero: { flex: 1, justifyContent: 'center', maxWidth: 520, width: '100%', alignSelf: 'center' },
  title: { color: colors.primary, marginBottom: spacing.md },
  copy: { marginBottom: spacing.xxl, fontSize: 16 },
});
