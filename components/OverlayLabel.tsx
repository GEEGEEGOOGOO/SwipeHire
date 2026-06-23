import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Typography } from '../constants/Theme';

interface Props {
  label: string;
  color: string;
}

export const OverlayLabel = ({ label, color }: Props) => {
  return (
    <View style={[styles.container, { borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
    borderWidth: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  text: {
    ...Typography.title,
    fontSize: 32,
    textTransform: 'uppercase',
    letterSpacing: 2,
    fontWeight: '900',
  },
});
