import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Image, Linking, StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { domainApi, CaseItem, CaseEvent } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { statusLabels } from '../../../src/components/ui/statusLabels';
import { routes } from '../../../src/constants/routes';
import { colors, spacing } from '../../../src/theme/tokens';

interface EvidenceAsset {
  uri: string;
  name: string;
  mimeType: string;
}

export default function CaseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [item, setItem] = useState<CaseItem | null>(null);
  const [history, setHistory] = useState<CaseEvent[]>([]);
  const [answer, setAnswer] = useState('');
  const [practiceNote, setPracticeNote] = useState('');
  const [evidenceAssets, setEvidenceAssets] = useState<EvidenceAsset[]>([]);
  const [practiceAssets, setPracticeAssets] = useState<EvidenceAsset[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [caseItem, caseHistory] = await Promise.all([domainApi.case(id), domainApi.history(id)]);
      setItem(caseItem);
      setHistory(caseHistory);
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not load case.', 'కేసును లోడ్ చేయలేకపోయాము.'));
    }
  };

  useEffect(() => {
    void Promise.all([domainApi.case(id), domainApi.history(id)])
      .then(([caseItem, caseHistory]) => {
        setItem(caseItem);
        setHistory(caseHistory);
        setError('');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : t('Could not load case.', 'కేసును లోడ్ చేయలేకపోయాము.')));
  }, [id, t]);

  const act = async (fn: () => Promise<CaseItem>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('The action could not be completed.', 'చర్యను పూర్తి చేయలేకపోయాము.'));
    } finally {
      setBusy(false);
    }
  };

  const pickAssets = async (onPick: (assets: EvidenceAsset[]) => void) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t('Photo/video permission is denied.', 'ఫోటో/వీడియో అనుమతి నిరాకరించబడింది.'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.7,
      allowsMultipleSelection: true,
      selectionLimit: 4,
    });
    if (!result.canceled) {
      onPick(result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.fileName ?? asset.uri.split('/').pop() ?? 'evidence',
        mimeType: asset.mimeType ?? (asset.type === 'video' ? 'video/mp4' : 'image/jpeg'),
      })));
    }
  };

  const uploadAssets = async (assets: EvidenceAsset[]) => {
    for (const asset of assets) await domainApi.uploadEvidence(id, asset.uri, asset.name, asset.mimeType);
  };

  const removeEvidence = (url: string) => {
    Alert.alert(
      t('Remove evidence?', 'సాక్ష్యాన్ని తీసివేయాలా?'),
      t('This evidence will be removed from the case.', 'ఈ సాక్ష్యం కేసు నుండి తీసివేయబడుతుంది.'),
      [
        { text: t('Cancel', 'రద్దు'), style: 'cancel' },
        { text: t('Remove', 'తీసివేయి'), style: 'destructive', onPress: () => void act(() => domainApi.removeEvidence(id, url)) },
      ],
    );
  };

  const savePracticeDone = () => act(async () => {
    await uploadAssets(practiceAssets);
    const result = await domainApi.practiceDone(id, practiceNote.trim(), practiceAssets.length);
    setPracticeNote('');
    setPracticeAssets([]);
    return result;
  });

  if (!item) {
    return (
      <AppScreen>
        {error ? (
          <>
            <ErrorState label={error} />
            <AppButton mode="outlined" onPress={() => void load()}>{t('Retry', 'మళ్లీ ప్రయత్నించండి')}</AppButton>
          </>
        ) : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <ScreenHeader title={item.caseNumber ?? t('Case draft', 'కేసు డ్రాఫ్ట్')} />
      <StatusBadge status={item.status} />
      {item.isPriority ? <Text style={styles.priority}>{t('Priority review requested', 'ప్రాధాన్య సమీక్ష అభ్యర్థించబడింది')}</Text> : null}
      {item.relatedCase ? <Text>{t('Follow-up to', 'ఇంతకు ముందు కేసు')}: {item.relatedCase.caseNumber ?? item.relatedCase.id.slice(0, 8)}</Text> : null}
      <Text style={styles.problem}>{item.problemDescription}</Text>
      {item.evidenceNotes ? <AppCard><View style={styles.cardContent}><Text variant="titleMedium">{t('Evidence notes', 'సాక్ష్య గమనికలు')}</Text><Text>{item.evidenceNotes}</Text></View></AppCard> : null}

      {item.evidenceMediaUrls.length > 0 ? (
        <AppCard><View style={styles.cardContent}>
          <Text variant="titleMedium">{t('Evidence', 'సాక్ష్యం')}</Text>
          {item.evidenceMediaUrls.map((url) => (
            <View key={url} style={styles.evidenceItem}>
              {isImageUrl(url) ? (
                <Image source={{ uri: url }} style={styles.evidenceImage} />
              ) : (
                <AppButton mode="outlined" onPress={() => void Linking.openURL(url)}>
                  {t('Open video / file', 'వీడియో / ఫైల్ తెరవండి')}
                </AppButton>
              )}
              {item.status !== 'CLOSED' ? <AppButton mode="text" onPress={() => removeEvidence(url)}>{t('Remove', 'తీసివేయి')}</AppButton> : null}
            </View>
          ))}
        </View></AppCard>
      ) : null}

      {item.status !== 'CLOSED' ? (
        <AppCard><View style={styles.cardContent}>
          <AppButton mode="outlined" onPress={() => void pickAssets(setEvidenceAssets)}>{t('Add evidence', 'సాక్ష్యం జోడించండి')}</AppButton>
          {evidenceAssets.map((asset) => <Text key={asset.uri}>{asset.name}</Text>)}
          <AppButton loading={busy} disabled={busy || evidenceAssets.length === 0} onPress={() => void act(async () => {
            await uploadAssets(evidenceAssets);
            setEvidenceAssets([]);
            return domainApi.case(id);
          })}>{t('Upload evidence', 'సాక్ష్యం అప్‌లోడ్ చేయండి')}</AppButton>
        </View></AppCard>
      ) : null}

      {item.status === 'DRAFT' ? (
        <AppCard><View style={styles.cardContent}>
          <Text>{t('This case is still a draft.', 'ఈ కేసు ఇంకా డ్రాఫ్ట్‌లో ఉంది.')}</Text>
          <AppButton loading={busy} disabled={busy} onPress={() => void act(() => domainApi.submitCase(item.id))}>{t('Submit case', 'కేసు సమర్పించండి')}</AppButton>
        </View></AppCard>
      ) : null}

      {item.status === 'WAITING_FARMER' && item.followUpQuestion ? (
        <AppCard><View style={styles.cardContent}>
          <Text variant="titleMedium">{t('Follow-up question', 'ఫాలో-అప్ ప్రశ్న')}</Text>
          <Text>{item.followUpQuestion}</Text>
          <TextInput label={t('Your answer', 'మీ సమాధానం')} value={answer} onChangeText={setAnswer} multiline style={styles.field} />
          <AppButton loading={busy} disabled={busy || !answer.trim()} onPress={() => void act(() => domainApi.respondFollowUp(item.id, answer))}>{t('Send answer', 'సమాధానం పంపండి')}</AppButton>
        </View></AppCard>
      ) : null}

      {item.status === 'ANSWERED' && item.resolutionNotes ? (
        <>
          <AppCard><View style={styles.cardContent}>
            <Text variant="titleMedium">{t('Resolution', 'పరిష్కారం')}</Text>
            <Text>{item.resolutionNotes}</Text>
            <View style={styles.row}>
              <AppButton disabled={busy} onPress={() => void act(() => domainApi.confirm(item.id))}>{t('Confirm resolved', 'పరిష్కారమని నిర్ధారించండి')}</AppButton>
              <AppButton mode="outlined" disabled={busy} onPress={() => void act(() => domainApi.dispute(item.id))}>{t('Dispute', 'వివాదం')}</AppButton>
            </View>
          </View></AppCard>
          <AppCard><View style={styles.cardContent}>
            <Text variant="titleMedium">{t('Tell the expert what you have done', 'మీరు ఏమి చేశారో నిపుణుడికి చెప్పండి')}</Text>
            <TextInput label={t('What did you do, and when?', 'మీరు ఏమి చేశారు, ఎప్పుడు?')} value={practiceNote} onChangeText={setPracticeNote} multiline style={styles.field} />
            <AppButton mode="outlined" onPress={() => void pickAssets(setPracticeAssets)}>{t('Add new photos or videos', 'కొత్త ఫోటోలు లేదా వీడియోలు జోడించండి')}</AppButton>
            {practiceAssets.map((asset) => <Text key={asset.uri}>{asset.name}</Text>)}
            <AppButton loading={busy} disabled={busy || practiceNote.trim().length < 2} onPress={savePracticeDone}>{t('I have done this', 'నేను ఇది చేశాను')}</AppButton>
          </View></AppCard>
        </>
      ) : null}

      {(item.status === 'CLOSED' || item.status === 'FARMER_CONFIRMED') ? (
        <AppButton mode="outlined" onPress={() => router.push({ pathname: routes.newCase, params: { from: item.id } })}>{t('Advice did not work? Create a follow-up', 'సలహా పని చేయలేదా? ఫాలో-అప్ సృష్టించండి')}</AppButton>
      ) : null}

      {item.knowledgeArticle?.status === 'PUBLISHED' ? (
        <AppCard><View style={styles.cardContent}><Text>{t('A guide was created from this case.', 'ఈ కేసు నుండి ఒక మార్గదర్శి సృష్టించబడింది.')}</Text><Text>{item.knowledgeArticle.title}</Text></View></AppCard>
      ) : null}

      {error ? <ErrorState label={error} /> : null}
      <Text variant="titleMedium" style={styles.historyTitle}>{t('History', 'చరిత్ర')}</Text>
      {history.map((event) => (
        <View key={event.id} style={styles.event}>
          <Text>{statusLabels[event.kind]
            ? t(statusLabels[event.kind].en, statusLabels[event.kind].te)
            : event.kind}</Text>
          {event.text ? <Text>{event.text}</Text> : null}
          {event.mediaUrl ? (
            <AppButton mode="outlined" onPress={() => void Linking.openURL(event.mediaUrl!)}>
              {event.kind === 'EXPERT_VOICE'
                ? t('Play voice message', 'వాయిస్ సందేశం వినండి')
                : t('Open media', 'మీడియా తెరవండి')}
            </AppButton>
          ) : null}
          {event.actorName ? <Text style={styles.actor}>{event.actorName}</Text> : null}
        </View>
      ))}
    </AppScreen>
  );
}

function isImageUrl(url: string) {
  return /\.(jpe?g|png|webp)(?:\?|$)/i.test(url);
}

const styles = StyleSheet.create({
  priority: { color: colors.warning, marginTop: spacing.sm },
  problem: { marginTop: spacing.md, marginBottom: spacing.md },
  cardContent: { padding: spacing.md },
  field: { marginVertical: spacing.sm, backgroundColor: colors.surface },
  row: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between', marginTop: spacing.sm },
  evidenceItem: { marginTop: spacing.sm },
  evidenceImage: { width: '100%', height: 180, borderRadius: 8 },
  historyTitle: { marginTop: spacing.sm },
  event: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 10 },
  actor: { color: colors.muted },
});
