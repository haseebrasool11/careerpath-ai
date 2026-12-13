export interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
}

export interface Profile {
  age_range: string;
  country: string;
  education_level: string;
  degree: string;
  subjects: string[];
  favourite_subjects: string[];
  technical_skills: string[];
  soft_skills: string[];
  interests: string[];
  work_environment: string;
  career_goals: string[];
  learning_style: string;
  academic_performance: string;
}

export interface Recommendation {
  career_title: string;
  description: string;
  match_score: number;
  why: {
    interests: number;
    skills: number;
    subjects: number;
    work_preference: number;
    goals: number;
  };
  existing_skills: string[];
  missing_skills: string[];
  education: string;
  learning_path: string[];
  alternatives: string[];
}

export interface Career {
  title: string;
  description?: string;
  category?: string;
  overview?: string;
  responsibilities?: string[];
  technical_skills?: string[];
  soft_skills?: string[];
  education?: string;
  beginner_path?: string[];
  intermediate_skills?: string[];
  advanced_skills?: string[];
  projects?: string[];
  alternatives?: string[];
  [key: string]: unknown;
}

export interface SkillGap {
  possessed: string[];
  improve: string[];
  missing: string[];
  priorities: { skill: string; priority: string }[] | string[];
}

export interface RoadmapTask {
  week: number;
  title: string;
  topic: string;
  exercise: string;
  project: string;
  resource: string;
  done: boolean;
}

export interface Roadmap {
  career_title: string;
  duration_months: number;
  tasks: RoadmapTask[];
}

export interface DashboardData {
  profile_completion: number;
  top_careers: { career_title: string; match_score: number }[] | string[];
  roadmap_progress: number;
  recent_activity: string[] | { action: string; created_at?: string }[];
}

export type Page =
  | 'landing' | 'login' | 'register' | 'forgot' | 'onboarding' | 'assessment'
  | 'recommendations' | 'career' | 'skillgap' | 'roadmap' | 'chat'
  | 'dashboard' | 'admin';
