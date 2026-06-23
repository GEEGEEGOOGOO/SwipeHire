import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Colors, Typography, Layout } from '../constants/Theme';
import { getUserId, getUserProfile, saveUserProfile } from '../utils/storage';
import { supabase } from '../utils/supabase';

export const ResumeUploader = ({ onUploadSuccess }: { onUploadSuccess?: () => void }) => {
  const [fileName, setFileName] = useState<string | null>(null);

  React.useEffect(() => {
    getUserProfile().then((profile) => {
      if (profile?.resumePath) setFileName('Resume Uploaded');
    });
  }, []);

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const { uri, name, mimeType } = result.assets[0];
        const userId = await getUserId();
        const response = await fetch(uri);
        const file = await response.arrayBuffer();
        const resumePath = `${userId}/${Date.now()}-${name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error: uploadError } = await supabase.storage
          .from('resumes')
          .upload(resumePath, file, { contentType: mimeType || 'application/pdf', upsert: false });
        if (uploadError) throw uploadError;
        const profile = await getUserProfile();
        if (!profile) throw new Error('Candidate profile is unavailable.');
        await saveUserProfile({ ...profile, resumePath });
        setFileName(name);
        if (onUploadSuccess) onUploadSuccess();
      }
    } catch (error) {
      console.error('Error picking document', error);
      Alert.alert('Resume upload failed', 'Please check your internet connection and try again.');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.uploadButton} onPress={handleUpload} activeOpacity={0.8}>
        <Ionicons name="document-text" size={32} color={Colors.primary} />
        <View style={styles.textContainer}>
          <Text style={styles.title}>{fileName ? fileName : 'Upload Resume'}</Text>
          <Text style={styles.subtitle}>
            {fileName ? 'Tap to replace PDF' : 'PDF format only, max 5MB'}
          </Text>
        </View>
        <Ionicons name={fileName ? "checkmark-circle" : "cloud-upload"} size={24} color={fileName ? Colors.success : Colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: Layout.spacing.md,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardElevated,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1,
    borderColor: '#33334A',
    borderStyle: 'dashed',
  },
  textContainer: {
    flex: 1,
    marginLeft: Layout.spacing.md,
  },
  title: {
    ...Typography.subtitle,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
