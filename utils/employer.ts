import { ApplicationRecord, jobFromDb } from './storage';
import { EmployerApplicationStatus, Job } from '../constants/MockJobs';
import { supabase } from './supabase';

export interface EmployerJobDraft {
  company: string;
  role: string;
  location: string;
  description: string;
  salary: string;
  experience: string;
  skills: string[];
  requiredFields: string[];
}

export const createEmployerJob = async (draft: EmployerJobDraft) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Sign in is required.');
  const { data, error } = await supabase.from('jobs').insert({
    employer_id: user.id,
    company: draft.company,
    role: draft.role,
    location: draft.location,
    description: draft.description,
    salary: draft.salary || 'Not disclosed',
    experience: draft.experience || 'Not specified',
    skills: draft.skills,
    required_fields: draft.requiredFields,
    apply_channel: 'SWIPEHIRE_DIRECT',
    source: 'swipehire',
  }).select('id').single();
  if (error) throw error;
  return data.id;
};

export const getActiveDirectJobs = async (): Promise<Job[]> => {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('is_active', true)
    .eq('apply_channel', 'SWIPEHIRE_DIRECT')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(jobFromDb);
};

export const getEmployerJobs = async (): Promise<Job[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase.from('jobs').select('*').eq('employer_id', user.id).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(jobFromDb);
};

export const getEmployerApplications = async (): Promise<ApplicationRecord[]> => {
  const { data, error } = await supabase
    .from('applications')
    .select('*, jobs(*), profiles!applications_candidate_id_fkey(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((application: any) => ({
    id: application.id,
    userId: application.candidate_id,
    jobId: application.job_id,
    job: jobFromDb(application.jobs),
    status: application.status,
    applyChannel: application.apply_channel,
    employerStatus: application.employer_status,
    createdAt: application.created_at,
    candidateSnapshot: {
      name: application.profiles?.full_name ?? application.candidate_snapshot?.full_name ?? '',
      fullName: application.profiles?.full_name ?? application.candidate_snapshot?.full_name,
      email: application.profiles?.email ?? application.candidate_snapshot?.email,
      phone: application.profiles?.phone ?? application.candidate_snapshot?.phone,
      resumePath: application.profiles?.resume_path ?? application.candidate_snapshot?.resume_path,
      skills: application.profiles?.skills ?? application.candidate_snapshot?.skills,
      experience: application.profiles?.experience ?? application.candidate_snapshot?.experience,
      portfolioUrl: application.profiles?.portfolio_url ?? application.candidate_snapshot?.portfolio_url,
      linkedinUrl: application.profiles?.linkedin_url ?? application.candidate_snapshot?.linkedin_url,
      githubUrl: application.profiles?.github_url ?? application.candidate_snapshot?.github_url,
    },
  }));
};

export const updateEmployerApplicationStatus = async (applicationId: string, employerStatus: EmployerApplicationStatus) => {
  const { error } = await supabase.functions.invoke('employer-status', { body: { applicationId, employerStatus } });
  if (error) throw error;
};

export const getResumeUrl = async (applicationId: string): Promise<string> => {
  const { data, error } = await supabase.functions.invoke('resume-url', { body: { applicationId } });
  if (error || !data?.url) throw error ?? new Error('Resume is unavailable.');
  return data.url as string;
};
