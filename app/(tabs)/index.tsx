import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SwipeDeck } from '../../components/SwipeDeck';
import { MockJobs, Job } from '../../constants/MockJobs';
import { Colors, Typography, Layout } from '../../constants/Theme';
import { isOnboarded, getUserProfile } from '../../utils/storage';
import { getActiveDirectJobs } from '../../utils/employer';
import { router } from 'expo-router';

export default function SwipeScreen() {
  const insets = useSafeAreaInsets();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'live' | 'direct' | 'mock'>('mock');

  useEffect(() => {
    const init = async () => {
      const onboarded = await isOnboarded();
      if (!onboarded) {
        router.replace('/onboarding');
        return;
      }
      setIsReady(true);

      // Attempt to fetch real jobs based on user's preferred roles
      setIsLoading(true);
      try {
        await getUserProfile(); // Ensures a candidate session/profile exists before loading protected jobs.
        const directJobs = await getActiveDirectJobs();

        if (directJobs.length > 0) {
          setJobs(directJobs);
          setDataSource('direct');
        } else {
          // Fallback to mock data
          setJobs(MockJobs);
          setDataSource('mock');
        }
      } catch (error) {
        console.error('Failed to fetch real jobs, using mock data:', error);
        setJobs(MockJobs);
        setDataSource('mock');
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, []);

  if (!isReady) return null;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Layout.spacing.md) }]}>
        <Text style={styles.headerTitle}>SwipeHire</Text>
        <View style={styles.headerActions}>
          <View style={styles.badge}>
            <View style={[styles.dot, { backgroundColor: dataSource === 'mock' ? Colors.textMuted : Colors.success }]} />
            <Text style={styles.badgeText}>
              {isLoading ? 'Loading...' : dataSource === 'live' ? 'Live Jobs' : dataSource === 'direct' ? 'SwipeHire Direct' : 'Sample Jobs'}
            </Text>
          </View>
          <TouchableOpacity style={styles.employerButton} onPress={() => router.push('/employer')}>
            <Text style={styles.employerButtonText}>Employer</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.content}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Fetching fresh jobs for you...</Text>
          </View>
        ) : (
          <SwipeDeck jobs={jobs} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Layout.spacing.lg,
    paddingVertical: Layout.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    ...Typography.hero,
    color: Colors.primary,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Layout.borderRadius.pill,
    borderWidth: 1,
    borderColor: '#33334A',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  badgeText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  employerButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Layout.borderRadius.pill,
  },
  employerButtonText: {
    ...Typography.caption,
    color: Colors.white,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.md,
  },
});
