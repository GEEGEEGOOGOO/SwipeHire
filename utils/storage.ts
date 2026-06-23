import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApplicationStatus, ApplyChannel, EmployerApplicationStatus, Job } from '../constants/MockJobs';
import { supabase } from './supabase';

export interface UserProfile {
  name: string;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  roles: string[];
  skills?: string[];
  experience?: string[];
  education?: string[];
  noticePeriod?: string;
  expectedSalary?: string;
  workAuthorization?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  savedAnswers?: Record<string, string>;
  resumePath?: string;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  jobId: string;
  job: Job;
  status: ApplicationStatus;
  applyChannel: ApplyChannel;
  receiptId?: string;
  errorMessage?: string;
  missingFields?: string[];
  employerStatus?: EmployerApplicationStatus;
  candidateSnapshot?: Pick<UserProfile, 'fullName' | 'name' | 'email' | 'phone' | 'resumePath' | 'skills' | 'experience' | 'portfolioUrl' | 'linkedinUrl' | 'githubUrl'>;
  createdAt?: string;
}

const ONBOARDED_KEY = '@onboarded';

export const getUserId = async (): Promise<string> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (user) return user.id;
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) throw error ?? new Error('Could not create an anonymous candidate session.');
  return data.user.id;
};

const profileToDb = (profile: UserProfile) => ({
  full_name: profile.fullName?.trim() || profile.name.trim(),
  email: profile.email?.trim() || null,
  phone: profile.phone?.trim() || null,
  location: profile.location?.trim() || null,
  roles: profile.roles,
  skills: profile.skills ?? [],
  experience: profile.experience ?? [],
  education: profile.education ?? [],
  notice_period: profile.noticePeriod?.trim() || null,
  expected_salary: profile.expectedSalary?.trim() || null,
  work_authorization: profile.workAuthorization?.trim() || null,
  portfolio_url: profile.portfolioUrl?.trim() || null,
  linkedin_url: profile.linkedinUrl?.trim() || null,
  github_url: profile.githubUrl?.trim() || null,
  saved_answers: profile.savedAnswers ?? {},
  resume_path: profile.resumePath ?? null,
});

const profileFromDb = (profile: any): UserProfile => ({
  name: profile.full_name ?? '',
  fullName: profile.full_name ?? '',
  email: profile.email ?? undefined,
  phone: profile.phone ?? undefined,
  location: profile.location ?? undefined,
  roles: profile.roles ?? [],
  skills: profile.skills ?? [],
  experience: profile.experience ?? [],
  education: profile.education ?? [],
  noticePeriod: profile.notice_period ?? undefined,
  expectedSalary: profile.expected_salary ?? undefined,
  workAuthorization: profile.work_authorization ?? undefined,
  portfolioUrl: profile.portfolio_url ?? undefined,
  linkedinUrl: profile.linkedin_url ?? undefined,
  githubUrl: profile.github_url ?? undefined,
  savedAnswers: profile.saved_answers ?? {},
  resumePath: profile.resume_path ?? undefined,
});

export const saveUserProfile = async (profile: UserProfile) => {
  const userId = await getUserId();
  const { error } = await supabase.from('profiles').update(profileToDb(profile)).eq('id', userId);
  if (error) throw error;
};

export const getUserProfile = async (): Promise<UserProfile | null> => {
  try {
    const userId = await getUserId();
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error) throw error;
    return data ? profileFromDb(data) : null;
  } catch (error) {
    console.error('Error getting candidate profile:', error);
    return null;
  }
};

const jobFromDb = (job: any): Job => ({
  id: job.id,
  company: job.company,
  role: job.role,
  location: job.location,
  salary: job.salary,
  type: job.employment_type,
  experience: job.experience,
  postedAt: 'Posted recently',
  skills: job.skills ?? [],
  applicants: 0,
  description: job.description,
  requirements: job.requirements ?? [],
  source: job.source,
  applyChannel: job.apply_channel,
  applyUrl: job.apply_url ?? undefined,
  applyEmail: job.apply_email ?? undefined,
  requiredFields: job.required_fields ?? [],
  screeningQuestions: job.screening_questions ?? [],
  employerId: job.employer_id,
  isActive: job.is_active,
  createdAt: job.created_at,
});

export const getApplications = async (): Promise<ApplicationRecord[]> => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*, jobs(*)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((application: any) => ({
      id: application.id,
      userId: application.candidate_id,
      jobId: application.job_id,
      job: jobFromDb(application.jobs),
      status: application.status,
      applyChannel: application.apply_channel,
      receiptId: application.receipt_id ?? undefined,
      errorMessage: application.error_message ?? undefined,
      missingFields: application.missing_fields ?? [],
      employerStatus: application.employer_status,
      candidateSnapshot: application.candidate_snapshot ? {
        name: application.candidate_snapshot.full_name ?? '',
        fullName: application.candidate_snapshot.full_name,
        email: application.candidate_snapshot.email,
        phone: application.candidate_snapshot.phone,
        resumePath: application.candidate_snapshot.resume_path,
        skills: application.candidate_snapshot.skills,
        experience: application.candidate_snapshot.experience,
        portfolioUrl: application.candidate_snapshot.portfolio_url,
        linkedinUrl: application.candidate_snapshot.linkedin_url,
        githubUrl: application.candidate_snapshot.github_url,
      } : undefined,
      createdAt: application.created_at,
    }));
  } catch (error) {
    console.error('Error getting application queue:', error);
    return [];
  }
};

export const setOnboarded = async (value: boolean) => AsyncStorage.setItem(ONBOARDED_KEY, JSON.stringify(value));
export const isOnboarded = async (): Promise<boolean> => {
  const value = await AsyncStorage.getItem(ONBOARDED_KEY);
  return value ? JSON.parse(value) : false;
};

export { jobFromDb, profileFromDb };
