import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { useI18n } from '../src/i18n/I18nContext';
import { routes } from '../src/constants/routes';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { ErrorState } from '../src/components/ui/StateView';
import { colors, spacing } from '../src/theme/tokens';

export default function Otp() {
  const params = useLocalSearchParams<{ mobileNumber: string; devOtp?: string }>();
  const { verifyOtp } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    setError('');
    try {
      await verifyOtp(params.mobileNumber, code);
      router.replace(routes.member);
    } catch (e: any) { setError(e.message); }
  };
  return (
    <AppScreen safeTop safeBottom>
      <View style={styles.card}>
        <ScreenHeader title={t('Verify account', 'ఖాతాను ధృవీకరించండి')} />
        <Text style={styles.copy}>{t('Enter the 6-digit code.', '6 అంకెల కోడ్ నమోదు చేయండి.')}</Text>
        {params.devOtp ? <Text style={styles.notice}>{t(`Development code: ${params.devOtp}`, `డెవలప్మెంట్ కోడ్: ${params.devOtp}`)}</Text> : null}
        <TextInput label={t('Verification code', 'ధృవీకరణ కోడ్')} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} style={styles.field} />
        {error ? <ErrorState label={error} /> : null}
        <AppButton disabled={code.length !== 6} onPress={submit}>{t('Activate', 'సక్రియం చేయండి')}</AppButton>
      </View>
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { maxWidth: 480, width: '100%', alignSelf: 'center' },
  copy: { marginBottom: spacing.md },
  notice: { backgroundColor: '#FFF4CC', color: '#6B5700', padding: spacing.md, borderRadius: 8, marginBottom: spacing.md },
  field: { backgroundColor: colors.surface, marginBottom: spacing.md },
});
