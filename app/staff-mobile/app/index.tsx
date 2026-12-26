import { Redirect } from 'expo-router';
import { useAuth } from '../src/auth/AuthContext';
import { roleHomeRoute } from '../src/auth/roleGuard';
import { routes } from '../src/constants/routes';
import { AppScreen } from '../src/components/ui/AppScreen';
import { LoadingState } from '../src/components/ui/StateView';
import { useI18n } from '../src/i18n/I18nContext';

export default function Index() {
  const { session, loading } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <AppScreen safeTop safeBottom>
        <LoadingState label={t('Loading session...', 'సెషన్ లోడ్ అవుతోంది...')} />
      </AppScreen>
    );
  }
  if (!session) return <Redirect href={routes.login} />;
  if (session.mustChangePassword) return <Redirect href={routes.changePassword} />;
  return <Redirect href={roleHomeRoute(session.role)} />;
}
