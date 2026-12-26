import { Stack } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/auth/AuthContext';
import { I18nProvider } from '../src/i18n/I18nContext';
import { paperTheme } from '../src/theme/paperTheme';

export default function RootLayout() {
  return (
    <I18nProvider>
      <AuthProvider>
        <SafeAreaProvider>
          <PaperProvider theme={paperTheme}>
            <Stack screenOptions={{ headerShown: false }} />
          </PaperProvider>
        </SafeAreaProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
