export type ApplyChannel = 'SWIPEHIRE_DIRECT' | 'EMAIL' | 'EXTERNAL_LINK' | 'UNSUPPORTED';

export type ApplicationStatus =
  | 'QUEUED'
  | 'SUBMITTED'
  | 'SENT_BY_EMAIL'
  | 'NEEDS_INFO'
  | 'NEEDS_EXTERNAL_APPLY'
  | 'UNSUPPORTED'
  | 'FAILED';

export type JobSource = 'swipehire' | 'rapidapi' | 'linkedin' | 'indeed' | 'naukri' | 'external';
export type EmployerApplicationStatus = 'NEW' | 'VIEWED' | 'SHORTLISTED' | 'REJECTED' | 'CONTACTED';

export interface ScreeningQuestion {
  id: string;
  question: string;
  required: boolean;
}

export interface Job {
  id: string;
  company: string;
  role: string;
  location: string;
  salary: string;
  type: string;
  experience: string;
  postedAt: string;
  skills: string[];
  applicants: number;
  description: string;
  requirements: string[];
  source: JobSource;
  applyChannel: ApplyChannel;
  applyUrl?: string;
  applyEmail?: string;
  requiredFields?: string[];
  screeningQuestions?: ScreeningQuestion[];
  employerId?: string;
  isActive?: boolean;
  createdAt?: unknown;
  logoUrl?: string;
}

// Demo jobs are display-only. Real SWIPEHIRE_DIRECT jobs are loaded from
// Supabase after an employer posts them through the dashboard.
export const MockJobs: Job[] = [
  {
    id: 'swipehire-platform-engineer',
    company: 'Orbit Labs',
    role: 'Software Engineer (SDE 1)',
    location: 'Bangalore, India',
    salary: '₹18–24 LPA',
    type: 'Full-time',
    experience: '0–2 yrs',
    postedAt: 'Posted 2 days ago',
    skills: ['TypeScript', 'React', 'Node.js', 'DSA'],
    applicants: 42,
    description: 'Orbit Labs is looking for an engineer to build reliable customer-facing product features.',
    requirements: ['Strong JavaScript or TypeScript fundamentals', 'Clear written communication'],
    source: 'external',
    applyChannel: 'UNSUPPORTED',
    requiredFields: ['fullName', 'email', 'phone', 'resumePath'],
  },
  {
    id: 'external-web-developer',
    company: 'Northstar Systems',
    role: 'Web Developer',
    location: 'Hyderabad, India',
    salary: '₹12–18 LPA',
    type: 'Full-time',
    experience: '1–3 yrs',
    postedAt: 'Posted 5 hours ago',
    skills: ['React', 'TypeScript', 'Node.js'],
    applicants: 89,
    description: 'Build modern web interfaces for a cloud operations platform.',
    requirements: ['React experience', 'Accessible UI implementation'],
    source: 'rapidapi',
    applyChannel: 'EXTERNAL_LINK',
    applyUrl: 'https://example.com/careers/web-developer',
  },
  {
    id: 'email-full-stack-engineer',
    company: 'Monsoon Studio',
    role: 'Full Stack Engineer',
    location: 'Remote, India',
    salary: '₹16–22 LPA',
    type: 'Full-time',
    experience: '1–3 yrs',
    postedAt: 'Posted 1 day ago',
    skills: ['React', 'Node.js', 'PostgreSQL'],
    applicants: 31,
    description: 'Join a small product team building tools for independent businesses.',
    requirements: ['Production full-stack experience', 'Portfolio or GitHub profile'],
    source: 'external',
    applyChannel: 'UNSUPPORTED',
  },
  {
    id: 'unsupported-ui-engineer',
    company: 'Pine & Pixel',
    role: 'UI Engineer',
    location: 'Bangalore, India',
    salary: 'Not disclosed',
    type: 'Full-time',
    experience: '0–1 yrs',
    postedAt: 'Posted 3 days ago',
    skills: ['React', 'CSS', 'JavaScript'],
    applicants: 120,
    description: 'Help create polished high-traffic consumer experiences.',
    requirements: ['Strong visual implementation skills'],
    source: 'external',
    applyChannel: 'UNSUPPORTED',
  },
];
