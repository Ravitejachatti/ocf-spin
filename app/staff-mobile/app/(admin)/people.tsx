import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { SegmentedButtons, Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type { MemberItem, StaffUserSummary, TemporaryPasswordResult } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminPeopleScreen() {
  const { t } = useI18n();
  const [tab, setTab] = useState<'users' | 'members'>('users');
  const [users, setUsers] = useState<StaffUserSummary[]>([]);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issuedTemp, setIssuedTemp] = useState<TemporaryPasswordResult | null>(null);
  const [freeUntil, setFreeUntil] = useState('');
  const [freeNote, setFreeNote] = useState('');
  const [grantTargetId, setGrantTargetId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [u, m] = await Promise.all([
        adminApi.listUsers().catch(() => []),
        adminApi.listMembers().catch(() => []),
      ]);
      setUsers(u);
      setMembers(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load people.', 'లోడ్ కాలేదు.'));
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

  const toggleActive = async (id: string, isActive: boolean) => {
    setBusyId(id);
    setError(null);
    try {
      await adminApi.setUserActive(id, !isActive);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to update user.', 'అప్‌డేట్ విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  const issueTempPassword = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const result = await adminApi.issueTemporaryPassword(id);
      setIssuedTemp(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to issue temporary password.', 'తాత్కాలిక పాస్‌వర్డ్ విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  const grantFree = async (userId: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(freeUntil.trim())) {
      setError(t('Enter expiry date as YYYY-MM-DD (e.g. 2027-03-31).', 'తేదీని YYYY-MM-DD రూపంలో నమోదు చేయండి.'));
      return;
    }
    setBusyId(userId);
    setError(null);
    try {
      await adminApi.grantFreeAccess(userId, freeUntil.trim(), freeNote.trim() || undefined);
      setGrantTargetId(null);
      setFreeUntil('');
      setFreeNote('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to grant free access.', 'ఉచిత యాక్సెస్ విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  const revokeFree = async (userId: string) => {
    setBusyId(userId);
    setError(null);
    try {
      await adminApi.revokeFreeAccess(userId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to revoke free access.', 'ఉచిత యాక్సెస్ రద్దు విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  const q = search.trim().toLowerCase();
  const filteredUsers = users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.mobileNumber.includes(q) || u.role.toLowerCase().includes(q));
  const filteredMembers = members.filter((m) => !q || m.name.toLowerCase().includes(q) || m.mobileNumber.includes(q));

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader title={t('People', 'వ్యక్తులు')} subtitle={t('Look up users, staff, and members.', 'వినియోగదారులు మరియు సభ్యుల వివరాలు.')} />
      <SegmentedButtons
        value={tab}
        onValueChange={(v) => setTab(v as 'users' | 'members')}
        buttons={[
          { value: 'users', label: t(`All Users (${users.length})`, `యూజర్లు (${users.length})`) },
          { value: 'members', label: t(`Members (${members.length})`, `సభ్యులు (${members.length})`) },
        ]}
        style={styles.seg}
      />
      <TextInput
        label={t('Search name, mobile, or role', 'పేరు లేదా మొబైల్ వెతకండి')}
        value={search}
        onChangeText={setSearch}
        mode="outlined"
        style={styles.search}
      />
      {error ? <ErrorState label={error} /> : null}
      {issuedTemp ? (
        <AppCard style={styles.tempCard}>
          <Text style={styles.tempTitle}>{t('One-time temporary password', 'తాత్కాలిక పాస్‌వర్డ్')}</Text>
          <Text style={styles.meta}>{issuedTemp.name}{issuedTemp.userCode ? ` (${issuedTemp.userCode})` : ''}</Text>
          <Text selectable style={styles.tempCode}>{issuedTemp.temporaryPassword}</Text>
          <Text style={styles.meta}>
            {t('Share this now. It is shown only once and must be changed on next login.', 'ఇప్పుడే పంపండి. ఇది ఒక్కసారి మాత్రమే కనిపిస్తుంది.')}
          </Text>
          <AppButton mode="outlined" onPress={() => setIssuedTemp(null)}>{t('Dismiss', 'మూసివేయండి')}</AppButton>
        </AppCard>
      ) : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}

      {tab === 'users' && !loading && filteredUsers.length === 0 ? <EmptyState label={t('No matching users.', 'యూజర్లు లేరు.')} /> : null}
      {tab === 'users' &&
        filteredUsers.map((u) => (
          <AppCard key={u.id}>
            <View style={styles.row}>
              <Text style={styles.name}>{u.name}</Text>
              <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} tone={u.isActive ? 'default' : 'danger'} />
            </View>
            <Text style={styles.meta}>{u.role} · {u.mobileNumber}{u.userCode ? ` · ${u.userCode}` : ''}</Text>
            <View style={styles.actions}>
              <AppButton
                style={styles.flex}
                mode="outlined"
                textColor={u.isActive ? colors.danger : colors.primary}
                disabled={busyId === u.id}
                onPress={() => toggleActive(u.id, u.isActive)}
              >
                {u.isActive ? t('Deactivate', 'నిష్క్రియం') : t('Activate', 'యాక్టివేట్')}
              </AppButton>
              {u.isActive ? (
                <AppButton
                  style={styles.flex}
                  mode="contained-tonal"
                  disabled={busyId === u.id}
                  onPress={() => issueTempPassword(u.id)}
                >
                  {t('Temp password', 'తాత్కాలిక పాస్')}
                </AppButton>
              ) : null}
            </View>
          </AppCard>
        ))}

      {tab === 'members' && !loading && filteredMembers.length === 0 ? <EmptyState label={t('No matching members.', 'సభ్యులు లేరు.')} /> : null}
      {tab === 'members' &&
        filteredMembers.map((m) => (
          <AppCard key={m.id}>
            <Text style={styles.name}>{m.name}</Text>
            <Text style={styles.meta}>{m.mobileNumber}{m.userCode ? ` · ${m.userCode}` : ''}</Text>
            <StatusBadge
              status={m.label ?? m.membershipStatus ?? (m.isActive ? 'ACTIVE' : 'INACTIVE')}
              tone={m.label === 'AWAITING' ? 'warning' : m.label === 'EXPIRED' || m.label === 'UNPAID' ? 'danger' : 'default'}
            />
            {m.paidUntil ? (
              <Text style={styles.meta}>{t('Paid until:', 'చెల్లింపు గడువు:')} {new Date(m.paidUntil).toLocaleDateString()}</Text>
            ) : null}
            {m.freeUntil ? (
              <Text style={styles.meta}>
                {t('Free until:', 'ఉచిత గడువు:')} {new Date(m.freeUntil).toLocaleDateString()}
                {m.freeNote ? ` · ${m.freeNote}` : ''}
              </Text>
            ) : null}
            {!m.paidUntil && !m.freeUntil && m.membershipExpiry ? (
              <Text style={styles.meta}>{t('Expiry:', 'గడువు:')} {new Date(m.membershipExpiry).toLocaleDateString()}</Text>
            ) : null}
            {grantTargetId === m.id ? (
              <View style={styles.grantBox}>
                <TextInput
                  label={t('Free access until (YYYY-MM-DD)', 'గడువు తేదీ (YYYY-MM-DD)')}
                  value={freeUntil}
                  onChangeText={setFreeUntil}
                  placeholder="2027-03-31"
                  mode="outlined"
                  style={styles.search}
                />
                <TextInput
                  label={t('Note (optional)', 'గమనిక (ఐచ్ఛికం)')}
                  value={freeNote}
                  onChangeText={setFreeNote}
                  mode="outlined"
                  style={styles.search}
                />
                <View style={styles.actions}>
                  <AppButton style={styles.flex} disabled={busyId === m.id} onPress={() => grantFree(m.id)}>
                    {t('Confirm grant', 'ఇవ్వండి')}
                  </AppButton>
                  <AppButton style={styles.flex} mode="text" onPress={() => setGrantTargetId(null)}>
                    {t('Cancel', 'రద్దు')}
                  </AppButton>
                </View>
              </View>
            ) : (
              <View style={styles.actions}>
                <AppButton style={styles.flex} mode="outlined" disabled={busyId === m.id} onPress={() => setGrantTargetId(m.id)}>
                  {t('Grant free access', 'ఉచిత యాక్సెస్')}
                </AppButton>
                <AppButton style={styles.flex} mode="text" textColor={colors.danger} disabled={busyId === m.id} onPress={() => revokeFree(m.id)}>
                  {t('Revoke free', 'రద్దు చేయి')}
                </AppButton>
              </View>
            )}
          </AppCard>
        ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  seg: { marginBottom: spacing.md },
  search: { backgroundColor: colors.surface, marginBottom: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontWeight: '700', color: colors.ink, fontSize: 15, flex: 1 },
  meta: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
  tempCard: { borderWidth: 1, borderColor: colors.warning, backgroundColor: colors.warningSoft },
  tempTitle: { fontWeight: '700', color: colors.warning },
  tempCode: { fontSize: 20, fontWeight: '700', color: colors.ink, marginVertical: spacing.xs, letterSpacing: 1 },
  grantBox: { marginTop: spacing.sm },
});
