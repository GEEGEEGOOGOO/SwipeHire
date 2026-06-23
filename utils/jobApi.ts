import { Job } from '../constants/MockJobs';

// ============================================================
// 🔑 PASTE YOUR RAPIDAPI KEY BELOW
// Get it free at: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch
// ============================================================
// Keep API credentials on a server in production. This empty fallback keeps
// the app honest and switches to sample/direct SwipeHire jobs until one exists.
const RAPIDAPI_KEY: string = '';

const BASE_URL = 'https://jsearch.p.rapidapi.com';

interface JSearchJob {
  job_id: string;
  employer_name: string;
  job_title: string;
  job_city: string;
  job_state: string;
  job_country: string;
  job_employment_type: string;
  job_min_salary: number | null;
  job_max_salary: number | null;
  job_salary_currency: string | null;
  job_description: string;
  job_required_skills: string[] | null;
  job_posted_at_datetime_utc: string;
  job_apply_link: string;
  employer_logo: string | null;
  job_required_experience: {
    no_experience_required: boolean;
    required_experience_in_months: number | null;
    experience_mentioned: boolean;
  } | null;
}

// Convert JSearch response to our app's Job format
const mapToJob = (raw: JSearchJob, index: number): Job => {
  const location = [raw.job_city, raw.job_state, raw.job_country]
    .filter(Boolean)
    .join(', ') || 'Remote';

  let salary = 'Not Disclosed';
  if (raw.job_min_salary && raw.job_max_salary) {
    const currency = raw.job_salary_currency || '₹';
    salary = `${currency} ${formatSalary(raw.job_min_salary)} - ${formatSalary(raw.job_max_salary)}`;
  }

  let experience = 'Not specified';
  if (raw.job_required_experience) {
    if (raw.job_required_experience.no_experience_required) {
      experience = 'Fresher / 0 yrs';
    } else if (raw.job_required_experience.required_experience_in_months) {
      const years = Math.round(raw.job_required_experience.required_experience_in_months / 12);
      experience = `${years}+ yrs`;
    }
  }

  const postedDate = raw.job_posted_at_datetime_utc
    ? getRelativeTime(raw.job_posted_at_datetime_utc)
    : 'Recently posted';

  return {
    id: raw.job_id || `job_${index}`,
    company: raw.employer_name || 'Unknown Company',
    role: raw.job_title || 'Software Engineer',
    location,
    salary,
    type: formatEmploymentType(raw.job_employment_type),
    experience,
    postedAt: postedDate,
    skills: raw.job_required_skills?.slice(0, 6) || ['General'],
    applicants: Math.floor(Math.random() * 500) + 50, // JSearch doesn't provide this
    description: raw.job_description || 'No description available.',
    requirements: extractRequirements(raw.job_description),
    logoUrl: raw.employer_logo || undefined,
    source: "rapidapi",
    // JSearch is a discovery source. Its apply link is never treated as proof
    // that SwipeHire submitted an application.
    applyChannel: raw.job_apply_link ? 'EXTERNAL_LINK' : 'UNSUPPORTED',
    applyUrl: raw.job_apply_link
  };
};

// Fetch real jobs from JSearch API
export const fetchRealJobs = async (
  query: string = 'software developer',
  location: string = 'India',
  page: number = 1
): Promise<Job[]> => {
  if (!RAPIDAPI_KEY || RAPIDAPI_KEY === 'YOUR_RAPIDAPI_KEY_HERE') {
    console.warn('JSearch discovery is not configured.');
    return [];
  }

  try {
    const response = await fetch(
      `${BASE_URL}/search?query=${encodeURIComponent(query + ' in ' + location)}&page=${page}&num_pages=1`,
      {
        method: 'GET',
        headers: {
          'X-RapidAPI-Key': RAPIDAPI_KEY,
          'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
        },
      }
    );

    if (!response.ok) {
      console.error('JSearch API error:', response.status);
      return [];
    }

    const data = await response.json();

    if (data.data && Array.isArray(data.data)) {
      return data.data.map(mapToJob);
    }

    return [];
  } catch (error) {
    console.error('Error fetching jobs:', error);
    return [];
  }
};

// Fetch jobs for multiple role queries and combine them
export const fetchJobsForRoles = async (roles: string[], location: string = 'India'): Promise<Job[]> => {
  const allJobs: Job[] = [];
  const seenIds = new Set<string>();

  for (const role of roles) {
    const jobs = await fetchRealJobs(role, location);
    for (const job of jobs) {
      if (!seenIds.has(job.id)) {
        seenIds.add(job.id);
        allJobs.push(job);
      }
    }
  }

  // Shuffle the combined results so it feels fresh
  return allJobs.sort(() => Math.random() - 0.5);
};

// ── Helpers ──────────────────────────────────────────────────

function formatSalary(num: number): string {
  if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
  return num.toString();
}

function formatEmploymentType(type: string): string {
  const map: Record<string, string> = {
    FULLTIME: 'Full-time',
    PARTTIME: 'Part-time',
    CONTRACTOR: 'Contract',
    INTERN: 'Internship',
  };
  return map[type] || type || 'Full-time';
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const posted = new Date(dateStr);
  const diffMs = now.getTime() - posted.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Posted today';
  if (diffDays === 1) return 'Posted yesterday';
  if (diffDays < 7) return `Posted ${diffDays} days ago`;
  if (diffDays < 30) return `Posted ${Math.floor(diffDays / 7)} week(s) ago`;
  return `Posted ${Math.floor(diffDays / 30)} month(s) ago`;
}

function extractRequirements(description: string): string[] {
  if (!description) return ['No specific requirements listed.'];
  // Try to extract bullet-point like lines
  const lines = description.split('\n').filter((line) => {
    const trimmed = line.trim();
    return (
      (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*') || /^\d+\./.test(trimmed)) &&
      trimmed.length > 10 &&
      trimmed.length < 200
    );
  });
  if (lines.length > 0) return lines.slice(0, 5).map((l) => l.replace(/^[•\-*\d.]+\s*/, '').trim());
  // Fallback: first 3 sentences
  const sentences = description.split(/[.!?]/).filter((s) => s.trim().length > 20);
  return sentences.slice(0, 3).map((s) => s.trim() + '.');
}
