import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useAuth } from '../../src/auth/AuthContext';
import { WEB_PORTAL_URL } from '../../src/api/client';
import { safeOpenUrl } from '../../src/utils/safeActions';
import { routes } from '../../src/constants/routes';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminMoreScreen() {
  const { logout } = useAuth();
  const { t, toggle, language } = useI18n();
  const router = useRouter();

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={t('More', 'మరిన్ని')}
        subtitle={t('Full desktop tools remain on the web console.', 'పూర్తి డెస్క్‌టాప్ సాధనాలు వెబ్ పోర్టల్‌లో ఉంటాయి.')}
      />
      <AppCard>
        <Text style={styles.section}>{t('Platform configuration', 'ప్లాట్‌ఫారమ్ సెట్టింగ్స్')}</Text>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/products' as never)}>
          {t('Manage all products', 'అన్ని ఉత్పత్తులు')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/taxonomy' as never)}>
          {t('Taxonomy editor', 'ట్యాక్సానమీ ఎడిటర్')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/membership-plans' as never)}>
          {t('Membership plans', 'సభ్యత్వ ప్లాన్స్')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/hariharaa-settings' as never)}>
          {t('Hariharaa UPI settings', 'హరిహరా UPI సెట్టింగ్స్')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/create-staff' as never)}>
          {t('Create staff account', 'కొత్త స్టాఫ్ ఖాతా')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/bookings' as never)}>
          {t('View product bookings', 'బుకింగ్స్ చూడండి')}
        </AppButton>
      </AppCard>
      <AppCard>
        <Text style={styles.section}>{t('Content & insights', 'కంటెంట్ & గణాంకాలు')}</Text>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/knowledge' as never)}>
          {t('Knowledge base', 'జ్ఞాన భాండాగారం')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/soil-lab' as never)}>
          {t('Soil lab queue', 'మట్టి పరీక్ష క్యూ')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/courses' as never)}>
          {t('Manage courses', 'కోర్సుల నిర్వహణ')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/seasonal' as never)}>
          {t('Seasonal tips', 'సీజనల్ చిట్కాలు')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/media' as never)}>
          {t('Media library', 'మీడియా లైబ్రరీ')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/reports' as never)}>
          {t('Detailed reports', 'వివరమైన రిపోర్టులు')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/usage' as never)}>
          {t('Usage telemetry', 'వినియోగ గణాంకాలు')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(admin)/audit' as never)}>
          {t('Audit log', 'ఆడిట్ లాగ్')}
        </AppButton>
      </AppCard>
      <AppCard>
        <Text style={styles.section}>{t('Desktop web console', 'వెబ్ పోర్టల్')}</Text>
        <Text style={styles.hint}>
          {t(
            'Use the web console for Audit Log, Taxonomy, Membership Plans, Courses, Seasonal Tips, Media Library, and creating staff accounts.',
            'ఆడిట్ లాగ్, ట్యాక్సానమీ, ప్లాన్స్, కోర్సులు మరియు స్టాఫ్ ఖాతాల సృష్టి కోసం వెబ్ పోర్టల్ ఉపయోగించండి.',
          )}
        </Text>
        <AppButton onPress={() => { void safeOpenUrl(WEB_PORTAL_URL); }}>
          {t('Open web console', 'వెబ్ పోర్టల్ తెరవండి')}
        </AppButton>
      </AppCard>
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
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.xs },
  hint: { color: colors.muted, fontSize: 13, marginBottom: spacing.sm },
});
