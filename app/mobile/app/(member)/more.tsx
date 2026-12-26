import { useRouter } from 'expo-router';
import { useI18n } from '../../src/i18n/I18nContext';
import { useMembership } from '../../src/auth/useMembership';
import { LoadingState } from '../../src/components/ui/StateView';
import { routes } from '../../src/constants/routes';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';

export default function More() {
  const { t } = useI18n();
  const router = useRouter();
  const { hasAccess, loading } = useMembership();
  if (loading) return <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />;
  return (
    <AppScreen scroll safeTop>
      <ScreenHeader title={t('More', 'మరిన్ని')} />
      {hasAccess ? (
        <>
          <AppButton onPress={() => router.push(routes.knowledge)}>{t('Knowledge', 'జ్ఞానం')}</AppButton>
          <AppButton onPress={() => router.push(routes.courses)}>{t('Courses', 'కోర్సులు')}</AppButton>
          <AppButton onPress={() => router.push(routes.soil)}>{t('Soil testing', 'మట్టి పరీక్ష')}</AppButton>
        </>
      ) : (
        <AppButton onPress={() => router.push(routes.membership)}>{t('Gain membership access', 'సభ్యత్వ ప్రాప్యత పొందండి')}</AppButton>
      )}
      <AppButton onPress={() => router.push(routes.marketplace)}>{t('Marketplace', 'మార్కెట్')}</AppButton>
      <AppButton onPress={() => router.push(routes.orders)}>{t('My orders', 'నా ఆర్డర్లు')}</AppButton>
      <AppButton onPress={() => router.push(routes.addresses)}>{t('Addresses', 'చిరునామాలు')}</AppButton>
      <AppButton mode="contained-tonal" onPress={() => router.push(routes.membership)}>{t('Membership', 'సభ్యత్వం')}</AppButton>
    </AppScreen>
  );
}

