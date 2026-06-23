import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Colors, Layout, Typography } from '../../constants/Theme';
import { getApplications, getUserProfile, saveUserProfile, UserProfile } from '../../utils/storage';
import { ResumeUploader } from '../../components/ResumeUploader';

const emptyProfile: UserProfile = { name: '', roles: [] };

export default function ProfileScreen() {
  const [profile, setProfile] = useState<UserProfile>(emptyProfile);
  const [applicationCount, setApplicationCount] = useState(0);
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    const [savedProfile, applications] = await Promise.all([getUserProfile(), getApplications()]);
    if (savedProfile) setProfile(savedProfile);
    setApplicationCount(applications.length);
  }, []);

  useFocusEffect(useCallback(() => { void loadProfile(); }, [loadProfile]));

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setProfile((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if (!profile.name.trim()) {
      Alert.alert('Name required', 'Add your full name before saving your profile.');
      return;
    }
    setSaving(true);
    try {
      await saveUserProfile({ ...profile, name: profile.name.trim(), fullName: profile.name.trim() });
      Alert.alert('Profile saved', 'Your updated details will be used for future application attempts.');
    } catch {
      Alert.alert('Could not save profile', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.header}>Candidate Profile</Text>
        <Text style={styles.helper}>Keep this accurate. SwipeHire only submits the details you save here.</Text>

        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{applicationCount}</Text>
          <Text style={styles.statLabel}>Application attempts</Text>
        </View>

        <Text style={styles.sectionTitle}>Application details</Text>
        <Field label="Full name" value={profile.name} onChangeText={(value) => update('name', value)} />
        <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={profile.email ?? ''} onChangeText={(value) => update('email', value)} />
        <Field label="Phone" keyboardType="phone-pad" value={profile.phone ?? ''} onChangeText={(value) => update('phone', value)} />
        <Field label="Location" value={profile.location ?? ''} onChangeText={(value) => update('location', value)} />
        <Field label="Portfolio URL" keyboardType="url" autoCapitalize="none" value={profile.portfolioUrl ?? ''} onChangeText={(value) => update('portfolioUrl', value)} />
        <Field label="GitHub URL" keyboardType="url" autoCapitalize="none" value={profile.githubUrl ?? ''} onChangeText={(value) => update('githubUrl', value)} />
        <Field label="LinkedIn URL" keyboardType="url" autoCapitalize="none" value={profile.linkedinUrl ?? ''} onChangeText={(value) => update('linkedinUrl', value)} />

        <Text style={styles.sectionTitle}>Work preferences</Text>
        <Field label="Notice period" value={profile.noticePeriod ?? ''} onChangeText={(value) => update('noticePeriod', value)} />
        <Field label="Expected salary" value={profile.expectedSalary ?? ''} onChangeText={(value) => update('expectedSalary', value)} />
        <Field label="Work authorization" value={profile.workAuthorization ?? ''} onChangeText={(value) => update('workAuthorization', value)} />

        <Text style={styles.sectionTitle}>Resume</Text>
        <ResumeUploader onUploadSuccess={loadProfile} />

        <TouchableOpacity style={[styles.saveButton, saving && styles.saveButtonDisabled]} onPress={() => void save()} disabled={saving}>
          <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save profile'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} placeholder={label} placeholderTextColor={Colors.textMuted} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.spacing.lg, paddingBottom: 44 },
  header: { ...Typography.hero, color: Colors.text },
  helper: { ...Typography.body, color: Colors.textSecondary, marginTop: 6, marginBottom: Layout.spacing.lg },
  statBox: { alignItems: 'center', backgroundColor: Colors.cardElevated, borderWidth: 1, borderColor: '#33334A', borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.md, marginBottom: Layout.spacing.xl },
  statNumber: { ...Typography.hero, color: Colors.primary },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, marginTop: 3 },
  sectionTitle: { ...Typography.subtitle, color: Colors.text, marginBottom: Layout.spacing.sm, marginTop: Layout.spacing.sm },
  field: { marginBottom: Layout.spacing.md },
  label: { ...Typography.caption, color: Colors.textSecondary, marginBottom: 6 },
  input: { ...Typography.body, color: Colors.text, paddingHorizontal: Layout.spacing.md, paddingVertical: 12, borderRadius: Layout.borderRadius.md, borderColor: '#33334A', borderWidth: 1, backgroundColor: Colors.cardElevated },
  saveButton: { backgroundColor: Colors.primary, borderRadius: Layout.borderRadius.pill, alignItems: 'center', padding: Layout.spacing.md, marginTop: Layout.spacing.lg },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { ...Typography.subtitle, color: Colors.white },
});
