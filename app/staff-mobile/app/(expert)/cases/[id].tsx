import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { configApi, expertApi } from '../../../src/api/staff';
import { safeOpenUrl } from '../../../src/utils/safeActions';
import type { CaseCategoryItem, CaseHistoryEvent, CaseSummary } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { CategoryPicker } from '../../../src/components/ui/CategoryPicker';
import { EvidenceGallery } from '../../../src/components/ui/EvidenceGallery';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

const makeVoiceFileName = () => `voice-${Date.now()}.m4a`;

export default function ExpertCaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [item, setItem] = useState<CaseSummary | null>(null);
  const [history, setHistory] = useState<CaseHistoryEvent[]>([]);
  const [categories, setCategories] = useState<CaseCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const toggleRecording = async () => {
    if (!item) return;
    setError(null);
    if (isRecording) {
      setBusy(true);
      try {
        await audioRecorder.stop();
        setIsRecording(false);
        const uri = audioRecorder.uri;
        if (!uri) {
          setError(t('No audio recorded. Please try again.', 'ఆడియో రికార్డ్ కాలేదు. మళ్ళీ ప్రయత్నించండి.'));
          return;
        }
        await expertApi.uploadVoice(item.id, uri, makeVoiceFileName(), 'audio/mp4');
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : t('Voice upload failed.', 'వాయిస్ అప్‌లోడ్ విఫలమైంది.'));
      } finally {
        setBusy(false);
      }
      return;
    }

    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError(t('Microphone permission is required to record voice answers.', 'వాయిస్ సమాధానం రికార్డ్ చేయడానికి మైక్రోఫోన్ అనుమతి అవసరం.'));
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecording(true);
    } catch (err) {
      setIsRecording(false);
      setError(err instanceof Error ? err.message : t('Could not start recording.', 'రికార్డింగ్ ప్రారంభించలేకపోయాము.'));
    }
  };

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const [c, h, cats] = await Promise.all([
        expertApi.getCase(id),
        expertApi.getCaseHistory(id),
        configApi.listCaseCategories().catch(() => []),
      ]);
      setItem(c);
      setHistory(h);
      setCategories(cats.filter((cat) => cat.isActive !== false));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load case.', 'కేసు లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const runAction = async (fn: () => Promise<CaseSummary>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setQuestion('');
      setAnswer('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <AppScreen safeTop>
        <LoadingState label={t('Loading case...', 'లోడ్ అవుతోంది...')} />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={item?.caseNumber ?? t('Case detail', 'కేసు వివరాలు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {item ? (
        <>
          <AppCard>
            <View style={styles.badges}>
              <StatusBadge status={item.status} />
              {item.isPriority ? <StatusBadge status="PRIORITY" tone="danger" /> : null}
            </View>
            <Text style={styles.label}>{t('Farmer', 'రైతు')}</Text>
            <Text>
              {item.farmer?.name ?? item.farmerContact?.name ?? '-'}
              {(item.farmer?.mobileNumber ?? item.farmerContact?.mobileNumber)
                ? ` (${item.farmer?.mobileNumber ?? item.farmerContact?.mobileNumber})`
                : ''}
            </Text>
            <Text style={styles.label}>{t('Crop / Category', 'పంట / వర్గం')}</Text>
            <Text>{item.crop?.name ?? item.cropName ?? t('General', 'సాధారణ')} · {item.category?.name ?? '-'}</Text>
            <Text style={styles.label}>{t('Problem description', 'సమస్య వివరణ')}</Text>
            <Text>{item.problemDescription}</Text>
            {item.evidenceNotes ? (
              <>
                <Text style={styles.label}>{t('Evidence notes', 'సాక్ష్య గమనికలు')}</Text>
                <Text>{item.evidenceNotes}</Text>
              </>
            ) : null}
            <EvidenceGallery urls={item.evidenceMediaUrls} />
            <CategoryPicker
              categories={categories}
              selectedId={item.category?.id}
              disabled={busy}
              onSelect={(categoryId) => {
                void runAction(() => expertApi.setCategory(item.id, categoryId));
              }}
            />
            {item.followUpResponse ? (
              <>
                <Text style={styles.label}>{t('Farmer reply', 'రైతు సమాధానం')}</Text>
                <Text>{item.followUpResponse}</Text>
              </>
            ) : null}
            {item.resolutionNotes ? (
              <>
                <Text style={styles.label}>{t('Submitted answer', 'ఇచ్చిన సమాధానం')}</Text>
                <Text>{item.resolutionNotes}</Text>
              </>
            ) : null}
          </AppCard>

          {item.status === 'ASSIGNED' || item.status === 'REOPENED' ? (
            <AppCard>
              <AppButton onPress={() => runAction(() => expertApi.startWork(item.id))} loading={busy} disabled={busy}>
                {t('Start working', 'పని ప్రారంభించండి')}
              </AppButton>
            </AppCard>
          ) : null}

          {item.status === 'EXPERT_WORKING' ? (
            <>
              <AppCard>
                <Text style={styles.sectionTitle}>{t('Ask farmer a follow-up', 'రైతును అదనపు ప్రశ్న అడగండి')}</Text>
                <TextInput
                  label={t('Question', 'ప్రశ్న')}
                  value={question}
                  onChangeText={setQuestion}
                  multiline
                  mode="outlined"
                  style={styles.input}
                />
                <AppButton
                  mode="outlined"
                  disabled={busy || question.trim().length < 3}
                  onPress={() => runAction(() => expertApi.requestFollowUp(item.id, question.trim()))}
                >
                  {t('Send follow-up', 'ప్రశ్న పంపండి')}
                </AppButton>
              </AppCard>

              <AppCard>
                <Text style={styles.sectionTitle}>{t('Submit diagnosis / solution', 'సమాధానం సమర్పించండి')}</Text>
                <TextInput
                  label={t('Resolution notes', 'పరిష్కార వివరాలు')}
                  value={answer}
                  onChangeText={setAnswer}
                  multiline
                  numberOfLines={4}
                  mode="outlined"
                  style={styles.input}
                />
                <AppButton
                  disabled={busy || answer.trim().length < 5}
                  loading={busy}
                  onPress={() => runAction(() => expertApi.answerCase(item.id, answer.trim()))}
                >
                  {t('Submit answer', 'సమాధానం పంపండి')}
                </AppButton>
              </AppCard>

              <AppCard>
                <Text style={styles.sectionTitle}>{t('Voice message for farmer', 'రైతుకు వాయిస్ సందేశం')}</Text>
                <AppButton
                  mode={isRecording ? 'contained' : 'outlined'}
                  buttonColor={isRecording ? colors.danger : undefined}
                  disabled={busy}
                  loading={busy && !isRecording}
                  onPress={() => {
                    void toggleRecording();
                  }}
                >
                  {isRecording
                    ? t('Stop & upload voice note', 'ఆపి వాయిస్ అప్‌లోడ్ చేయండి')
                    : t('Record voice note', 'వాయిస్ నోట్ రికార్డ్ చేయండి')}
                </AppButton>
              </AppCard>
            </>
          ) : null}

          {history.length > 0 ? (
            <AppCard>
              <Text style={styles.sectionTitle}>{t('Case history', 'కేసు చరిత్ర')}</Text>
              {history.map((e) => (
                <View key={e.id} style={styles.historyItem}>
                  <Text style={styles.historyKind}>{e.kind}</Text>
                  {e.text ? <Text>{e.text}</Text> : null}
                  {e.mediaUrl ? (
                    <AppButton
                      mode="text"
                      onPress={() => {
                        void safeOpenUrl(e.mediaUrl, setError);
                      }}
                    >
                      {t('Play voice note / open media', 'వాయిస్ నోట్ / మీడియా తెరవండి')}
                    </AppButton>
                  ) : null}
                  <Text style={styles.time}>{new Date(e.createdAt).toLocaleString()}</Text>
                </View>
              ))}
            </AppCard>
          ) : null}
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.md, marginBottom: 2 },
  sectionTitle: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  historyItem: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  historyKind: { fontWeight: '600', color: colors.info, fontSize: 12 },
  time: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
