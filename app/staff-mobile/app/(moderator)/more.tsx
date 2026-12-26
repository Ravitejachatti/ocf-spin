import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';
import { WEB_PORTAL_URL } from '../../src/api/client';
import { safeOpenUrl } from '../../src/utils/safeActions';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { colors } from '../../src/theme/tokens';

export default function ModeratorMoreScreen() {
  const { logout } = useAuth();
  const { t, toggle, language } = useI18n();
  const router = useRouter();

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader title={t('More', 'మరిన్ని')} subtitle={t('Moderator tools & account', 'మోడరేటర్ సాధనాలు & ఖాతా')} />
      <AppCard>
        <AppButton mode="outlined" onPress={() => router.push('/(moderator)/knowledge' as never)}>
          {t('Browse knowledge base', 'జ్ఞాన భాండాగారం చూడండి')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(moderator)/courses' as never)}>
          {t('Manage courses', 'కోర్సుల నిర్వహణ')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(moderator)/seasonal' as never)}>
          {t('Seasonal tips', 'సీజనల్ చిట్కాలు')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push('/(moderator)/media' as never)}>
          {t('Media library', 'మీడియా లైబ్రరీ')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push(routes.moderatorBookings)}>
          {t('View product bookings', 'బుకింగ్స్ చూడండి')}
        </AppButton>
        <AppButton mode="outlined" onPress={() => { void safeOpenUrl(WEB_PORTAL_URL); }}>
          {t('Open web portal (Courses, Media, Seasonal)', 'వెబ్ పోర్టల్ తెరవండి')}
        </AppButton>
      </AppCard>
      <AppCard>
        <Text style={{ color: colors.muted }}>{t('Account', 'ఖాతా')}</Text>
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
