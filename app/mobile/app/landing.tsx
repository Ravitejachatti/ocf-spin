import { useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Checkbox, Text } from 'react-native-paper';
import { useI18n } from '../src/i18n/I18nContext';
import { useAuth } from '../src/auth/AuthContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppButton } from '../src/components/ui/AppButton';
import { routes } from '../src/constants/routes';
import { assets } from '../src/constants/assets';
import { FEE_CAUTION } from '../src/constants/farmerCopy';
import { colors, radius, spacing } from '../src/theme/tokens';

export default function Landing() {
  const router = useRouter();
  const { t, toggle } = useI18n();
  const { session, loading } = useAuth();
  const [understood, setUnderstood] = useState(false);

  if (!loading && session?.role === 'MEMBER') return <Redirect href="/(member)" />;
  if (!loading && session) return <Redirect href="/staff" />;

  return (
    <AppScreen scroll safeTop safeBottom contentStyle={styles.page}>
      <View style={styles.header}>
        <Image source={assets.appIcon} style={styles.logo} />
        <Text variant="titleLarge" style={styles.brand}>{t('Organic Carbon Farming', 'ఆర్గానిక్ కార్బన్ ఫార్మింగ్')}</Text>
        <AppButton mode="text" onPress={toggle}>{t('తెలుగు', 'English')}</AppButton>
      </View>
      <View style={styles.hero}>
        <Text variant="headlineMedium" style={styles.title}>{t('Healthy soil. Stronger harvests.', 'ఆరోగ్యకరమైన నేల. బలమైన పంట.')}</Text>
        <Text style={styles.copy}>{t('Manage parcels, ask for crop advice and follow every case in one place.', 'భూములు నిర్వహించండి, పంట సలహా అడగండి మరియు ప్రతి కేసును ట్రాక్ చేయండి.')}</Text>

        <View style={styles.cautionCard}>
          <Text variant="titleSmall" style={styles.cautionTitle}>{FEE_CAUTION.title.en} / {FEE_CAUTION.title.te}</Text>
          <Text style={styles.cautionBody}>{FEE_CAUTION.text.te}</Text>
          <Text style={styles.cautionBodyEn}>{FEE_CAUTION.text.en}</Text>
          <Pressable style={styles.checkRow} onPress={() => setUnderstood((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: understood }}>
            <Checkbox status={understood ? 'checked' : 'unchecked'} onPress={() => setUnderstood((v) => !v)} color={colors.primary} />
            <Text style={styles.checkLabel}>{FEE_CAUTION.tick.en} / {FEE_CAUTION.tick.te}</Text>
          </Pressable>
        </View>

        <AppButton onPress={() => router.push(routes.login)}>{t('Sign in', 'సైన్ ఇన్')}</AppButton>
        <AppButton mode="outlined" disabled={!understood} onPress={() => router.push(routes.register)}>
          {t('Create account', 'ఖాతా సృష్టించండి')}
        </AppButton>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  page: { padding: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  brand: { flex: 1, marginLeft: spacing.sm },
  logo: { width: 48, height: 48, borderRadius: 12 },
  hero: { flex: 1, justifyContent: 'center', maxWidth: 520, width: '100%', alignSelf: 'center', gap: spacing.sm },
  title: { color: colors.primary },
  copy: { marginBottom: spacing.md, fontSize: 16 },
  cautionCard: {
    backgroundColor: '#FFF7E0',
    borderWidth: 1,
    borderColor: '#E5B84B',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cautionTitle: { color: '#6B4D00', fontWeight: '700', marginBottom: spacing.xs },
  cautionBody: { color: colors.ink, fontSize: 13, lineHeight: 20, marginBottom: spacing.xs },
  cautionBodyEn: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: spacing.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  checkLabel: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '600' },
});
