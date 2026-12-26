import { Redirect, Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';
import { useI18n } from '../../src/i18n/I18nContext';
import { colors } from '../../src/theme/tokens';

export default function ExpertLayout() {
  const { session, loading } = useAuth();
  const { t } = useI18n();

  if (loading) return null;
  if (!session) return <Redirect href={routes.login} />;
  if (session.role !== 'EXPERT') return <Redirect href={routes.login} />;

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
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="clipboard-text-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="articles/index"
        options={{
          title: t('Articles', 'వ్యాసాలు'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="file-document-edit-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="knowledge"
        options={{
          title: t('Knowledge', 'జ్ఞానం'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="book-open-variant" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen
        name="credentials"
        options={{
          title: t('Account', 'ఖాతా'),
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-check-outline" size={size} color={color ? String(color) : undefined} />,
        }}
      />
      <Tabs.Screen name="cases/[id]" options={{ href: null }} />
      <Tabs.Screen name="articles/[id]" options={{ href: null }} />
    </Tabs>
  );
}
