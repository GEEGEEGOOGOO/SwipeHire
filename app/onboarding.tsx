import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, Typography, Layout } from '../constants/Theme';
import { setOnboarded, saveUserProfile, getUserProfile } from '../utils/storage';
import { ResumeUploader } from '../components/ResumeUploader';

const ROLES = ['SDE 1', 'Web Developer', 'Full Stack Engineer', 'Frontend Developer', 'Backend Developer'];

export default function OnboardingScreen() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  useEffect(() => {
    getUserProfile().then(profile => {
      if (profile) {
        setName(profile.name);
        if (profile.roles && profile.roles.length > 0) {
          setSelectedRoles(profile.roles);
        }
      }
    });
  }, []);

  const handleNext = async () => {
    if (step === 1 && name.trim()) {
      setStep(2);
    } else if (step === 2 && selectedRoles.length > 0) {
      saveUserProfile({ name, roles: selectedRoles });
      setStep(3);
    } else if (step === 3) {
      await setOnboarded(true);
      router.replace('/(tabs)');
    }
  };

  const toggleRole = (role: string) => {
    if (selectedRoles.includes(role)) {
      setSelectedRoles(selectedRoles.filter(r => r !== role));
    } else {
      setSelectedRoles([...selectedRoles, role]);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Welcome to SwipeHire</Text>
      <Text style={styles.subtitle}>Let's get to know you first.</Text>
      
      <TextInput
        style={styles.input}
        placeholder="What's your name?"
        placeholderTextColor={Colors.textMuted}
        value={name}
        onChangeText={setName}
        autoFocus
      />
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Hi {name}!</Text>
      <Text style={styles.subtitle}>What roles are you looking for?</Text>
      
      <View style={styles.rolesContainer}>
        {ROLES.map(role => {
          const isSelected = selectedRoles.includes(role);
          return (
            <TouchableOpacity
              key={role}
              style={[styles.roleChip, isSelected && styles.roleChipSelected]}
              onPress={() => toggleRole(role)}
              activeOpacity={0.7}
            >
              <Text style={[styles.roleText, isSelected && styles.roleTextSelected]}>{role}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Almost done!</Text>
      <Text style={styles.subtitle}>Upload your resume to apply with one swipe.</Text>
      
      <ResumeUploader onUploadSuccess={() => {}} />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.content}>
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[
              styles.button, 
              ((step === 1 && !name.trim()) || (step === 2 && selectedRoles.length === 0)) && styles.buttonDisabled
            ]} 
            onPress={handleNext}
            disabled={(step === 1 && !name.trim()) || (step === 2 && selectedRoles.length === 0)}
          >
            <Text style={styles.buttonText}>{step === 3 ? "Let's Go!" : "Next"}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    padding: Layout.spacing.lg,
    justifyContent: 'center',
  },
  stepContainer: {
    width: '100%',
  },
  title: {
    ...Typography.hero,
    color: Colors.text,
    marginBottom: Layout.spacing.sm,
  },
  subtitle: {
    ...Typography.subtitle,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xl,
  },
  input: {
    backgroundColor: Colors.cardElevated,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    color: Colors.text,
    ...Typography.body,
    borderWidth: 1,
    borderColor: '#33334A',
  },
  rolesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.sm,
  },
  roleChip: {
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.pill,
    backgroundColor: Colors.cardElevated,
    borderWidth: 1,
    borderColor: '#33334A',
    marginBottom: Layout.spacing.sm,
    marginRight: Layout.spacing.sm,
  },
  roleChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  roleText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  roleTextSelected: {
    color: Colors.white,
    fontWeight: 'bold',
  },
  footer: {
    padding: Layout.spacing.lg,
  },
  button: {
    backgroundColor: Colors.primary,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.pill,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: Colors.cardElevated,
    opacity: 0.5,
  },
  buttonText: {
    ...Typography.subtitle,
    color: Colors.white,
  },
});
