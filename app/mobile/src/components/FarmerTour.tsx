import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { FARMER_TOUR_STEPS, TOUR_MANDATORY_NOTICE } from '../constants/farmerCopy';
import { getItemAsync, setItemAsync } from '../storage/secureStore';
import { AppButton } from './ui/AppButton';
import { colors, radius, spacing } from '../theme/tokens';

const tourKey = (accountKey: string) => `ocf.farmerTourSeen.v1.${accountKey.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

// Mandatory first-time farmer tour: no Skip, no Close icon, and hardware back is ignored
// until the farmer steps through every card to completion.
export function FarmerTour({ accountKey }: { accountKey?: string | null }) {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!accountKey) return;
    let active = true;
    void getItemAsync(tourKey(accountKey))
      .then((seen) => {
        if (active && seen !== '1') {
          setStep(0);
          setVisible(true);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [accountKey]);

  if (!visible || !accountKey) return null;

  const isLast = step === FARMER_TOUR_STEPS.length - 1;
  const current = FARMER_TOUR_STEPS[step];

  const finish = async () => {
    await setItemAsync(tourKey(accountKey), '1').catch(() => undefined);
    setVisible(false);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        // Mandatory tour cannot be dismissed via back button.
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.count}>
            Step {step + 1} of {FARMER_TOUR_STEPS.length} / {FARMER_TOUR_STEPS.length} లో {step + 1}వ దశ
          </Text>
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{TOUR_MANDATORY_NOTICE.en}</Text>
            <Text style={styles.noticeText}>{TOUR_MANDATORY_NOTICE.te}</Text>
          </View>
          <Text style={styles.body}>{current.en}</Text>
          <Text style={styles.bodyTe}>{current.te}</Text>
          <View style={styles.actions}>
            {step > 0 ? (
              <AppButton mode="outlined" style={styles.btn} onPress={() => setStep((s) => Math.max(0, s - 1))}>
                Back / వెనుకకు
              </AppButton>
            ) : null}
            <AppButton
              style={styles.btn}
              onPress={() => {
                if (isLast) void finish();
                else setStep((s) => s + 1);
              }}
            >
              {isLast ? 'Got it / అర్థమైంది' : 'Next / తదుపరి'}
            </AppButton>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  count: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
    marginBottom: spacing.sm,
  },
  notice: {
    backgroundColor: '#FFF7E0',
    borderWidth: 1,
    borderColor: '#E5B84B',
    borderRadius: radius.control,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  noticeText: {
    fontSize: 13,
    color: '#6B4D00',
    lineHeight: 18,
  },
  body: {
    fontSize: 16,
    color: colors.ink,
    lineHeight: 22,
    marginBottom: spacing.xs,
  },
  bodyTe: {
    fontSize: 15,
    color: colors.ink,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'flex-end',
  },
  btn: {
    flex: 1,
  },
});
