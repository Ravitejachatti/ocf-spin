import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { IconButton, Menu, Switch, Text, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ApiError } from '../../../src/api/client';
import { domainApi, CaseCategory, CaseItem, Crop, FarmLand } from '../../../src/api/domain';
import { useAuth } from '../../../src/auth/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { CaseDraft, EvidenceAsset, loadDrafts, removeDraft, saveDraft } from '../../../src/storage/draftStore';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';
import { config } from '../../../src/constants/config';
import { colors, radius, spacing, touchTarget, typography } from '../../../src/theme/tokens';

const STEP_LABELS = [
  { en: 'Details', te: 'వివరాలు' },
  { en: 'Problem', te: 'సమస్య' },
  { en: 'Evidence', te: 'సాక్ష్యం' },
  { en: 'Review', te: 'సమీక్ష' },
] as const;

export default function NewCase() {
  const { session } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; draftId?: string }>();
  const [draftId, setDraftId] = useState('');
  const [farms, setFarms] = useState<FarmLand[]>([]);
  const [categories, setCategories] = useState<CaseCategory[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [farmLandId, setFarmLandId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [cropId, setCropId] = useState('');
  const [cropName, setCropName] = useState('');
  const [relatedCaseId, setRelatedCaseId] = useState('');
  const [requestPriority, setRequestPriority] = useState(false);
  const [problem, setProblem] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<EvidenceAsset[]>([]);
  const [serverCaseId, setServerCaseId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [outboxNote, setOutboxNote] = useState('');
  const [step, setStep] = useState(0);

  const trimmedProblemLen = problem.trim().length;
  const problemValid = trimmedProblemLen >= config.minCaseProblemLength;
  const canContinue = step === 0
    ? !!farmLandId && !!categoryId
    : step === 1
      ? problemValid
      : true;
  const maxReached = photos.length >= config.maxCasePhotos;

  useEffect(() => {
    Promise.all([
      domainApi.farms(),
      domainApi.caseCategories(),
      domainApi.crops(),
      domainApi.cases(),
      session ? loadDrafts(session.accountKey) : Promise.resolve([]),
    ])
      .then(([farmItems, categoryItems, cropItems, caseItems, localDrafts]) => {
        setFarms(farmItems);
        setCategories(categoryItems);
        setCrops(cropItems);
        setCases(caseItems);
        if (params.from) setRelatedCaseId(params.from);
        const saved = params.draftId ? localDrafts.find((draftItem) => draftItem.id === params.draftId) : undefined;
        if (saved) {
          setDraftId(saved.id);
          setFarmLandId(saved.farmLandId);
          setCategoryId(saved.categoryId);
          setCropId(saved.cropId ?? '');
          setCropName(saved.cropName ?? '');
          setRelatedCaseId(saved.relatedCaseId ?? '');
          setRequestPriority(!!saved.requestPriority);
          setProblem(saved.problemDescription);
          setNotes(saved.evidenceNotes ?? '');
          setServerCaseId(saved.serverCaseId ?? '');
          setPhotos(saved.evidenceAssets ?? saved.evidenceUris.map((uri) => ({
            uri,
            name: uri.split('/').pop() ?? 'evidence',
            mimeType: 'image/jpeg',
          })));
        }
        setError('');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : t('Could not load case options.', 'కేసు ఎంపికలను లోడ్ చేయలేకపోయాము.')))
      .finally(() => setLoadingOptions(false));
  }, [params.from, params.draftId, session, t]);

  const draft = (overrides?: Partial<CaseDraft>): CaseDraft => ({
    id: draftId || `draft-${Date.now()}`,
    accountKey: session!.accountKey,
    farmLandId,
    categoryId,
    cropId: cropId || undefined,
    cropName: cropName || undefined,
    relatedCaseId: relatedCaseId || undefined,
    requestPriority,
    problemDescription: problem,
    evidenceNotes: notes,
    evidenceUris: photos.map((photo) => photo.uri),
    evidenceAssets: photos,
    serverCaseId: serverCaseId || undefined,
    status: 'draft',
    updatedAt: new Date().toISOString(),
    ...overrides,
  });

  const save = async () => {
    if (!session) return;
    setError('');
    try {
      const saved = draft();
      await saveDraft(saved);
      setDraftId(saved.id);
      setOutboxNote(t('Draft saved securely on this account.', 'డ్రాఫ్ట్ ఈ ఖాతాలో సురక్షితంగా సేవ్ చేయబడింది.'));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not save draft.', 'డ్రాఫ్ట్ సేవ్ చేయలేకపోయాము.'));
    }
  };

  const pickPhoto = async () => {
    if (maxReached) return;
    setError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t('Photo/video permission is denied.', 'ఫోటో/వీడియో అనుమతి నిరాకరించబడింది.'));
      return;
    }
    const remaining = config.maxCasePhotos - photos.length;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.7,
      allowsMultipleSelection: true,
      selectionLimit: remaining,
    });
    if (!result.canceled) {
      setPhotos((old) => {
        const existingUris = new Set(old.map((item) => item.uri));
        const additions = result.assets
          .filter((asset) => !existingUris.has(asset.uri))
          .map((asset) => ({
            uri: asset.uri,
            name: asset.fileName ?? asset.uri.split('/').pop() ?? 'evidence',
            mimeType: asset.mimeType ?? (asset.type === 'video' ? 'video/mp4' : 'image/jpeg'),
          }));
        return [...old, ...additions].slice(0, config.maxCasePhotos);
      });
    }
  };

  const removePhoto = (uri: string) => {
    setPhotos((old) => old.filter((photo) => photo.uri !== uri));
  };

  const caseBody = () => ({
    farmLandId,
    categoryId,
    cropId: cropId || undefined,
    cropName: cropName || undefined,
    relatedCaseId: relatedCaseId || undefined,
    requestPriority,
    problemDescription: problem,
    evidenceNotes: notes || undefined,
  });

  const uploadPhotos = async (id: string) => {
    let updated: CaseItem | null = null;
    for (const photo of photos) {
      updated = await domainApi.uploadEvidence(id, photo.uri, photo.name, photo.mimeType);
    }
    return updated;
  };

  const createAndSubmit = async () => {
    if (!session) return;
    setBusy(true);
    setError('');
    setOutboxNote('');
    let createdId = serverCaseId;
    try {
      if (!createdId) {
        const result = await domainApi.createCase(caseBody());
        createdId = result.id;
        setServerCaseId(createdId);
      }
      await uploadPhotos(createdId);
      const submitted = await domainApi.submitCase(createdId);
      if (draftId) {
        await removeDraft(session.accountKey, draftId);
      }
      setOutboxNote(t('Case submitted.', 'కేసు సమర్పించబడింది.'));
      router.replace({ pathname: routes.caseDetail, params: { id: submitted.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not submit case.', 'కేసు సమర్పించలేకపోయాము.'));
      if (!(e instanceof ApiError) || e.status === 0) {
        const saved = draft({ serverCaseId: createdId || undefined, status: 'submit-pending' });
        await saveDraft(saved);
        setDraftId(saved.id);
        setOutboxNote(t('Network result is uncertain. The draft is saved; retry it from the case list.', 'నెట్‌వర్క్ ఫలితం అనిశ్చితం. డ్రాఫ్ట్ సేవ్ అయింది; కేసు జాబితాలో మళ్లీ ప్రయత్నించండి.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const selectedFarm = farms.find((farm) => farm.id === farmLandId);
  const selectedCategory = categories.find((category) => category.id === categoryId);
  const selectedCrop = crops.find((crop) => crop.id === cropId);
  const selectedRelatedCase = cases.find((item) => item.id === relatedCaseId);

  if (loadingOptions) {
    return (
      <AppScreen>
        <LoadingState label={t('Loading case options…', 'కేసు ఎంపికలు లోడ్ అవుతున్నాయి…')} />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll contentStyle={styles.screenContent}>
      <StepProgress current={step} onSelect={(target) => {
        if (target < step) setStep(target);
      }} t={t} />

      {step === 0 ? (
        <AppCard style={styles.card}>
          <View style={styles.cardContent}>
            <Text variant="titleMedium" style={styles.sectionTitle}>{t('Parcel and crop', 'పరసెలు మరియు పంట')}</Text>
            <Text style={styles.sectionSubtitle}>
              {t('Tell us which parcel and issue category this case is about.', 'ఈ కేసు ఏ పరసెలు మరియు సమస్య వర్గానికి సంబంధించినదో తెలియజేయండి.')}
            </Text>

            {farms.length === 0 ? (
              <View style={styles.emptyBanner}>
                <MaterialCommunityIcons name="map-marker-plus-outline" size={24} color={colors.warning} />
                <View style={styles.emptyBannerText}>
                  <Text style={styles.emptyBannerTitle}>{t('No parcels added yet', 'ఇంకా పరసెలు జోడించబడలేదు')}</Text>
                  <Text style={styles.emptyBannerBody}>
                    {t('Add a farm parcel before creating a case.', 'కేసు సృష్టించే ముందు వ్యవసాయ పరసెలును జోడించండి.')}
                  </Text>
                </View>
                <AppButton mode="outlined" onPress={() => router.push(routes.parcels)}>
                  {t('Add parcel', 'పరసెలు జోడించండి')}
                </AppButton>
              </View>
            ) : (
              <SelectField
                label={t('Parcel', 'పరసెలు')}
                required
                placeholder={t('Choose a parcel', 'పరసెలు ఎంచుకోండి')}
                value={farmLandId}
                options={farms.map((f) => ({ id: f.id, label: f.label }))}
                onSelect={setFarmLandId}
              />
            )}

            <SelectField
              label={t('Category', 'వర్గం')}
              required
              placeholder={t('Choose a category', 'వర్గాన్ని ఎంచుకోండి')}
              value={categoryId}
              options={categories.map((c) => ({ id: c.id, label: c.name }))}
              onSelect={setCategoryId}
            />

            <SelectField
              label={t('Crop (optional)', 'పంట (ఐచ్ఛికం)')}
              placeholder={t('Select crop from list', 'జాబితా నుండి పంటను ఎంచుకోండి')}
              value={cropId}
              options={crops.map((c) => ({ id: c.id, label: c.name }))}
              onSelect={(value) => { setCropId(value); setCropName(''); }}
              onClear={() => setCropId('')}
            />

            {cropId ? null : (
              <TextInput
                mode="outlined"
                label={t('Or enter crop name', 'లేదా పంట పేరు నమోదు చేయండి')}
                value={cropName}
                onChangeText={setCropName}
                style={styles.field}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
            )}

            <SelectField
              label={t('Follow-up to (optional)', 'ఇంతకు ముందు కేసు (ఐచ్ఛికం)')}
              placeholder={t('None — new issue', 'ఏదీ లేదు — కొత్త సమస్య')}
              value={relatedCaseId}
              options={cases.map((item) => ({ id: item.id, label: item.caseNumber ?? item.id.slice(0, 8) }))}
              onSelect={setRelatedCaseId}
              onClear={() => setRelatedCaseId('')}
            />
            <Text style={styles.helper}>
              {t('Use follow-up only when this is about advice from an earlier case.', 'ఇది ఇంతకు ముందు కేసు సలహా గురించి ఉంటే మాత్రమే ఫాలో-అప్ ఎంచుకోండి.')}
            </Text>
          </View>
        </AppCard>
      ) : step === 1 ? (
        <AppCard style={styles.card}>
          <View style={styles.cardContent}>
            <Text variant="titleMedium" style={styles.sectionTitle}>{t('Describe the problem', 'సమస్యను వివరించండి')}</Text>
            <Text style={styles.sectionSubtitle}>
              {t('Share visible symptoms, when they started, and any treatments already tried.', 'కనిపిస్తున్న లక్షణాలు, అవి ఎప్పుడు మొదలయ్యాయి, మరియు ఇప్పటికే చేసిన చికిత్సలను వివరించండి.')}
            </Text>

            <TextInput
              mode="outlined"
              label={t('What is happening? *', 'ఏం జరుగుతోంది? *')}
              value={problem}
              onChangeText={setProblem}
              multiline
              numberOfLines={5}
              style={styles.textArea}
              outlineColor={colors.border}
              activeOutlineColor={colors.primary}
            />
            <View style={styles.counterRow}>
              <Text style={[styles.counterHint, problemValid ? styles.counterValid : styles.counterMuted]}>
                {problemValid
                  ? t('Looks good', 'సరిగ్గా ఉంది')
                  : t(`At least ${config.minCaseProblemLength} characters required`, `కనీసం ${config.minCaseProblemLength} అక్షరాలు అవసరం`)}
              </Text>
              <Text style={styles.counterMuted}>{trimmedProblemLen}</Text>
            </View>

            <TextInput
              mode="outlined"
              label={t('Notes (optional)', 'గమనికలు (ఐచ్ఛికం)')}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              style={styles.field}
              outlineColor={colors.border}
              activeOutlineColor={colors.primary}
            />
          </View>
        </AppCard>
      ) : step === 2 ? (
        <AppCard style={styles.card}>
          <View style={styles.cardContent}>
            <View style={styles.evidenceHeader}>
              <Text variant="titleMedium" style={styles.sectionTitle}>{t('Evidence', 'సాక్ష్యం')}</Text>
              <Text style={styles.evidenceCount}>
                {photos.length} / {config.maxCasePhotos}
              </Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              {t('Clear photos or short videos help experts diagnose the problem faster.', 'స్పష్టమైన ఫోటోలు లేదా చిన్న వీడియోలు నిపుణులకు సమస్యను త్వరగా గుర్తించడంలో సహాయపడతాయి.')}
            </Text>

            {photos.length === 0 ? (
              <Pressable
                style={({ pressed }) => [styles.dropzone, pressed && styles.dropzonePressed]}
                onPress={pickPhoto}
                accessibilityRole="button"
                accessibilityLabel={t('Add photos or videos', 'ఫోటోలు లేదా వీడియోలు జోడించండి')}
              >
                <MaterialCommunityIcons name="camera-plus-outline" size={32} color={colors.primary} />
                <Text style={styles.dropzoneTitle}>{t('Add photos or videos', 'ఫోటోలు లేదా వీడియోలు జోడించండి')}</Text>
                <Text style={styles.dropzoneHint}>
                  {t(`Up to ${config.maxCasePhotos} items`, `గరిష్టంగా ${config.maxCasePhotos} ఫైళ్లు`)}
                </Text>
              </Pressable>
            ) : (
              <>
                <View style={styles.photos}>
                  {photos.map((photo) => {
                    const isVideo = photo.mimeType?.startsWith('video/');
                    return (
                      <View key={photo.uri} style={styles.photoTile}>
                        {isVideo ? (
                          <View style={styles.videoTile}>
                            <MaterialCommunityIcons name="video-outline" size={28} color={colors.primary} />
                            <Text style={styles.videoLabel} numberOfLines={1}>{photo.name}</Text>
                          </View>
                        ) : (
                          <Image source={{ uri: photo.uri }} style={styles.photo} />
                        )}
                        <IconButton
                          icon="close"
                          size={16}
                          iconColor={colors.surface}
                          containerColor="rgba(22, 38, 30, 0.78)"
                          style={styles.removeBadge}
                          onPress={() => removePhoto(photo.uri)}
                          accessibilityLabel={t('Remove attachment', 'అటాచ్‌మెంట్ తొలగించండి')}
                        />
                      </View>
                    );
                  })}
                </View>
                <AppButton mode="outlined" disabled={maxReached} onPress={pickPhoto}>
                  {maxReached
                    ? t('Maximum attachments reached', 'గరిష్ట సంఖ్య పూర్తయింది')
                    : t('Add more photos or videos', 'మరిన్ని ఫోటోలు లేదా వీడియోలు జోడించండి')}
                </AppButton>
              </>
            )}

            <Text style={styles.helper}>
              {t('Evidence is optional. You can add it later from the case.', 'సాక్ష్యం ఐచ్ఛికం. తర్వాత కేసు నుండి జోడించవచ్చు.')}
            </Text>
          </View>
        </AppCard>
      ) : (
        <>
          <AppCard style={styles.card}>
            <View style={styles.cardContent}>
              <Text variant="titleMedium" style={styles.sectionTitle}>{t('Review your case', 'మీ కేసును సమీక్షించండి')}</Text>
              <ReviewRow label={t('Parcel', 'పరసెలు')} value={selectedFarm?.label ?? '—'} onEdit={() => setStep(0)} editLabel={t('Edit', 'మార్చు')} />
              <ReviewRow label={t('Category', 'వర్గం')} value={selectedCategory?.name ?? '—'} />
              {selectedCrop || cropName ? (
                <ReviewRow label={t('Crop', 'పంట')} value={selectedCrop?.name ?? cropName} />
              ) : null}
              {selectedRelatedCase ? (
                <ReviewRow
                  label={t('Follow-up to', 'ఇంతకు ముందు కేసు')}
                  value={selectedRelatedCase.caseNumber ?? selectedRelatedCase.id.slice(0, 8)}
                />
              ) : null}
              <View style={styles.reviewDivider} />
              <ReviewRow label={t('Problem', 'సమస్య')} value={problem.trim()} onEdit={() => setStep(1)} editLabel={t('Edit', 'మార్చు')} />
              {notes.trim() ? <ReviewRow label={t('Notes', 'గమనికలు')} value={notes.trim()} /> : null}
              <View style={styles.reviewDivider} />
              <ReviewRow
                label={t('Evidence', 'సాక్ష్యం')}
                value={photos.length > 0
                  ? t(`${photos.length} attached`, `${photos.length} జోడించబడ్డాయి`)
                  : t('None attached', 'ఏవీ లేవు')}
                onEdit={() => setStep(2)}
                editLabel={t('Edit', 'మార్చు')}
              />
              {photos.length > 0 ? (
                <View style={styles.reviewThumbs}>
                  {photos.map((photo) => (
                    photo.mimeType?.startsWith('video/') ? (
                      <View key={photo.uri} style={styles.reviewVideoThumb}>
                        <MaterialCommunityIcons name="video-outline" size={20} color={colors.primary} />
                      </View>
                    ) : (
                      <Image key={photo.uri} source={{ uri: photo.uri }} style={styles.reviewThumb} />
                    )
                  ))}
                </View>
              ) : null}
            </View>
          </AppCard>

          <AppCard style={styles.card}>
            <View style={styles.priorityCardContent}>
              <MaterialCommunityIcons name="alert-circle-outline" size={22} color={colors.warning} style={styles.priorityIcon} />
              <View style={styles.priorityText}>
                <Text style={styles.priorityTitle}>{t('Request priority review', 'ప్రాధాన్య సమీక్షను అభ్యర్థించండి')}</Text>
                <Text style={styles.priorityHelper}>
                  {t('Your request is reviewed by a Moderator or Administrator.', 'మీ అభ్యర్థనను మోడరేటర్ లేదా అడ్మినిస్ట్రేటర్ సమీక్షిస్తారు.')}
                </Text>
              </View>
              <Switch
                accessibilityLabel={t('Request priority review', 'ప్రాధాన్య సమీక్షను అభ్యర్థించండి')}
                value={requestPriority}
                onValueChange={setRequestPriority}
                color={colors.primary}
              />
            </View>
          </AppCard>
        </>
      )}

      {error ? (
        <View style={styles.feedbackCard}>
          <ErrorState label={error} />
        </View>
      ) : null}

      {outboxNote ? (
        <View style={styles.successBanner}>
          <MaterialCommunityIcons name="check-circle-outline" size={18} color={colors.success} />
          <Text style={styles.successText}>{outboxNote}</Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.footerActions}>
          {step > 0 ? (
            <AppButton mode="outlined" disabled={busy} style={styles.backButton} onPress={() => setStep((current) => current - 1)}>
              {t('Back', 'వెనుకకు')}
            </AppButton>
          ) : null}
          {step < 3 ? (
            <AppButton disabled={!canContinue} style={styles.primaryButton} onPress={() => setStep((current) => current + 1)}>
              {t('Continue', 'కొనసాగించండి')}
            </AppButton>
          ) : (
            <AppButton
              loading={busy}
              disabled={busy || !farmLandId || !categoryId || !problemValid}
              style={styles.primaryButton}
              onPress={createAndSubmit}
            >
              {t('Submit case', 'కేసు సమర్పించండి')}
            </AppButton>
          )}
        </View>
        {(step > 0 || farmLandId || categoryId || problem.trim()) ? (
          <AppButton mode="text" disabled={busy} onPress={save}>
            {t('Save draft', 'డ్రాఫ్ట్ సేవ్ చేయండి')}
          </AppButton>
        ) : null}
      </View>
    </AppScreen>
  );
}

function StepProgress({
  current,
  onSelect,
  t,
}: {
  current: number;
  onSelect: (index: number) => void;
  t: (en: string, te: string) => string;
}) {
  return (
    <View style={styles.progressWrap}>
      <View style={styles.progressBarTrack}>
        <View style={[styles.progressBarFill, { width: `${((current + 1) / STEP_LABELS.length) * 100}%` }]} />
      </View>
      <View style={styles.progressSteps}>
        {STEP_LABELS.map((item, index) => {
          const active = index === current;
          const completed = index < current;
          return (
            <Pressable
              key={item.en}
              style={styles.progressStep}
              disabled={!completed}
              onPress={() => onSelect(index)}
              accessibilityRole={completed ? 'button' : undefined}
            >
              <View style={[
                styles.stepDot,
                active && styles.stepDotActive,
                completed && styles.stepDotCompleted,
              ]}>
                {completed ? (
                  <MaterialCommunityIcons name="check" size={12} color={colors.surface} />
                ) : (
                  <Text style={[styles.stepDotText, active && styles.stepDotTextActive]}>{index + 1}</Text>
                )}
              </View>
              <Text style={[
                styles.stepLabel,
                active && styles.stepLabelActive,
                completed && styles.stepLabelCompleted,
              ]}>
                {t(item.en, item.te)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function SelectField({
  label,
  required,
  placeholder,
  value,
  options,
  onSelect,
  onClear,
}: {
  label: string;
  required?: boolean;
  placeholder: string;
  value: string;
  options: { id: string; label: string }[];
  onSelect: (value: string) => void;
  onClear?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.id === value)?.label;

  return (
    <View style={styles.selectWrap}>
      <Text style={styles.selectLabel}>
        {label}
        {required ? <Text style={styles.requiredMark}> *</Text> : null}
      </Text>
      <Menu
        visible={visible}
        onDismiss={() => setVisible(false)}
        anchor={
          <Pressable
            style={[styles.selectAnchor, visible && styles.selectAnchorFocused]}
            onPress={() => setVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={label}
          >
            <Text style={[styles.selectValue, !selected && styles.selectPlaceholder]} numberOfLines={1}>
              {selected ?? placeholder}
            </Text>
            <View style={styles.selectIcons}>
              {selected && onClear ? (
                <Pressable
                  onPress={onClear}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Clear ${label}`}
                >
                  <MaterialCommunityIcons name="close-circle-outline" size={18} color={colors.muted} />
                </Pressable>
              ) : null}
              <MaterialCommunityIcons name="chevron-down" size={20} color={colors.muted} />
            </View>
          </Pressable>
        }
      >
        {options.map((option) => (
          <Menu.Item
            key={option.id}
            title={option.label}
            leadingIcon={option.id === value ? 'check' : undefined}
            onPress={() => {
              onSelect(option.id);
              setVisible(false);
            }}
          />
        ))}
      </Menu>
    </View>
  );
}

function ReviewRow({
  label,
  value,
  onEdit,
  editLabel,
}: {
  label: string;
  value: string;
  onEdit?: () => void;
  editLabel?: string;
}) {
  return (
    <View style={styles.reviewRow}>
      <View style={styles.reviewRowHeader}>
        <Text style={styles.reviewLabel}>{label}</Text>
        {onEdit && editLabel ? (
          <Pressable onPress={onEdit} hitSlop={8} accessibilityRole="button">
            <Text style={styles.editLink}>{editLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.reviewValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: { paddingBottom: spacing.xxl },
  progressWrap: { marginBottom: spacing.lg },
  progressBarTrack: {
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  progressSteps: { flexDirection: 'row', justifyContent: 'space-between' },
  progressStep: { alignItems: 'center', flex: 1, gap: spacing.xs },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  stepDotCompleted: { borderColor: colors.primary, backgroundColor: colors.primary },
  stepDotText: { fontSize: 12, fontWeight: '600', color: colors.muted },
  stepDotTextActive: { color: colors.primary },
  stepLabel: { fontSize: 12, color: colors.muted },
  stepLabelActive: { color: colors.primary, fontWeight: '600' },
  stepLabelCompleted: { color: colors.ink },
  card: { marginBottom: spacing.md },
  cardContent: { padding: spacing.lg },
  sectionTitle: { color: colors.ink, fontWeight: '600', marginBottom: spacing.xs },
  sectionSubtitle: { color: colors.muted, fontSize: typography.label, lineHeight: 20, marginBottom: spacing.md },
  selectWrap: { marginBottom: spacing.md },
  selectLabel: { color: colors.ink, fontSize: typography.label, fontWeight: '500', marginBottom: spacing.xs },
  requiredMark: { color: colors.danger },
  selectAnchor: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectAnchorFocused: { borderColor: colors.primary },
  selectValue: { flex: 1, color: colors.ink, fontSize: typography.body },
  selectPlaceholder: { color: colors.muted },
  selectIcons: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  emptyBanner: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  emptyBannerText: { gap: 2 },
  emptyBannerTitle: { color: colors.ink, fontWeight: '600', fontSize: typography.label },
  emptyBannerBody: { color: colors.muted, fontSize: typography.label },
  field: { marginBottom: spacing.md, backgroundColor: colors.surface },
  textArea: { backgroundColor: colors.surface, minHeight: 120 },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  counterHint: { fontSize: 12 },
  counterValid: { color: colors.success, fontWeight: '500' },
  counterMuted: { fontSize: 12, color: colors.muted },
  evidenceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  evidenceCount: { fontSize: typography.label, fontWeight: '600', color: colors.primary },
  dropzone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.card,
    backgroundColor: colors.surfaceAlt,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  dropzonePressed: { backgroundColor: colors.primarySoft },
  dropzoneTitle: { color: colors.primary, fontWeight: '600', fontSize: typography.body },
  dropzoneHint: { color: colors.muted, fontSize: typography.label },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  photoTile: { position: 'relative' },
  photo: { width: 100, height: 100, borderRadius: radius.control, backgroundColor: colors.surfaceAlt },
  videoTile: {
    width: 100,
    height: 100,
    borderRadius: radius.control,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
    gap: spacing.xs,
  },
  videoLabel: { fontSize: 11, color: colors.primaryDark, textAlign: 'center' },
  removeBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    margin: 0,
    width: 24,
    height: 24,
  },
  helper: { color: colors.muted, fontSize: 13, marginTop: spacing.sm, lineHeight: 18 },
  reviewRow: { marginBottom: spacing.sm },
  reviewRowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewLabel: { fontSize: 12, color: colors.muted, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.4 },
  reviewValue: { fontSize: typography.body, color: colors.ink, marginTop: 2 },
  editLink: { fontSize: typography.label, color: colors.primary, fontWeight: '600' },
  reviewDivider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  reviewThumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  reviewThumb: { width: 56, height: 56, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt },
  reviewVideoThumb: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityCardContent: {
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  priorityIcon: { alignSelf: 'flex-start', marginTop: 2 },
  priorityText: { flex: 1, gap: 2 },
  priorityTitle: { color: colors.ink, fontSize: typography.body, fontWeight: '500' },
  priorityHelper: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  feedbackCard: { marginBottom: spacing.sm },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  successText: { flex: 1, color: colors.primaryDark, fontSize: typography.label },
  footer: { marginTop: spacing.sm },
  footerActions: { flexDirection: 'row', gap: spacing.sm },
  backButton: { flex: 1 },
  primaryButton: { flex: 2 },
});
