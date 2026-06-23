import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from 'expo-router';
import { ApplicationRecord, getApplications } from '../../utils/storage';
import { Colors, Layout, Shadows, Typography } from '../../constants/Theme';
import { EmptyState } from '../../components/EmptyState';

type Filter = 'ALL' | 'SUBMITTED' | 'NEEDS_ACTION' | 'EXTERNAL' | 'FAILED';

const filters: { id: Filter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'SUBMITTED', label: 'Submitted' },
  { id: 'NEEDS_ACTION', label: 'Needs Action' },
  { id: 'EXTERNAL', label: 'External' },
  { id: 'FAILED', label: 'Failed' },
];

const statusLabel: Record<string, string> = {
  QUEUED: 'Queued',
  SUBMITTED: 'Submitted',
  SENT_BY_EMAIL: 'Sent by email',
  NEEDS_INFO: 'Needs information',
  NEEDS_EXTERNAL_APPLY: 'Needs external apply',
  UNSUPPORTED: 'Unsupported',
  FAILED: 'Failed',
};

const statusColor = (status: string) => {
  if (status === 'SUBMITTED' || status === 'SENT_BY_EMAIL') return Colors.success;
  if (status === 'NEEDS_INFO' || status === 'NEEDS_EXTERNAL_APPLY' || status === 'QUEUED') return '#F6C344';
  return Colors.danger;
};

const matchesFilter = (record: ApplicationRecord, filter: Filter) => {
  if (filter === 'ALL') return true;
  if (filter === 'SUBMITTED') return record.status === 'SUBMITTED' || record.status === 'SENT_BY_EMAIL';
  if (filter === 'NEEDS_ACTION') return record.status === 'NEEDS_INFO';
  if (filter === 'EXTERNAL') return record.status === 'NEEDS_EXTERNAL_APPLY';
  return record.status === 'FAILED' || record.status === 'UNSUPPORTED';
};

export default function ApplicationQueueScreen() {
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('ALL');

  const loadApplications = useCallback(async () => {
    setApplications(await getApplications());
  }, []);

  useFocusEffect(useCallback(() => { void loadApplications(); }, [loadApplications]));

  const visibleApplications = useMemo(
    () => applications.filter((record) => matchesFilter(record, filter)),
    [applications, filter],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadApplications();
    setRefreshing(false);
  };

  const continueApplication = async (record: ApplicationRecord) => {
    if (record.status === 'NEEDS_INFO') {
      Alert.alert('Complete your profile', `Add: ${(record.missingFields ?? []).join(', ')} in Profile, then swipe the job again.`);
      return;
    }
    if (record.status === 'NEEDS_EXTERNAL_APPLY' && record.job.applyUrl) {
      await WebBrowser.openBrowserAsync(record.job.applyUrl);
    }
  };

  const actionLabel = (record: ApplicationRecord) => {
    if (record.status === 'NEEDS_INFO') return 'Complete profile';
    if (record.status === 'NEEDS_EXTERNAL_APPLY') return 'Continue application';
    return null;
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.headerTitle}>Application Queue</Text>
      <FlatList
        data={filters}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filter, filter === item.id && styles.filterActive]}
            onPress={() => setFilter(item.id)}
          >
            <Text style={[styles.filterText, filter === item.id && styles.filterTextActive]}>{item.label}</Text>
          </TouchableOpacity>
        )}
      />
      {visibleApplications.length === 0 ? (
        <EmptyState
          icon="briefcase-outline"
          title={applications.length === 0 ? 'No application attempts yet' : 'Nothing in this view'}
          description={applications.length === 0 ? 'Swipe right on a job to create an application attempt.' : 'Choose another filter to see your other applications.'}
        />
      ) : (
        <FlatList
          data={visibleApplications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          renderItem={({ item }) => {
            const action = actionLabel(item);
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.jobHeading}>
                    <Text style={styles.company}>{item.job.company}</Text>
                    <Text style={styles.role}>{item.job.role}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: `${statusColor(item.status)}30` }]}>
                    <Text style={[styles.statusText, { color: statusColor(item.status) }]}>{statusLabel[item.status]}</Text>
                  </View>
                </View>
                <Text style={styles.location}>📍 {item.job.location}</Text>
                {item.errorMessage ? <Text style={styles.error}>{item.errorMessage}</Text> : null}
                {action ? (
                  <TouchableOpacity style={styles.actionButton} onPress={() => void continueApplication(item)}>
                    <Text style={styles.actionButtonText}>{action}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerTitle: { ...Typography.hero, color: Colors.text, paddingHorizontal: Layout.spacing.lg, paddingTop: Layout.spacing.md },
  filterList: { paddingHorizontal: Layout.spacing.lg, gap: Layout.spacing.sm, paddingVertical: Layout.spacing.md },
  filter: { borderWidth: 1, borderColor: '#33334A', borderRadius: Layout.borderRadius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  filterActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { ...Typography.caption, color: Colors.textSecondary },
  filterTextActive: { color: Colors.white, fontWeight: '700' },
  list: { padding: Layout.spacing.lg, paddingTop: 0 },
  card: { backgroundColor: Colors.cardElevated, borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.md, marginBottom: Layout.spacing.md, borderWidth: 1, borderColor: '#33334A', ...Shadows.card },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: Layout.spacing.sm },
  jobHeading: { flex: 1 },
  company: { ...Typography.caption, color: Colors.textSecondary, marginBottom: 3 },
  role: { ...Typography.title, color: Colors.primary, fontSize: 18 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, alignSelf: 'flex-start' },
  statusText: { ...Typography.caption, fontWeight: '700' },
  location: { ...Typography.caption, color: Colors.textMuted, marginTop: Layout.spacing.md },
  error: { ...Typography.caption, color: Colors.danger, marginTop: Layout.spacing.sm },
  actionButton: { backgroundColor: Colors.primary, alignSelf: 'flex-start', borderRadius: Layout.borderRadius.pill, paddingHorizontal: 14, paddingVertical: 9, marginTop: Layout.spacing.md },
  actionButtonText: { ...Typography.caption, color: Colors.white, fontWeight: '700' },
});
