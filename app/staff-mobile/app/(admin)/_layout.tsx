import { Redirect, Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';
import { useI18n } from '../../src/i18n/I18nContext';
import { colors } from '../../src/theme/tokens';

export default function AdminLayout() {
  const { session, loading } = useAuth();
  const { t } = useI18n();

  if (loading) return null;
  if (!session || session.role !== 'ADMINISTRATOR') return <Redirect href={routes.login} />;
  if (session.mustChangePassword) return <Redirect href={routes.changePassword} />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('Overview', 'అవలోకనం'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="view-dashboard-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="approvals"
        options={{
          title: t('Approvals', 'ఆమోదాలు'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="check-decagram-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t('Orders', 'ఆర్డర్లు'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="package-variant-closed" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="people"
        options={{
          title: t('People', 'వ్యక్తులు'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-group-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('More', 'మరిన్ని'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="dots-horizontal" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen name="bookings" options={{ href: null }} />
      <Tabs.Screen name="taxonomy" options={{ href: null }} />
      <Tabs.Screen name="membership-plans" options={{ href: null }} />
      <Tabs.Screen name="hariharaa-settings" options={{ href: null }} />
      <Tabs.Screen name="create-staff" options={{ href: null }} />
      <Tabs.Screen name="order-detail/[id]" options={{ href: null }} />
      <Tabs.Screen name="products/index" options={{ href: null }} />
      <Tabs.Screen name="products/[id]" options={{ href: null }} />
      <Tabs.Screen name="knowledge" options={{ href: null }} />
      <Tabs.Screen name="soil-lab" options={{ href: null }} />
      <Tabs.Screen name="seasonal" options={{ href: null }} />
      <Tabs.Screen name="media" options={{ href: null }} />
      <Tabs.Screen name="courses/index" options={{ href: null }} />
      <Tabs.Screen name="courses/[id]" options={{ href: null }} />
      <Tabs.Screen name="reports" options={{ href: null }} />
      <Tabs.Screen name="usage" options={{ href: null }} />
      <Tabs.Screen name="audit" options={{ href: null }} />
    </Tabs>
  );
}
