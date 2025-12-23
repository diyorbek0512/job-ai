export enum AppSection {
  DASHBOARD = 'DASHBOARD',
  RESUME_BUILDER = 'RESUME_BUILDER',
  COVER_LETTER = 'COVER_LETTER',
  JOB_MATCH = 'JOB_MATCH',
  INTERVIEW_PREP = 'INTERVIEW_PREP',
  SKILLS_GAP = 'SKILLS_GAP',
  AI_TUTOR = 'AI_TUTOR',
  PRICING = 'PRICING',
  PROFILE = 'PROFILE'
}

export interface ResumeDesignConfig {
  template: 'ATS' | 'VISUAL';
  font: 'SANS' | 'SERIF';
  accentColor: string; // Hex code
  fontSize: 'SMALL' | 'MEDIUM' | 'LARGE';
}

export interface ResumeData {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    linkedin: string;
    portfolio: string;
    summary: string;
    location: string;
    role: string;
    profilePicture?: string; // New: Base64 image string
  };
  education: Array<{
    id: string;
    school: string;
    degree: string;
    year: string;
    description: string;
  }>;
  experience: Array<{
    id: string;
    company: string;
    role: string;
    duration: string;
    details: string; // Bullet points joined by newline
  }>;
  skills: string[]; // Comma separated string converted to array
  projects: Array<{
    id: string;
    name: string;
    description: string;
    link: string;
  }>;
}

export interface ResumeVersion {
  id: string;
  timestamp: string;
  name: string;
  data: ResumeData;
  design: ResumeDesignConfig;
}

export interface JobMatchResult {
  role: string;
  company: string;
  platform: 'LinkedIn' | 'Upwork' | 'Fiverr' | 'Indeed';
  salary: string;
  matchScore: number;
  reasoning: string;
  postedTime: string;
  url: string;
  description?: string;
  requirements?: string[];
}

export interface InterviewQnA {
  id: string;
  question: string;
  userAnswer?: string;
  feedback?: {
    score: number;
    clarity: string;
    confidence: string;
    improvement: string;
  };
}

export interface CareerPath {
  currentLevel: string;
  nextLevel: string;
  salaryRange: string;
  requiredSkills: string[];
  timeline: string;
}

export interface SkillGap {
  skill: string;
  importance: 'High' | 'Medium' | 'Low';
  reason: string;
  learningPath: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

// Retention & Gamification Types
export interface UserNotification {
  id: string;
  title: string;
  message: string;
  type: 'JOB' | 'TIP' | 'ALERT';
  read: boolean;
  date: string;
}

export interface UserProgress {
  onboardingComplete: boolean;
  xp: number;
  level: number;
  badges: string[];
  
  // History for charts (Stage 4 & 3)
  interviewHistory: { date: string; score: number }[];
  resumeScoreHistory: { date: string; score: number }[];
  
  // Counters for gamification milestones (Stage 5)
  stats: {
    jobMatches: number;
    interviews: number;
    coverLetters: number;
    resumesCreated: number;
    skillsLearned: number;
  };
  
  notifications: UserNotification[];
}

// AI Service Types
export interface GenerateContentParams {
  systemInstruction?: string;
  prompt: string;
  jsonMode?: boolean;
}