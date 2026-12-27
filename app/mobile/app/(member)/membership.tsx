import { useState } from 'react';
import * as Linking from 'expo-linking';
import { Platform, Share, StyleSheet, View } from 'react-native';
import { Menu, Text, TextInput } from 'react-native-paper';
import { domainApi, MembershipStatus, StartedPayment } from '../../src/api/domain';
import { useMembership } from '../../src/auth/useMembership';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { BANK_DETAILS } from '../../src/constants/farmerCopy';
import { colors, radius, spacing } from '../../src/theme/tokens';

export default function Membership() {
  const { t } = useI18n();
  const { status, loading, refresh } = useMembership();
  const [payment, setPayment] = useState<StartedPayment | null>(null);
  const [planId, setPlanId] = useState('');
  const [utr, setUtr] = useState('');
  const [teamCode, setTeamCode] = useState('');
  const [note, setNote] = useState('');
  const [copiedField, setCopiedField] = useState<'account' | 'ifsc' | null>(null);

  const copyBankValue = async (field: 'account' | 'ifsc', value: string) => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(value);
      } else {
        await Share.share({ message: value });
      }
      setCopiedField(field);
      setTimeout(() => setCopiedField((curr) => (curr === field ? null : curr)), 1800);
    } catch {
      // ignore cancel/permission errors
    }
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now] = useState(() => Date.now());

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      setPayment(await domainApi.startMembershipPayment(planId || selectedPlan?.id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not start payment.', 'చెల్లింపును ప్రారంభించలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };

  const claim = async () => {
    if (!payment) return;
    setBusy(true);
    setError('');
    try {
      const combinedNote = [
        teamCode.trim() ? `Team code (OTP): ${teamCode.trim()}` : '',
        note.trim(),
      ].filter(Boolean).join('\n');
      await domainApi.claimMembershipPayment(payment.paymentId, utr.trim(), combinedNote || undefined);
      setPayment(null);
      setUtr('');
      setTeamCode('');
      setNote('');
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not submit payment reference.', 'చెల్లింపు రిఫరెన్స్‌ను సమర్పించలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /></AppScreen>;
  const open = status ? !status.membershipRequired : false;
  const awaiting = status?.state === 'AWAITING_VERIFICATION';
  const selectedPlan = status?.plans.find((plan) => plan.id === planId) ?? status?.plans[0];
  const renewalOpensOn = status?.renewalOpensOn ? new Date(status.renewalOpensOn) : null;
  const renewalPending = !!status?.hasAccess && !!renewalOpensOn && renewalOpensOn.getTime() > now;

  return (
    <AppScreen scroll safeTop>
      <ScreenHeader title={t('Membership', 'సభ్యత్వం')} />
      {status?.userCode ? <Text>{t('Your ID', 'మీ ID')}: {status.userCode}</Text> : null}
      <Text style={styles.status}>
        {open ? t('Membership is currently open to every member.', 'సభ్యత్వం ప్రస్తుతం ప్రతి సభ్యుడికి తెరిచి ఉంది.')
          : status?.hasAccess ? t('Membership is active.', 'సభ్యత్వం చురుకుగా ఉంది.')
            : t('Membership access is not active.', 'సభ్యత్వ ప్రాప్యత చురుకుగా లేదు.')}
      </Text>
      {status?.activeUntil ? <Text>{t('Active until', 'వరకు చురుకుగా')}: {new Date(status.activeUntil).toLocaleDateString()}</Text> : null}
      {status?.daysLeft != null ? <Text>{status.daysLeft} {t('days left', 'రోజులు మిగిలి ఉన్నాయి')}</Text> : null}
      {status?.freeNote ? <Text style={styles.hint}>{status.freeNote}</Text> : null}
      {renewalOpensOn ? <Text style={styles.hint}>{t('Renewal opens', 'పునరుద్ధరణ తెరవుతుంది')}: {renewalOpensOn.toLocaleDateString()} · {status?.renewalWindowDays} {t('day window', 'రోజుల విండో')}</Text> : null}
      {status?.state === 'REJECTED' && status.latestPayment?.rejectionReason ? <ErrorState label={status.latestPayment.rejectionReason} /> : null}
      {awaiting ? <AppCard><View style={styles.cardContent}><Text>{t('Your payment is waiting for verification.', 'మీ చెల్లింపు ధృవీకరణ కోసం వేచి ఉంది.')}</Text></View></AppCard>
        : open || renewalPending ? null : payment ? (
          <AppCard><View style={styles.cardContent}>
            <Text variant="titleMedium">{payment.planName ?? t('Membership', 'సభ్యత్వం')}</Text>
            <Text>₹{payment.amountInr.toFixed(2)} · {payment.periodDays} {t('days', 'రోజులు')}</Text>
            <AppButton onPress={() => void Linking.openURL(payment.upiLink)}>{t('Pay with UPI', 'UPIతో చెల్లించండి')}</AppButton>
            <View style={styles.bankBox}>
              <Text variant="titleSmall" style={styles.bankTitle}>
                {t('Bank Transfer Details', 'బ్యాంకు బదిలీ వివరాలు')}
              </Text>
              <Text style={styles.bankLine}>{t('Account Name', 'ఖాతాదారు పేరు')}: {BANK_DETAILS.accountName}</Text>
              <Text style={styles.bankLine}>{t('Bank', 'బ్యాంకు')}: {BANK_DETAILS.bankName}</Text>
              <View style={styles.bankRow}>
                <Text style={styles.bankLine}>{t('Account Number', 'ఖాతా నంబర్')}: {BANK_DETAILS.accountNumber}</Text>
                <AppButton mode="outlined" style={styles.copyBtn} onPress={() => void copyBankValue('account', BANK_DETAILS.accountNumber)}>
                  {copiedField === 'account' ? t('Copied', 'కాపీ అయింది') : t('Copy', 'కాపీ')}
                </AppButton>
              </View>
              <View style={styles.bankRow}>
                <Text style={styles.bankLine}>{t('IFSC Code', 'IFSC కోడ్')}: {BANK_DETAILS.ifsc}</Text>
                <AppButton mode="outlined" style={styles.copyBtn} onPress={() => void copyBankValue('ifsc', BANK_DETAILS.ifsc)}>
                  {copiedField === 'ifsc' ? t('Copied', 'కాపీ అయింది') : t('Copy', 'కాపీ')}
                </AppButton>
              </View>
            </View>
            <Text style={styles.hint}>{t('After paying, enter the UTR shown by your UPI app.', 'చెల్లించిన తర్వాత, మీ UPI యాప్ చూపించే UTR నమోదు చేయండి.')}</Text>
            <TextInput label={t('Payment reference (UTR)', 'చెల్లింపు రిఫరెన్స్ (UTR)')} value={utr} onChangeText={setUtr} autoCapitalize="characters" style={styles.field} />
            <TextInput
              label={t('Code from our team (OTP) — if you were given one', 'మా బృందం ఇచ్చిన కోడ్ (OTP) — ఇచ్చి ఉంటే')}
              value={teamCode}
              onChangeText={(v) => setTeamCode(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.field}
            />
            <Text style={styles.hint}>
              {t('If our team gave you a code for this payment, enter it here. Never enter a bank or UPI OTP.', 'ఈ చెల్లింపు కోసం మా బృందం కోడ్ ఇచ్చి ఉంటే ఇక్కడ నమోదు చేయండి. బ్యాంక్ లేదా UPI OTPని ఎప్పుడూ నమోదు చేయకండి.')}
            </Text>
            <TextInput label={t('Note (optional)', 'గమనిక (ఐచ్ఛికం)')} value={note} onChangeText={setNote} style={styles.field} />
            <AppButton loading={busy} disabled={busy || utr.trim().length < 6} onPress={() => void claim()}>{t('Submit payment reference', 'చెల్లింపు రిఫరెన్స్‌ను సమర్పించండి')}</AppButton>
          </View></AppCard>
        ) : (
          <AppCard><View style={styles.cardContent}>
            {status?.plans.length ? <PlanMenu label={t('Choose plan', 'ప్లాన్ ఎంచుకోండి')} value={selectedPlan?.name ?? ''} plans={status.plans} onSelect={setPlanId} t={t} />
              : <Text>{t('No membership plan is available.', 'సభ్యత్వ ప్లాన్ అందుబాటులో లేదు.')}</Text>}
            <AppButton loading={busy} disabled={busy || status?.plans.length === 0} onPress={() => void start()}>{t('Pay now', 'ఇప్పుడు చెల్లించండి')}</AppButton>
          </View></AppCard>
        )}
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

function PlanMenu({ label, value, plans, onSelect, t }: { label: string; value: string; plans: MembershipStatus['plans']; onSelect: (id: string) => void; t: (english: string, telugu: string) => string }) {
  const [visible, setVisible] = useState(false);
  return <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={<AppButton mode="outlined" accessibilityLabel={label} onPress={() => setVisible(true)}>{value ? `${label}: ${value}` : label}</AppButton>}>
    {plans.map((plan) => <Menu.Item key={plan.id} title={`${plan.name} — ₹${plan.priceInr.toFixed(2)} · ${plan.periodDays} ${t('days', 'రోజులు')}`} onPress={() => { onSelect(plan.id); setVisible(false); }} />)}
  </Menu>;
}

const styles = StyleSheet.create({
  status: { marginTop: spacing.md, marginBottom: spacing.md },
  cardContent: { padding: spacing.md },
  field: { marginTop: spacing.sm, backgroundColor: colors.surface },
  hint: { color: colors.muted, marginTop: spacing.sm },
  bankBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  bankTitle: { fontWeight: '700', marginBottom: spacing.xs, color: colors.ink },
  bankRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginTop: 4 },
  bankLine: { fontSize: 13, color: colors.ink, marginBottom: 2, flexShrink: 1 },
  copyBtn: { marginVertical: 0 },
});
