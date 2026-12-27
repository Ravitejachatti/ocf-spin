import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { apiRequest } from '../api/client';
import { deleteItemAsync, getItemAsync, setItemAsync } from '../storage/secureStore';

// Show notifications as banners with sound while the app is open in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const PUSH_TOKEN_KEY = 'organic-carbon-staff.pushToken';
let lastRegisteredToken: string | null = null;

function currentPlatform(): 'android' | 'ios' | 'web' {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'web') return 'web';
  return 'android';
}

// Create the high-priority Android notification channel at app boot (before login)
// so background/killed-app pushes always use sound, vibration, and heads-up banner.
export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('alerts', {
      name: 'Alerts',
      // 5 === AndroidImportance.MAX (avoids namespace lint warning on expo-notifications v58 types)
      importance: 5,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
    });
  } catch (err) {
    console.warn('[push] Could not create Android channel:', err instanceof Error ? err.message : err);
  }
}

export async function registerPushToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web' || !Device.isDevice) return null;

    await ensureNotificationChannel();

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.warn('[push] Notification permission not granted:', finalStatus);
      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    if (!token) return null;

    await apiRequest('/notifications/device-token', {
      method: 'POST',
      body: { token, platform: currentPlatform() },
    });
    lastRegisteredToken = token;
    await setItemAsync(PUSH_TOKEN_KEY, token);
    console.log('[push] Registered push token successfully');
    return token;
  } catch (err) {
    // Push registration must never block login or crash the app.
    console.warn('[push] Registration skipped/failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function unregisterPushToken(): Promise<void> {
  const token = lastRegisteredToken ?? (await getItemAsync(PUSH_TOKEN_KEY).catch(() => null));
  if (!token) return;
  try {
    await apiRequest('/notifications/device-token', {
      method: 'DELETE',
      body: { token },
    });
  } catch {
    // ignore network errors during logout
  } finally {
    lastRegisteredToken = null;
    await deleteItemAsync(PUSH_TOKEN_KEY).catch(() => undefined);
  }
}
