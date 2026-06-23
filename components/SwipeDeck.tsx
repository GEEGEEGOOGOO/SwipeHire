import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import { useSharedValue, withSpring, runOnJS } from 'react-native-reanimated';
import * as WebBrowser from 'expo-web-browser';
import { Job } from '../constants/MockJobs';
import { SwipeCard } from './SwipeCard';
import { EmptyState } from './EmptyState';
import { ActionButton } from './ActionButton';
import { Colors, Layout, Typography } from '../constants/Theme';
import { getUserId } from '../utils/storage';
import { ConfettiAnimation } from './ConfettiAnimation';
import { applyToJob, formatMissingFields } from '../utils/ApplyService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Props {
  jobs: Job[];
  onFinish?: () => void;
}

export const SwipeDeck = ({ jobs, onFinish }: Props) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const [isApplying, setIsApplying] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState<string | null>(null);
  
  const swipeAnim = useSharedValue(0);

  const handleSwipeLeft = useCallback(() => {
    setHistory(prev => [...prev, currentIndex]);
    setCurrentIndex(prev => prev + 1);
    swipeAnim.value = 0;
  }, [currentIndex]);

  const handleSwipeRight = useCallback(async () => {
    if (isApplying) return;
    const job = jobs[currentIndex];
    setIsApplying(true);
    setApplicationMessage('Applying…');

    try {
      const userId = await getUserId();
      const result = await applyToJob(userId, job);
      const messages = {
        SUBMITTED: 'Application submitted',
        SENT_BY_EMAIL: 'Application sent by email',
        NEEDS_INFO: `Add ${formatMissingFields(result.missingFields)} to apply`,
        NEEDS_EXTERNAL_APPLY: 'Complete the application on the employer site',
        UNSUPPORTED: 'This job cannot be applied to through SwipeHire',
        FAILED: result.errorMessage || 'Application failed',
        QUEUED: 'Application queued',
      };
      setApplicationMessage(messages[result.status]);

      if (result.status === 'SUBMITTED' || result.status === 'SENT_BY_EMAIL') {
        setShowConfetti(true);
      }
      if (result.status === 'NEEDS_EXTERNAL_APPLY' && result.applyUrl) {
        await WebBrowser.openBrowserAsync(result.applyUrl);
      }
    } finally {
      setHistory(prev => [...prev, currentIndex]);
      setCurrentIndex(prev => prev + 1);
      swipeAnim.value = 0;
      setIsApplying(false);
    }
  }, [currentIndex, isApplying, jobs, swipeAnim]);

  const handleUndo = useCallback(() => {
    if (history.length > 0) {
      const lastIndex = history[history.length - 1];
      setHistory(prev => prev.slice(0, -1));
      setCurrentIndex(lastIndex);
      swipeAnim.value = 0;
    }
  }, [history]);

  const triggerSwipeLeft = () => {
    if (isApplying) return;
    swipeAnim.value = withSpring(-SCREEN_WIDTH * 1.5, {}, () => {
      runOnJS(handleSwipeLeft)();
    });
  };

  const triggerSwipeRight = () => {
    if (isApplying) return;
    swipeAnim.value = withSpring(SCREEN_WIDTH * 1.5, {}, () => {
      runOnJS(handleSwipeRight)();
    });
  };

  if (currentIndex >= jobs.length) {
    return (
      <EmptyState
        icon="sad-outline"
        title="Sorry, there are no more jobs"
        description="We've run out of jobs related to your roles. Try refreshing later or update your profile."
        buttonText="Refresh Deck"
        onButtonPress={() => {
          setCurrentIndex(0);
          setHistory([]);
          if (onFinish) onFinish();
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      {showConfetti && <ConfettiAnimation onComplete={() => setShowConfetti(false)} />}
      {applicationMessage && (
        <View style={styles.applicationBanner} pointerEvents="none">
          <Text style={styles.applicationBannerText}>{applicationMessage}</Text>
        </View>
      )}
      
      <View style={styles.deckContainer}>
        {jobs.map((job, index) => {
          if (index < currentIndex || index > currentIndex + 2) return null;
          
          const isFirst = index === currentIndex;
          
          return (
            <SwipeCard
              key={job.id}
              job={job}
              isFirst={isFirst}
              swipeAnim={swipeAnim}
              onSwipeLeft={handleSwipeLeft}
              onSwipeRight={handleSwipeRight}
            />
          );
        }).reverse()}
      </View>

      <View style={styles.actionsContainer}>
        <ActionButton icon="close" color={Colors.danger} onPress={triggerSwipeLeft} size={40} />
        <ActionButton icon="refresh" color={Colors.textSecondary} onPress={handleUndo} size={28} />
        <ActionButton icon={isApplying ? 'hourglass' : 'checkmark'} color={Colors.success} onPress={triggerSwipeRight} size={40} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deckContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    width: '100%',
    paddingBottom: 40,
    paddingTop: 20,
  },
  applicationBanner: {
    position: 'absolute',
    top: 12,
    left: 20,
    right: 20,
    zIndex: 10,
    backgroundColor: Colors.cardElevated,
    borderColor: '#33334A',
    borderWidth: 1,
    borderRadius: Layout.borderRadius.md,
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
  },
  applicationBannerText: {
    ...Typography.body,
    color: Colors.text,
    textAlign: 'center',
  },
});
