import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';

export default function VendorLayout() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (!session || session.role !== 'VENDOR') return <Redirect href={routes.login} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
