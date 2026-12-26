import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';

// Security boundary (BR-T2 / FR-T4): SUPPORT_AGENT can only access dispatch/order screens.
// No agronomic Case Management or Knowledge routes are mounted in this group.
export default function SupportLayout() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (!session || session.role !== 'SUPPORT_AGENT') return <Redirect href={routes.login} />;
  if (session.mustChangePassword) return <Redirect href={routes.changePassword} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
