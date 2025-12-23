import React, { useState, useEffect } from 'react';
import { ResumeData } from '../types';
import { ArrowRight, CheckCircle, User, Briefcase, Award, Mail, Lock, Loader2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface OnboardingWizardProps {
  onComplete: (data: Partial<ResumeData>) => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ onComplete }) => {
  const [step, setStep] = useState(() => {
    const saved = sessionStorage.getItem('jobai_wizard_step');
    return saved ? parseInt(saved) : 1;
  });
  const TOTAL_STEPS = 5;
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: '',
    skills: ''
  });

  // Check for existing session to skip registration step if already logged in
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && step < 3) {
        setStep(3);
      }
    };
    checkSession();
  }, []);

  // Persist step
  useEffect(() => {
    sessionStorage.setItem('jobai_wizard_step', step.toString());
  }, [step]);

  const handleRegister = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        // Successful registration, move to next step
        // If session is established immediately, App might remount this component
        // Persistence handles the step retention.
        setStep(step + 1);
      }
    } catch (e: any) {
      setAuthError(e.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = async () => {
    if (step === 2) {
      await handleRegister();
    } else if (step < TOTAL_STEPS) {
      setStep(step + 1);
    } else {
      // Finalize
      sessionStorage.removeItem('jobai_wizard_step');
      onComplete({
        personalInfo: {
          fullName: formData.fullName,
          email: formData.email,
          role: formData.role,
          phone: '',
          linkedin: '',
          portfolio: '',
          summary: `Aspiring ${formData.role} with experience in ${formData.skills}. Ready to leverage skills in a challenging environment.`,
          location: ''
        },
        skills: formData.skills.split(',').map(s => s.trim()).filter(Boolean)
      });
    }
  };

  const isStepValid = () => {
    if (step === 2 && (!formData.fullName || !formData.email || !formData.password)) return false;
    if (step === 3 && !formData.role) return false;
    if (step === 4 && !formData.skills) return false;
    return true;
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800/50 rounded-3xl w-full max-w-lg shadow-2xl relative overflow-hidden flex flex-col animate-in zoom-in duration-500 min-h-[600px]">
        {/* Background Gradients */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[60px] pointer-events-none -mr-16 -mt-16"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-[60px] pointer-events-none -ml-16 -mb-16"></div>

        {/* Progress Bar */}
        <div className="h-1 bg-slate-800 w-full relative z-10">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 ease-out"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          ></div>
        </div>

        <div className="p-8 flex-1 relative z-10 flex flex-col justify-center">
          {step === 1 && (
            <div className="text-center space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="w-20 h-20 bg-gradient-to-tr from-indigo-500 to-purple-500 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-500/20">
                <Award size={40} />
              </div>
              <h2 className="text-3xl font-bold text-white tracking-tight">Welcome to Job AI</h2>
              <p className="text-slate-400 text-lg leading-relaxed">
                Your premium career acceleration suite. Let's build your professional profile in less than 60 seconds.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="flex items-center gap-4 mb-4">
                <div className="p-3 bg-slate-800 rounded-xl text-indigo-400 border border-slate-700"><User size={24} /></div>
                <h2 className="text-xl font-bold text-white">Create Account</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-indigo-300 uppercase mb-2 block tracking-wider">Full Name</label>
                  <input 
                    value={formData.fullName}
                    onChange={e => setFormData({...formData, fullName: e.target.value})}
                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-600"
                    placeholder="e.g. Alex Taylor"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-indigo-300 uppercase mb-2 block tracking-wider">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input 
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData({...formData, email: e.target.value})}
                      className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl pl-11 pr-4 py-4 text-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-600"
                      placeholder="alex@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-indigo-300 uppercase mb-2 block tracking-wider">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input 
                      type="password"
                      value={formData.password}
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl pl-11 pr-4 py-4 text-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-600"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
                {authError && (
                  <div className="text-rose-400 text-sm bg-rose-900/20 p-3 rounded-lg border border-rose-500/30">
                    {authError}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-slate-800 rounded-xl text-purple-400 border border-slate-700"><Briefcase size={24} /></div>
                <h2 className="text-xl font-bold text-white">Career Goal</h2>
              </div>
              <div>
                <label className="text-xs font-bold text-indigo-300 uppercase mb-2 block tracking-wider">Target Job Role</label>
                <input 
                  value={formData.role}
                  onChange={e => setFormData({...formData, role: e.target.value})}
                  className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-600"
                  placeholder="e.g. Frontend Developer"
                  autoFocus
                />
                <p className="text-xs text-slate-500 mt-3">We'll tailor your resume and interview questions to this role.</p>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-slate-800 rounded-xl text-emerald-400 border border-slate-700"><Award size={24} /></div>
                <h2 className="text-xl font-bold text-white">Your Expertise</h2>
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-300 uppercase mb-2 block tracking-wider">Top Skills (Comma separated)</label>
                <input 
                  value={formData.skills}
                  onChange={e => setFormData({...formData, skills: e.target.value})}
                  className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-600"
                  placeholder="e.g. React, Node.js, Design"
                  autoFocus
                />
                <p className="text-xs text-slate-500 mt-3 ml-1">Used to auto-generate your summary and match jobs.</p>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="text-center space-y-6 animate-in zoom-in duration-300">
               <div className="w-24 h-24 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce border border-emerald-500/20">
                <CheckCircle size={48} />
              </div>
              <h2 className="text-2xl font-bold text-white">Profile Ready!</h2>
              <p className="text-slate-400">
                Your data is securely saved. Head to your dashboard to unlock your first achievement.
              </p>
              <div className="bg-emerald-900/20 p-4 rounded-xl border border-emerald-500/20 text-sm text-emerald-200 inline-block">
                 <span className="text-emerald-400 font-bold">+50 XP</span> Initial Setup Bonus
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-white/5 flex justify-between items-center bg-slate-900/50 relative z-10">
           <div className="flex gap-2">
             {[1,2,3,4,5].map(i => (
               <div key={i} className={`w-2 h-2 rounded-full transition-all duration-300 ${i === step ? 'bg-indigo-500 w-4' : 'bg-slate-700'}`}></div>
             ))}
           </div>
           <button
             onClick={handleNext}
             disabled={!isStepValid() || isLoading}
             className={`px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all ${
               isStepValid() && !isLoading
                 ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-500/25 hover:-translate-y-0.5' 
                 : 'bg-slate-800 text-slate-500 cursor-not-allowed'
             }`}
           >
             {isLoading ? (
               <Loader2 size={18} className="animate-spin" />
             ) : (
               <>
                 {step === 1 ? 'Get Started' : step === TOTAL_STEPS ? 'Go to Dashboard' : 'Next'}
                 {step !== TOTAL_STEPS && <ArrowRight size={18} />}
               </>
             )}
           </button>
        </div>
      </div>
    </div>
  );
};