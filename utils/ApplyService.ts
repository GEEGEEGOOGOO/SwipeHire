import { ApplicationStatus, Job } from '../constants/MockJobs';
import { supabase } from './supabase';

export interface ApplyResult {
  status: ApplicationStatus;
  missingFields?: string[];
  applyUrl?: string;
  receiptId?: string;
  errorMessage?: string;
}

const fieldLabels: Record<string, string> = {
  fullName: 'full name', email: 'email address', phone: 'phone number', resumePath: 'resume',
  location: 'location', workAuthorization: 'work authorization', expectedSalary: 'expected salary',
};

export const applyToJob = async (_userId: string, job: Job): Promise<ApplyResult> => {
  // Discovery/sample jobs are not stored as SwipeHire jobs, so they must never
  // be sent to the direct-application Edge Function.
  if (job.source !== 'swipehire') {
    if (job.applyChannel === 'EXTERNAL_LINK' && job.applyUrl) {
      return { status: 'NEEDS_EXTERNAL_APPLY', applyUrl: job.applyUrl };
    }
    return { status: 'UNSUPPORTED', errorMessage: 'This sample job is not available for an in-app application.' };
  }

  const { data, error } = await supabase.functions.invoke('apply', { body: { jobId: job.id } });
  if (error) {
    return { status: 'FAILED', errorMessage: error.message || 'Application service is unavailable.' };
  }
  return data as ApplyResult;
};

export const formatMissingFields = (fields: string[] = []) =>
  fields.map((field) => fieldLabels[field] ?? field).join(', ');
