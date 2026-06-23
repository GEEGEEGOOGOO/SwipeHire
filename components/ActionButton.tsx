import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Layout } from '../constants/Theme';
import * as Haptics from 'expo-haptics';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  onPress: () => void;
  size?: number;
}

export const ActionButton = ({ icon, color, onPress, size = 32 }: Props) => {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <TouchableOpacity 
      style={[styles.button, { borderColor: color }]} 
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Ionicons name={icon} size={size} color={color} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginHorizontal: Layout.spacing.sm,
  },
});
