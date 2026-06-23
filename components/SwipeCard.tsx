import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  interpolate, 
  withSpring, 
  runOnJS,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';
import { Job } from '../constants/MockJobs';
import { Colors, Typography, Layout, Shadows } from '../constants/Theme';
import { JobTag } from './JobTag';
import { OverlayLabel } from './OverlayLabel';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.3;

interface Props {
  job: Job;
  isFirst: boolean;
  swipeAnim: SharedValue<number>;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

export const SwipeCard = ({ job, isFirst, swipeAnim, onSwipeLeft, onSwipeRight }: Props) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .enabled(isFirst)
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
      swipeAnim.value = event.translationX; // pass out to deck
    })
    .onEnd((event) => {
      if (event.translationX > SWIPE_THRESHOLD) {
        translateX.value = withSpring(SCREEN_WIDTH * 1.5, { velocity: event.velocityX });
        runOnJS(onSwipeRight)();
      } else if (event.translationX < -SWIPE_THRESHOLD) {
        translateX.value = withSpring(-SCREEN_WIDTH * 1.5, { velocity: event.velocityX });
        runOnJS(onSwipeLeft)();
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        swipeAnim.value = withSpring(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    const rotate = interpolate(translateX.value, [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2], [-15, 0, 15], Extrapolation.CLAMP);
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate}deg` },
      ],
    };
  });

  const nopeOpacity = useAnimatedStyle(() => {
    return {
      opacity: interpolate(translateX.value, [0, -SCREEN_WIDTH / 4], [0, 1], Extrapolation.CLAMP)
    };
  });

  const appliedOpacity = useAnimatedStyle(() => {
    return {
      opacity: interpolate(translateX.value, [0, SCREEN_WIDTH / 4], [0, 1], Extrapolation.CLAMP)
    };
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.card, isFirst && animatedStyle]}>
        
        <View style={styles.content}>
          <Text style={styles.company} numberOfLines={1}>{job.company}</Text>
          <Text style={styles.role} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{job.role}</Text>
          <Text style={styles.location} numberOfLines={1}>📍 {job.location}</Text>
          <Text style={styles.salary}>💰 {job.salary}</Text>
          <Text style={styles.details}>🕐 {job.type} • {job.experience}</Text>
          <Text style={styles.details}>📅 {job.postedAt}</Text>
          
          <View style={styles.tagsContainer}>
            {job.skills.map((skill, index) => (
              <JobTag key={index} label={skill} />
            ))}
          </View>
          
          <Text style={styles.applicants}>👥 {job.applicants} applicants</Text>
        </View>

        {isFirst && (
          <>
            <Animated.View style={[styles.overlayWrapper, styles.nopeOverlay, nopeOpacity]}>
              <OverlayLabel label="NOPE" color={Colors.danger} />
            </Animated.View>
            <Animated.View style={[styles.overlayWrapper, styles.appliedOverlay, appliedOpacity]}>
              <OverlayLabel label="APPLY" color={Colors.success} />
            </Animated.View>
          </>
        )}

      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_HEIGHT * 0.62,
    backgroundColor: Colors.cardElevated,
    borderRadius: Layout.borderRadius.xl,
    padding: Layout.spacing.lg,
    ...Shadows.card,
    borderWidth: 1,
    borderColor: '#33334A',
  },
  content: {
    flex: 1,
  },
  company: {
    ...Typography.title,
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  role: {
    ...Typography.hero,
    fontSize: 24,
    color: Colors.primary,
    marginBottom: Layout.spacing.md,
  },
  location: {
    ...Typography.subtitle,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  salary: {
    ...Typography.subtitle,
    color: Colors.success,
    marginBottom: Layout.spacing.xs,
  },
  details: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Layout.spacing.md,
    marginBottom: Layout.spacing.lg,
  },
  applicants: {
    ...Typography.caption,
    color: Colors.textMuted,
    position: 'absolute',
    bottom: 0,
  },
  overlayWrapper: {
    position: 'absolute',
    top: 50,
    zIndex: 2,
    transform: [{ rotate: '-15deg' }],
  },
  nopeOverlay: {
    right: 30,
    transform: [{ rotate: '15deg' }],
  },
  appliedOverlay: {
    left: 30,
    transform: [{ rotate: '-15deg' }],
  },
});
