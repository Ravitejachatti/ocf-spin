import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/auth/AuthContext';
import { I18nProvider } from '../src/i18n/I18nContext';
import { OpeningAnimation } from '../src/components/OpeningAnimation';
import { ensureNotificationChannel } from '../src/notifications/pushNotifications';
import { resolveMemberNotificationRoute } from '../src/notifications/resolveNotificationRoute';
import { paperTheme } from '../src/theme/paperTheme';

function PushNotificationBridge() {
  const { session } = useAuth();
  const router = useRouter();
  const handledColdStartRef = useRef(false);

  useEffect(() => {
    void ensureNotificationChannel();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' || !session) return;

    const navigateFromResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const data = response.notification.request.content.data as { type?: string; linkPath?: string } | undefined;
      const target = resolveMemberNotificationRoute(data?.type ?? null, data?.linkPath ?? null);
      if (target) router.push(target as never);
    };

    if (!handledColdStartRef.current) {
      handledColdStartRef.current = true;
      void Notifications.getLastNotificationResponseAsync().then(navigateFromResponse).catch(() => undefined);
    }

    const sub = Notifications.addNotificationResponseReceivedListener(navigateFromResponse);
    return () => sub.remove();
  }, [session, router]);

  return null;
}

export default function RootLayout() {
  return (
    <I18nProvider>
      <AuthProvider>
        <PushNotificationBridge />
        <SafeAreaProvider>
          <PaperProvider theme={paperTheme}>
            <Stack screenOptions={{ headerShown: false }} />
            <OpeningAnimation />
          </PaperProvider>
        </SafeAreaProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
