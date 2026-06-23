import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { Colors, Typography, Layout } from '../constants/Theme';

export const JobTag = ({ label }: { label: string }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.cardElevated,
    paddingHorizontal: Layout.spacing.sm,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.pill,
    marginRight: Layout.spacing.sm,
    marginBottom: Layout.spacing.sm,
    borderWidth: 1,
    borderColor: '#33334A',
  },
  text: {
    color: Colors.textSecondary,
    ...Typography.caption,
  },
});
