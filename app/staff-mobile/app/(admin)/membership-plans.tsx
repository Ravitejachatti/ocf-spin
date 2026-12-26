import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Switch, Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type { MembershipPlanItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminMembershipPlansScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [plans, setPlans] = useState<MembershipPlanItem[]>([]);
  const [required, setRequired] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [nameTe, setNameTe] = useState('');
  const [description, setDescription] = useState('');
  const [priceInr, setPriceInr] = useState('');
  const [periodDays, setPeriodDays] = useState('365');
  const [sortOrder, setSortOrder] = useState('0');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [planData, settings] = await Promise.all([
        adminApi.listPlans(),
        adminApi.getSettings().catch(() => null),
      ]);
      setPlans(planData);
      if (settings && typeof settings.membershipRequired === 'boolean') {
        setRequired(settings.membershipRequired);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load plans.', 'ప్లాన్స్ లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const clearForm = () => {
    setEditingId(null);
    setName('');
    setNameTe('');
    setDescription('');
    setPriceInr('');
    setPeriodDays('365');
    setSortOrder('0');
  };

  const startEdit = (p: MembershipPlanItem) => {
    setEditingId(p.id);
    setName(p.name);
    setNameTe(p.nameTe ?? '');
    setDescription(p.description ?? '');
    setPriceInr(String(p.priceInr));
    setPeriodDays(String(p.periodDays));
    setSortOrder(String(p.sortOrder ?? 0));
  };

  const onToggleRequired = async (next: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await adminApi.setMembershipRequired(next);
      setRequired(next);
      setInfo(t('Membership requirement updated.', 'సభ్యత్వ నిబంధన అప్‌డేట్ అయింది.'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to update switch.', 'మార్పు విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const onSavePlan = async () => {
    const price = Number(priceInr);
    const days = Number(periodDays);
    if (name.trim().length < 2 || !Number.isFinite(price) || price < 1 || !Number.isInteger(days) || days < 1) {
      setError(t('Enter name (min 2 chars), price (≥₹1), and period in days (≥1).', 'సరైన ప్లాన్ వివరాలు నమోదు చేయండి.'));
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const payload = {
        name: name.trim(),
        nameTe: nameTe.trim() || undefined,
        description: description.trim() || undefined,
        priceInr: price,
        periodDays: days,
        sortOrder: Number(sortOrder) || 0,
      };
      if (editingId) {
        await adminApi.updatePlan(editingId, payload);
        setInfo(t('Plan updated.', 'ప్లాన్ అప్‌డేట్ అయింది.'));
      } else {
        await adminApi.createPlan({ ...payload, isActive: true });
        setInfo(t('Plan created.', 'ప్లాన్ సృష్టించబడింది.'));
      }
      clearForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Save failed.', 'సేవ్ విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (p: MembershipPlanItem) => {
    setBusy(true);
    setError(null);
    try {
      await adminApi.updatePlan(p.id, { isActive: !p.isActive });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to toggle plan.', 'మార్పు విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Membership plans', 'సభ్యత్వ ప్లాన్స్')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}

      <AppCard>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{t('Require membership', 'సభ్యత్వం తప్పనిసరి')}</Text>
            <Text style={styles.meta}>{t('Turn off to allow free access to farm advice features.', 'ఆఫ్ చేస్తే అందరికీ ఉచితంగా ఉంటుంది.')}</Text>
          </View>
          <Switch value={required} disabled={busy} onValueChange={(v) => { void onToggleRequired(v); }} />
        </View>
      </AppCard>

      <AppCard>
        <Text style={styles.section}>{editingId ? t('Edit plan', 'ప్లాన్ సవరణ') : t('Create new plan', 'కొత్త ప్లాన్')}</Text>
        <TextInput label={t('Name (English)', 'పేరు (ఇంగ్లీష్)')} value={name} onChangeText={setName} mode="outlined" style={styles.input} />
        <TextInput label={t('Name (Telugu, optional)', 'పేరు (తెలుగు)')} value={nameTe} onChangeText={setNameTe} mode="outlined" style={styles.input} />
        <TextInput label={t('Description (optional)', 'వివరణ')} value={description} onChangeText={setDescription} multiline mode="outlined" style={styles.input} />
        <TextInput label={t('Price (₹)', 'ధర (₹)')} value={priceInr} onChangeText={setPriceInr} keyboardType="decimal-pad" mode="outlined" style={styles.input} />
        <TextInput label={t('Duration (days)', 'వ్యవధి (రోజులు)')} value={periodDays} onChangeText={setPeriodDays} keyboardType="number-pad" mode="outlined" style={styles.input} />
        <TextInput label={t('Sort order', 'క్రమ సంఖ్య')} value={sortOrder} onChangeText={setSortOrder} keyboardType="number-pad" mode="outlined" style={styles.input} />
        <View style={styles.actions}>
          <AppButton style={styles.flex} onPress={() => { void onSavePlan(); }} loading={busy} disabled={busy}>
            {editingId ? t('Save changes', 'సేవ్ చేయి') : t('Create plan', 'సృష్టించు')}
          </AppButton>
          {editingId ? (
            <AppButton style={styles.flex} mode="text" onPress={clearForm}>{t('Cancel', 'రద్దు')}</AppButton>
          ) : null}
        </View>
      </AppCard>

      {loading ? <LoadingState label={t('Loading plans...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && plans.length === 0 ? <EmptyState label={t('No plans created yet.', 'ప్లాన్స్ లేవు.')} /> : null}
      {plans.map((p) => (
        <AppCard key={p.id}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{p.name}{p.nameTe ? ` / ${p.nameTe}` : ''}</Text>
              <Text style={styles.meta}>₹{p.priceInr} · {p.periodDays} {t('days', 'రోజులు')}</Text>
              {p.description ? <Text style={styles.meta}>{p.description}</Text> : null}
              <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} />
            </View>
            <Switch value={p.isActive} disabled={busy} onValueChange={() => { void toggleActive(p); }} />
          </View>
          <AppButton mode="outlined" onPress={() => startEdit(p)}>{t('Edit', 'సవరించు')}</AppButton>
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  info: { color: colors.success, marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
