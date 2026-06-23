import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from 'expo-router';
import { Colors, Layout, Typography } from '../constants/Theme';
import { EmployerApplicationStatus, Job } from '../constants/MockJobs';
import { ApplicationRecord } from '../utils/storage';
import { createEmployerJob, EmployerJobDraft, getEmployerApplications, getEmployerJobs, getResumeUrl, updateEmployerApplicationStatus } from '../utils/employer';
import { supabase } from '../utils/supabase';

type ViewMode = 'JOBS' | 'APPLICANTS' | 'POST';
const statuses: EmployerApplicationStatus[] = ['NEW', 'VIEWED', 'SHORTLISTED', 'REJECTED', 'CONTACTED'];
const blankDraft: EmployerJobDraft = {
  company: 'Orbit Labs', role: '', location: '', description: '', salary: '', experience: '', skills: [],
  requiredFields: ['fullName', 'email', 'phone', 'resumePath'],
};

export default function EmployerDashboard() {
  const [mode, setMode] = useState<ViewMode>('JOBS');
  const [employerId, setEmployerId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [draft, setDraft] = useState<EmployerJobDraft>(blankDraft);
  const [skillsInput, setSkillsInput] = useState('');
  const [requiredFieldsInput, setRequiredFieldsInput] = useState(blankDraft.requiredFields.join(', '));
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<ApplicationRecord | null>(null);

  useEffect(() => {
    const refreshEmployer = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.is_anonymous) {
        setEmployerId(null);
        setAuthReady(true);
        return;
      }
      const { data: profile } = await supabase.from('profiles').select('account_type').eq('id', user.id).single();
      setEmployerId(profile?.account_type === 'employer' || profile?.account_type === 'admin' ? user.id : null);
      setAuthReady(true);
    };
    void refreshEmployer();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { void refreshEmployer(); });
    return () => subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    if (!employerId) return;
    try {
      const [employerJobs, employerApplications] = await Promise.all([
        getEmployerJobs(),
        getEmployerApplications(),
      ]);
      setJobs(employerJobs);
      setApplications(employerApplications);
    } catch (error) {
      console.error('Unable to load employer dashboard', error);
    }
  }, [employerId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const login = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Email and password required', 'Use a Supabase employer account.');
      return;
    }
    setLoggingIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } catch {
      Alert.alert('Could not sign in', 'Check the credentials and make sure this Supabase account has been promoted to employer.');
    } finally {
      setLoggingIn(false);
    }
  };

  const applicantsByJob = useMemo(
    () => applications.reduce<Record<string, number>>((counts, application) => {
      counts[application.jobId] = (counts[application.jobId] ?? 0) + 1;
      return counts;
    }, {}),
    [applications],
  );

  const postJob = async () => {
    if (!draft.company.trim() || !draft.role.trim() || !draft.location.trim() || !draft.description.trim()) {
      Alert.alert('Missing job details', 'Company, role, location, and description are required.');
      return;
    }
    setSaving(true);
    try {
      await createEmployerJob({
        ...draft,
        skills: splitList(skillsInput),
        requiredFields: splitList(requiredFieldsInput),
      });
      setDraft(blankDraft);
      setSkillsInput('');
      setRequiredFieldsInput(blankDraft.requiredFields.join(', '));
      await load();
      setMode('JOBS');
      Alert.alert('Job published', 'Candidates can now receive this as a SwipeHire Direct job.');
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Check your Supabase connection and employer access, then try again.';
      Alert.alert('Could not publish job', detail);
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (application: ApplicationRecord, status: EmployerApplicationStatus) => {
    try {
      await updateEmployerApplicationStatus(application.id, status);
      setApplications((current) => current.map((item) => item.id === application.id ? { ...item, employerStatus: status } : item));
      setSelected((current) => current ? { ...current, employerStatus: status } : current);
    } catch {
      Alert.alert('Could not update applicant', 'Please try again.');
    }
  };

  if (!authReady) {
    return <SafeAreaView style={[styles.container, styles.center]}><Text style={styles.emptyText}>Loading employer workspace…</Text></SafeAreaView>;
  }

  if (!employerId) {
    return (
      <SafeAreaView style={[styles.container, styles.loginContainer]}>
        <Text style={styles.title}>Employer Dashboard</Text>
        <Text style={styles.subtitle}>Sign in with a Supabase employer account. An administrator must set its account type to <Text style={styles.code}>employer</Text>.</Text>
        <Input label="Email" value={email} autoCapitalize="none" keyboardType="email-address" onChangeText={setEmail} />
        <Input label="Password" value={password} secureTextEntry onChangeText={setPassword} />
        <TouchableOpacity style={[styles.primaryButton, loggingIn && styles.disabled]} onPress={() => void login()} disabled={loggingIn}><Text style={styles.primaryButtonText}>{loggingIn ? 'Signing in…' : 'Sign in'}</Text></TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Employer Dashboard</Text>
          <Text style={styles.subtitle}>Workspace: {employerId}</Text>
        </View>
        <TouchableOpacity onPress={() => void supabase.auth.signOut()}><Text style={styles.signOut}>Sign out</Text></TouchableOpacity>
      </View>
      <View style={styles.tabs}>
        {([['JOBS', 'Jobs'], ['APPLICANTS', 'Applicants'], ['POST', 'Post job']] as const).map(([key, label]) => (
          <TouchableOpacity key={key} style={[styles.tab, mode === key && styles.tabActive]} onPress={() => setMode(key)}>
            <Text style={[styles.tabText, mode === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {mode === 'JOBS' && (
        <ScrollView contentContainerStyle={styles.content}>
          {jobs.length === 0 ? <EmptyJobs onPost={() => setMode('POST')} /> : jobs.map((job) => (
            <View key={job.id} style={styles.card}>
              <Text style={styles.company}>{job.company}</Text>
              <Text style={styles.jobTitle}>{job.role}</Text>
              <Text style={styles.meta}>{job.location} · {job.type}</Text>
              <View style={styles.count}><Text style={styles.countText}>{applicantsByJob[job.id] ?? 0} applicants</Text></View>
            </View>
          ))}
        </ScrollView>
      )}

      {mode === 'APPLICANTS' && (
        <ScrollView contentContainerStyle={styles.content}>
          {applications.length === 0 ? <Text style={styles.emptyText}>No candidates yet. Applications will appear here after a candidate swipes right on one of your direct jobs.</Text> : applications.map((application) => (
            <TouchableOpacity key={application.id} style={styles.card} onPress={() => setSelected(application)}>
              <Text style={styles.company}>{application.candidateSnapshot?.fullName || application.candidateSnapshot?.name || 'Candidate'}</Text>
              <Text style={styles.jobTitle}>{application.job.role}</Text>
              <Text style={styles.meta}>{application.candidateSnapshot?.email || 'No email saved'}</Text>
              <View style={[styles.status, statusStyle(application.employerStatus ?? 'NEW')]}><Text style={styles.statusText}>{application.employerStatus ?? 'NEW'}</Text></View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {mode === 'POST' && (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.formHint}>This posts a real SwipeHire Direct job. A candidate’s right swipe creates a submitted application record for this workspace.</Text>
          <Input label="Company" value={draft.company} onChangeText={(company) => setDraft((current) => ({ ...current, company }))} />
          <Input label="Role title" value={draft.role} onChangeText={(role) => setDraft((current) => ({ ...current, role }))} />
          <Input label="Location" value={draft.location} onChangeText={(location) => setDraft((current) => ({ ...current, location }))} />
          <Input label="Salary" value={draft.salary} onChangeText={(salary) => setDraft((current) => ({ ...current, salary }))} />
          <Input label="Experience" value={draft.experience} onChangeText={(experience) => setDraft((current) => ({ ...current, experience }))} />
          <Input label="Skills (comma separated)" value={skillsInput} onChangeText={setSkillsInput} />
          <Input label="Required profile fields (comma separated)" value={requiredFieldsInput} onChangeText={setRequiredFieldsInput} />
          <Input label="Description" value={draft.description} multiline onChangeText={(description) => setDraft((current) => ({ ...current, description }))} />
          <TouchableOpacity style={[styles.primaryButton, saving && styles.disabled]} onPress={() => void postJob()} disabled={saving}>
            <Text style={styles.primaryButtonText}>{saving ? 'Publishing…' : 'Publish direct job'}</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={styles.title}>{selected?.candidateSnapshot?.fullName || selected?.candidateSnapshot?.name || 'Candidate'}</Text>
            <Text style={styles.meta}>{selected?.job.role} · {selected?.job.company}</Text>
            <Text style={styles.detail}>Email: {selected?.candidateSnapshot?.email || 'Not provided'}</Text>
            <Text style={styles.detail}>Phone: {selected?.candidateSnapshot?.phone || 'Not provided'}</Text>
            <Text style={styles.detail}>Portfolio: {selected?.candidateSnapshot?.portfolioUrl || 'Not provided'}</Text>
            {selected?.candidateSnapshot?.resumePath ? <TouchableOpacity style={styles.resumeButton} onPress={() => void getResumeUrl(selected.id).then(WebBrowser.openBrowserAsync).catch(() => Alert.alert('Resume unavailable', 'The candidate resume could not be opened.'))}><Text style={styles.primaryButtonText}>Open resume</Text></TouchableOpacity> : null}
            <Text style={[styles.detail, { marginTop: Layout.spacing.md }]}>Review status</Text>
            <View style={styles.statusOptions}>{statuses.map((status) => <TouchableOpacity key={status} style={[styles.statusOption, selected?.employerStatus === status && styles.statusOptionActive]} onPress={() => selected && void setStatus(selected, status)}><Text style={styles.statusOptionText}>{status}</Text></TouchableOpacity>)}</View>
            <TouchableOpacity style={styles.closeButton} onPress={() => setSelected(null)}><Text style={styles.closeButtonText}>Close</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function EmptyJobs({ onPost }: { onPost: () => void }) {
  return <View style={styles.empty}><Text style={styles.emptyText}>No direct jobs posted for this workspace.</Text><TouchableOpacity style={styles.primaryButton} onPress={onPost}><Text style={styles.primaryButtonText}>Post your first job</Text></TouchableOpacity></View>;
}

function Input({ label, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput style={[styles.input, props.multiline && styles.textarea]} placeholder={label} placeholderTextColor={Colors.textMuted} {...props} /></View>;
}

const splitList = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean);
const statusStyle = (status: EmployerApplicationStatus) => ({ backgroundColor: status === 'SHORTLISTED' ? 'rgba(0, 212, 138, 0.18)' : status === 'REJECTED' ? 'rgba(255, 107, 107, 0.18)' : 'rgba(108, 92, 231, 0.18)' });

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background }, center: { alignItems: 'center', justifyContent: 'center' }, loginContainer: { padding: Layout.spacing.lg, justifyContent: 'center' }, header: { padding: Layout.spacing.lg, paddingBottom: Layout.spacing.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, title: { ...Typography.hero, color: Colors.text }, subtitle: { ...Typography.caption, color: Colors.textMuted, marginTop: 4 }, code: { color: Colors.primary }, signOut: { ...Typography.caption, color: Colors.primary, fontWeight: '700' },
  tabs: { flexDirection: 'row', paddingHorizontal: Layout.spacing.lg, gap: 8 }, tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: Layout.borderRadius.md, backgroundColor: Colors.cardElevated }, tabActive: { backgroundColor: Colors.primary }, tabText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700' }, tabTextActive: { color: Colors.white },
  content: { padding: Layout.spacing.lg, gap: Layout.spacing.md }, card: { backgroundColor: Colors.cardElevated, borderColor: '#33334A', borderWidth: 1, borderRadius: Layout.borderRadius.lg, padding: Layout.spacing.md }, company: { ...Typography.caption, color: Colors.textSecondary }, jobTitle: { ...Typography.subtitle, color: Colors.text, marginTop: 3 }, meta: { ...Typography.caption, color: Colors.textMuted, marginTop: 6 }, count: { alignSelf: 'flex-start', marginTop: Layout.spacing.md, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(108, 92, 231, 0.18)' }, countText: { ...Typography.caption, color: Colors.primary, fontWeight: '700' }, status: { alignSelf: 'flex-start', marginTop: Layout.spacing.md, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }, statusText: { ...Typography.caption, color: Colors.text, fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100 }, emptyText: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', marginBottom: Layout.spacing.md }, formHint: { ...Typography.body, color: Colors.textSecondary, marginBottom: Layout.spacing.sm }, field: { marginBottom: Layout.spacing.sm }, label: { ...Typography.caption, color: Colors.textSecondary, marginBottom: 5 }, input: { ...Typography.body, backgroundColor: Colors.cardElevated, color: Colors.text, borderColor: '#33334A', borderWidth: 1, borderRadius: Layout.borderRadius.md, padding: 12 }, textarea: { minHeight: 110, textAlignVertical: 'top' }, primaryButton: { backgroundColor: Colors.primary, borderRadius: Layout.borderRadius.pill, padding: Layout.spacing.md, alignItems: 'center', marginTop: Layout.spacing.sm }, primaryButtonText: { ...Typography.subtitle, color: Colors.white }, disabled: { opacity: 0.6 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' }, modal: { backgroundColor: Colors.card, padding: Layout.spacing.lg, borderTopLeftRadius: Layout.borderRadius.xl, borderTopRightRadius: Layout.borderRadius.xl }, detail: { ...Typography.body, color: Colors.textSecondary, marginTop: 8 }, resumeButton: { backgroundColor: Colors.primary, borderRadius: Layout.borderRadius.pill, padding: 12, alignItems: 'center', marginTop: Layout.spacing.md }, statusOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: Layout.spacing.sm }, statusOption: { borderWidth: 1, borderColor: '#33334A', borderRadius: Layout.borderRadius.pill, paddingHorizontal: 9, paddingVertical: 7 }, statusOptionActive: { backgroundColor: Colors.primary, borderColor: Colors.primary }, statusOptionText: { ...Typography.caption, color: Colors.text }, closeButton: { alignItems: 'center', padding: Layout.spacing.md, marginTop: Layout.spacing.md }, closeButtonText: { ...Typography.body, color: Colors.textSecondary },
});
