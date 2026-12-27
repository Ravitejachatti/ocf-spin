import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Checkbox, Text, TextInput } from 'react-native-paper';
import { useAuth } from '../src/auth/AuthContext';
import { useI18n } from '../src/i18n/I18nContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { ErrorState } from '../src/components/ui/StateView';
import { PasswordField } from '../src/components/PasswordField';
import { REGISTER_PLEDGE } from '../src/constants/farmerCopy';
import { routes } from '../src/constants/routes';
import { colors, radius, spacing } from '../src/theme/tokens';

export default function Register() {
  const router = useRouter();
  const { register } = useAuth();
  const { t, language } = useI18n();
  const [name, setName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [pledged, setPledged] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!pledged) {
      setError(`${REGISTER_PLEDGE.tick.en} / ${REGISTER_PLEDGE.tick.te}`);
      return;
    }
    setBusy(true); setError('');
    try {
      const result = await register(mobileNumber.trim(), password, name.trim(), language);
      router.push({ pathname: routes.otp, params: { mobileNumber: mobileNumber.trim(), devOtp: result.devOtp ?? '' } });
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  return (
    <AppScreen scroll safeTop safeBottom>
      <View style={styles.card}>
        <ScreenHeader title={t('Create account', 'ఖాతా సృష్టించండి')} />
        <TextInput label={t('Name', 'పేరు')} value={name} onChangeText={setName} style={styles.field} />
        <TextInput label={t('Mobile number', 'మొబైల్ నంబర్')} value={mobileNumber} onChangeText={setMobileNumber} keyboardType="phone-pad" style={styles.field} />
        <PasswordField label={t('Password (8+ characters)', 'పాస్‌వర్డ్ (8+ అక్షరాలు)')} value={password} onChangeText={setPassword} style={styles.field} />

        <View style={styles.pledgeCard}>
          <Text variant="titleSmall" style={styles.pledgeTitle}>{REGISTER_PLEDGE.title.en} / {REGISTER_PLEDGE.title.te}</Text>
          <Text style={styles.pledgeBody}>{REGISTER_PLEDGE.text.te}</Text>
          <Text style={styles.pledgeBodyEn}>{REGISTER_PLEDGE.text.en}</Text>
          <Pressable style={styles.checkRow} onPress={() => setPledged((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: pledged }}>
            <Checkbox status={pledged ? 'checked' : 'unchecked'} onPress={() => setPledged((v) => !v)} color={colors.primary} />
            <Text style={styles.checkLabel}>{REGISTER_PLEDGE.tick.en} / {REGISTER_PLEDGE.tick.te}</Text>
          </Pressable>
        </View>

        {error ? <ErrorState label={error} /> : null}
        <AppButton loading={busy} disabled={busy || !pledged} onPress={submit}>{t('Send verification code', 'ధృవీకరణ కోడ్ పంపండి')}</AppButton>
        <AppButton mode="text" onPress={() => router.push(routes.login)}>{t('Already registered?', 'ఇప్పటికే నమోదు అయ్యారా?')}</AppButton>
      </View>
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { maxWidth: 480, width: '100%', alignSelf: 'center' },
  field: { marginBottom: spacing.md, backgroundColor: colors.surface },
  pledgeCard: {
    backgroundColor: '#FFF7E0',
    borderWidth: 1,
    borderColor: '#E5B84B',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  pledgeTitle: { color: '#6B4D00', fontWeight: '700', marginBottom: spacing.xs },
  pledgeBody: { color: colors.ink, fontSize: 13, lineHeight: 20, marginBottom: spacing.xs },
  pledgeBodyEn: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: spacing.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  checkLabel: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '600' },
});
