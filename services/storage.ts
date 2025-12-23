import { ResumeData, ResumeDesignConfig, UserProgress, ResumeVersion } from '../types';
import { supabase } from './supabaseClient';

const STORAGE_KEY = 'jobai_app_state_v3';

export interface AppState {
  resume: ResumeData;
  design: ResumeDesignConfig;
  progress: UserProgress;
  history: ResumeVersion[];
}

export const defaultProgress: UserProgress = {
  onboardingComplete: false,
  xp: 0,
  level: 1,
  badges: [],
  interviewHistory: [],
  resumeScoreHistory: [],
  stats: {
    jobMatches: 0,
    interviews: 0,
    coverLetters: 0,
    resumesCreated: 0,
    skillsLearned: 0
  },
  notifications: [
    {
      id: 'welcome',
      title: 'Welcome to JobAI',
      message: 'Complete your profile to unlock full features.',
      type: 'TIP',
      read: false,
      date: new Date().toISOString()
    }
  ]
};

// --- Local Storage Helpers ---

export const saveLocalState = (state: AppState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save local state', e);
  }
};

export const loadLocalState = (): AppState | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;
    
    const parsed = JSON.parse(data);
    
    if (!parsed.progress.stats) {
      parsed.progress = { ...defaultProgress, ...parsed.progress };
    } else {
        if (typeof parsed.progress.stats.skillsLearned === 'undefined') parsed.progress.stats.skillsLearned = 0;
    }
    
    if (!parsed.history) {
      parsed.history = [];
    }
    
    return parsed;
  } catch (e) {
    console.error('Failed to load local state', e);
    return null;
  }
};

// --- Supabase Helpers ---

export const saveRemoteState = async (userId: string, state: AppState) => {
  try {
    const { error } = await supabase
      .from('user_data')
      .upsert({
        user_id: userId,
        resume_data: state.resume,
        design_config: state.design,
        progress_data: state.progress,
        history_data: state.history,
        updated_at: new Date()
      });

    if (error) throw error;
  } catch (e) {
    console.error('Failed to sync with cloud:', e);
  }
};

export const loadRemoteState = async (userId: string): Promise<AppState | null> => {
  try {
    const { data, error } = await supabase
      .from('user_data')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      // If no data found (new user), return null so we use defaults
      if (error.code === 'PGRST116') return null; 
      throw error;
    }

    if (data) {
      return {
        resume: data.resume_data,
        design: data.design_config,
        progress: data.progress_data,
        history: data.history_data || []
      };
    }
    return null;
  } catch (e) {
    console.error('Failed to load from cloud:', e);
    return null;
  }
};

// Unified wrapper to save both
export const saveState = (state: AppState, userId?: string) => {
  saveLocalState(state);
  if (userId) {
    // Debounce or just fire and forget for now
    saveRemoteState(userId, state);
  }
};

// Unified wrapper to load (prefer cloud, fallback to local)
export const loadState = async (userId?: string): Promise<AppState | null> => {
  if (userId) {
    const remote = await loadRemoteState(userId);
    if (remote) {
      saveLocalState(remote); // Sync local with cloud
      return remote;
    }
  }
  return loadLocalState();
};

export const calculateLevel = (xp: number) => {
  return Math.floor(xp / 100) + 1;
};

export const getNextLevelXp = (level: number) => {
  return level * 100;
};