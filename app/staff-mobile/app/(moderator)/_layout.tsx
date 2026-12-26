import { Redirect, Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';
import { useI18n } from '../../src/i18n/I18nContext';
import { colors } from '../../src/theme/tokens';

export default function ModeratorLayout() {
  const { session, loading } = useAuth();
  const { t } = useI18n();

  if (loading) return null;
  if (!session) return <Redirect href={routes.login} />;
  if (session.role !== 'MODERATOR') return <Redirect href={routes.login} />;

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
          title: t('Cases', 'కేసులు'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="tray-full" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="articles"
        options={{
          title: t('Articles', 'వ్యాసాలు'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="file-check-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="soil-lab"
        options={{
          title: t('Soil lab', 'మట్టి పరీక్ష'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="flask-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('More', 'మరిన్ని'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="dots-horizontal" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen name="cases/[id]" options={{ href: null }} />
      <Tabs.Screen name="bookings" options={{ href: null }} />
      <Tabs.Screen name="knowledge" options={{ href: null }} />
      <Tabs.Screen name="seasonal" options={{ href: null }} />
      <Tabs.Screen name="media" options={{ href: null }} />
      <Tabs.Screen name="courses/index" options={{ href: null }} />
      <Tabs.Screen name="courses/[id]" options={{ href: null }} />
    </Tabs>
  );
}
