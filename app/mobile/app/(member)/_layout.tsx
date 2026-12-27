import { Redirect, Tabs, useSegments } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../src/auth/AuthContext';
import { useI18n } from '../../src/i18n/I18nContext';
import { useMembership } from '../../src/auth/useMembership';
import { FarmerTour } from '../../src/components/FarmerTour';
import { colors } from '../../src/theme/tokens';

export default function MemberLayout() {
  const { session, loading } = useAuth();
  const { t } = useI18n();
  const { hasAccess, loading: membershipLoading } = useMembership();
  const segments = useSegments();

  if (loading) return null;
  if (!session) return <Redirect href="/landing" />;
  if (session.role !== 'MEMBER') return <Redirect href="/staff" />;
  if (session.mustChangePassword && segments[segments.length - 1] !== 'change-password') {
    return <Redirect href="/(member)/change-password" />;
  }
  return (
    <>
    <Tabs screenOptions={{ headerShown: true, tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="index" options={{ title: t('Home', 'హోమ్'), tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="home-outline" size={size} color={typeof color === 'string' ? color : colors.primary} /> }} />
      <Tabs.Screen name="parcels" options={{ title: t('Parcels', 'భూములు'), headerShown: false, tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="map-marker-outline" size={size} color={typeof color === 'string' ? color : colors.primary} />, href: !membershipLoading && hasAccess ? undefined : null }} />
      <Tabs.Screen name="cases" options={{ title: t('Cases', 'కేసులు'), headerShown: false, tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="file-document-outline" size={size} color={typeof color === 'string' ? color : colors.primary} />, href: !membershipLoading && hasAccess ? undefined : null }} />
      <Tabs.Screen name="notifications" options={{ title: t('Alerts', 'అలర్ట్స్'), headerShown: false, tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="bell-outline" size={size} color={typeof color === 'string' ? color : colors.primary} /> }} />
      <Tabs.Screen name="account" options={{ title: t('Account', 'ఖాతా'), headerShown: false, tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-outline" size={size} color={typeof color === 'string' ? color : colors.primary} /> }} />
      <Tabs.Screen name="more" options={{ title: t('More', 'మరిన్ని'), headerShown: false, tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="dots-horizontal" size={size} color={typeof color === 'string' ? color : colors.primary} /> }} />
      <Tabs.Screen name="change-password" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="membership" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="knowledge" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="courses" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="soil" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="marketplace" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="cart" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="checkout" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="orders" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="addresses" options={{ href: null, headerShown: false }} />
    </Tabs>
    <FarmerTour accountKey={session.accountKey} />
    </>
  );
}
