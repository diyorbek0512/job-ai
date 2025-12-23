import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { supabase } from './services/supabaseClient';
import {
  AppSection,
  ResumeData,
  ResumeDesignConfig,
  JobMatchResult,
  InterviewQnA,
  CareerPath,
  UserProgress,
  ResumeVersion,
  SkillGap,
  ChatMessage
} from './types';
import ResumePreview from './components/ResumePreview';
import { OnboardingWizard } from './components/OnboardingWizard';
import { saveState, loadState, defaultProgress, calculateLevel, getNextLevelXp } from './services/storage';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  MessageSquare,
  TrendingUp,
  CreditCard,
  ChevronRight,
  Plus,
  Trash2,
  Wand2,
  CheckCircle,
  AlertCircle,
  Palette,
  Type,
  LayoutTemplate,
  Menu,
  X,
  Bell,
  Star,
  Trophy,
  Zap,
  Lock,
  BarChart3,
  RefreshCw,
  History,
  Save,
  RotateCcw,
  Eye,
  PenTool,
  Sparkles,
  User,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Globe,
  GraduationCap,
  Code,
  Wrench,
  Lightbulb,
  Map,
  Scale,
  Calendar,
  Clock,
  Link as LinkIcon,
  Award,
  BookOpen,
  XCircle,
  ArrowRight,
  Mic,
  Video,
  StopCircle,
  Play,
  DollarSign,
  FileUser,
  FileSignature,
  Headset,
  BookOpenCheck,
  GraduationCap as GradCap,
  ExternalLink,
  Crown,
  Check,
  Settings,
  Camera,
  Upload,
  Volume2,
  MicOff,
  LogOut
} from 'lucide-react';
import {
  analyzeResumeForATS,
  optimizeResumeSummary,
  generateCoverLetter,
  matchJobs,
  generateInterviewQuestions,
  evaluateInterviewAnswer,
  getCareerGuidance,
  analyzeSkillGaps,
  chatWithTutor
} from './services/geminiService';

// --- Default Data ---
const initialResume: ResumeData = {
  personalInfo: {
    fullName: "Alex Taylor",
    email: "alex.taylor@example.com",
    phone: "+1 (555) 123-4567",
    linkedin: "linkedin.com/in/alextaylor",
    portfolio: "alextaylor.dev",
    summary: "Motivated software engineer with 2 years of experience in React and Node.js. Passionate about building scalable web applications and intuitive user interfaces.",
    location: "New York, NY",
    role: "Frontend Developer"
  },
  education: [
    { id: '1', school: "Tech University", degree: "B.S. Computer Science", year: "2023", description: "Graduated with Honors. Dean's List 2021-2023." }
  ],
  experience: [
    { id: '1', company: "StartUp Inc", role: "Junior Developer", duration: "2023 - Present", details: "Developed responsive UI components using React and Tailwind CSS.\nCollaborated with UX designers to improve user flow by 20%.\nOptimized backend API performance reducing latency by 15%." }
  ],
  skills: ["React", "TypeScript", "Tailwind CSS", "Node.js", "Git", "PostgreSQL"],
  projects: []
};

const initialDesign: ResumeDesignConfig = {
  template: 'ATS',
  font: 'SERIF',
  accentColor: '#0ea5e9', // sky-500
  fontSize: 'MEDIUM'
};

// --- Helper Functions for Live API ---
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function createBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

// --- Components ---

const NavButton = ({ active, onClick, icon: Icon, label, badge }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden ${active
        ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/10 text-white font-medium shadow-[0_0_20px_rgba(99,102,241,0.15)] border border-indigo-500/20'
        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'
      }`}
  >
    {active && <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 shadow-[0_0_10px_#6366f1]"></div>}
    <Icon size={20} className={`transition-colors ${active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
    <span className="flex-1 text-left relative z-10">{label}</span>
    {badge && <span className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">{badge}</span>}
  </button>
);

const SectionHeader = ({ title, subtitle }: { title: string, subtitle: string }) => (
  <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400 mb-2 tracking-tight">{title}</h2>
    <p className="text-slate-400 text-lg font-light leading-relaxed">{subtitle}</p>
  </div>
);

const InputGroup = ({ label, value, onChange, placeholder, type = "text", className = "", icon: Icon }: any) => (
  <div className={`flex flex-col gap-2 ${className}`}>
    <label className="text-xs font-semibold text-indigo-300/80 uppercase tracking-wider pl-1">{label}</label>
    <div className="relative group/input">
      {Icon && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-hover/input:text-indigo-400 pointer-events-none">
          <Icon size={18} />
        </div>
      )}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-slate-900/50 border border-slate-700/50 rounded-xl py-3 text-slate-200 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 outline-none transition-all placeholder:text-slate-600 hover:border-slate-600/80 hover:bg-slate-900/80 text-base shadow-inner ${Icon ? 'pl-11 pr-4' : 'px-4'}`}
      />
    </div>
  </div>
);

const TextAreaGroup = ({ label, value, onChange, placeholder, rows = 4 }: any) => (
  <div className="flex flex-col gap-2">
    <label className="text-xs font-semibold text-indigo-300/80 uppercase tracking-wider pl-1">{label}</label>
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-200 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 outline-none transition-all placeholder:text-slate-600 resize-none hover:border-slate-600/80 hover:bg-slate-900/80 text-base shadow-inner"
    />
  </div>
);

// --- Live Interview Component ---
const LiveInterview = ({ role }: { role: string }) => {
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState('Disconnected');
  const [volume, setVolume] = useState(0);
  const [hasPermission, setHasPermission] = useState(false);
  const sessionRef = useRef<any>(null);

  // Audio Refs
  const nextStartTimeRef = useRef(0);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  useEffect(() => {
    return () => {
      // Cleanup
      disconnect();
    };
  }, []);

  const requestPermissions = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasPermission(true);
    } catch (e) {
      alert("Microphone access is required for the live interview.");
    }
  };

  const connect = async () => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey) return alert("Gemini API Key missing. Please check your .env.local file.");

    setStatus('Connecting...');
    const ai = new GoogleGenAI(apiKey);

    inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const outputNode = outputAudioContextRef.current.createGain();
    outputNode.connect(outputAudioContextRef.current.destination);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.0-flash-exp',
        callbacks: {
          onopen: () => {
            setStatus('Connected');
            setActive(true);

            // Audio Input Setup
            if (!inputAudioContextRef.current) return;
            const source = inputAudioContextRef.current.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);

            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              // Simple volume visualization
              let sum = 0;
              for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
              setVolume(Math.sqrt(sum / inputData.length));

              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;

            if (base64Audio && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);

              const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                ctx,
                24000,
                1
              );

              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNode);
              source.addEventListener('ended', () => sourcesRef.current.delete(source));

              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onclose: () => {
            setStatus('Disconnected');
            setActive(false);
          },
          onerror: (e) => {
            console.error(e);
            setStatus('Error');
            setActive(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: `You are an experienced, professional hiring manager interviewing a candidate for the role of ${role}. 
          Start by briefly introducing yourself and asking the first interview question. 
          Ask one question at a time. Listen to the answer, then ask a follow-up or move to the next question. 
          Keep your responses concise and spoken naturally.`,
        },
      });
      sessionRef.current = sessionPromise;

    } catch (e) {
      console.error(e);
      setStatus('Failed to connect');
    }
  };

  const disconnect = async () => {
    if (sessionRef.current) {
      const session = await sessionRef.current;
      session.close();
    }
    if (inputAudioContextRef.current) inputAudioContextRef.current.close();
    if (outputAudioContextRef.current) outputAudioContextRef.current.close();
    setActive(false);
    setStatus('Disconnected');
    setVolume(0);
  };

  if (!hasPermission) {
    return (
      <div className="glass p-10 rounded-3xl border border-white/5 flex flex-col items-center text-center justify-center min-h-[400px]">
        <div className="w-20 h-20 bg-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center mb-6 animate-pulse">
          <Mic size={40} />
        </div>
        <h3 className="text-2xl font-bold text-white mb-2">Permission Required</h3>
        <p className="text-slate-400 max-w-md mb-8">
          Microphone access is required to simulate a realistic voice interview.
          Your audio is sent to the AI for real-time interaction and not stored permanently.
        </p>
        <button
          onClick={requestPermissions}
          className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg transition-all"
        >
          Grant Microphone Access
        </button>
      </div>
    );
  }

  return (
    <div className="glass p-8 rounded-3xl border border-white/5 flex flex-col items-center justify-center min-h-[500px] relative overflow-hidden">
      {/* Background Pulse */}
      {active && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl animate-pulse"></div>
        </div>
      )}

      <div className="relative z-10 text-center">
        <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-8 transition-all duration-300 ${active ? 'bg-indigo-500 text-white shadow-[0_0_50px_rgba(99,102,241,0.5)]' : 'bg-slate-800 text-slate-500'}`}>
          {active ? <Volume2 size={48} className="animate-bounce" /> : <MicOff size={48} />}
        </div>

        <h3 className="text-3xl font-bold text-white mb-2">
          {active ? 'Interview in Progress' : 'Ready to Start?'}
        </h3>
        <p className={`text-lg mb-8 font-medium ${status === 'Connected' ? 'text-emerald-400' : 'text-slate-400'}`}>
          Status: {status}
        </p>

        {active && (
          <div className="flex gap-1 justify-center h-8 mb-8 items-end">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-2 bg-indigo-400 rounded-full transition-all duration-75"
                style={{ height: `${Math.max(10, volume * 100 * (i + 1) * 0.5)}%` }}
              ></div>
            ))}
          </div>
        )}

        {!active ? (
          <button
            onClick={connect}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl transition-all flex items-center gap-3 mx-auto"
          >
            <Mic size={24} /> Start Voice Session
          </button>
        ) : (
          <button
            onClick={disconnect}
            className="bg-rose-600 hover:bg-rose-500 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl transition-all flex items-center gap-3 mx-auto"
          >
            <StopCircle size={24} /> End Interview
          </button>
        )}
      </div>
    </div>
  );
};

// --- Interview Recorder Component ---
const InterviewRecorder = ({
  qId,
  onStop
}: {
  qId: string,
  onStop: (blob: Blob) => void
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    return () => {
      // Cleanup tracks
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(s);
      setHasPermission(true);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Camera/Microphone access is needed for the mock interview.");
    }
  };

  const startRecording = () => {
    if (!stream) return;
    chunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : "audio/webm";

    const recorder = new MediaRecorder(stream, { mimeType });

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      onStop(blob);
    };

    recorder.start();
    setIsRecording(true);
    mediaRecorderRef.current = recorder;
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  if (!hasPermission) {
    return (
      <div className="bg-slate-900 rounded-xl overflow-hidden relative border border-white/10 mt-4 aspect-video flex flex-col items-center justify-center p-6 text-center">
        <Camera size={32} className="text-slate-500 mb-4" />
        <p className="text-sm text-slate-300 mb-4">Camera and microphone access are required to analyze your answer delivery and body language.</p>
        <button
          onClick={startCamera}
          className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors"
        >
          Grant Access
        </button>
      </div>
    );
  }

  return (
    <div className="bg-black/40 rounded-xl overflow-hidden relative border border-white/10 mt-4 aspect-video">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover transform scale-x-[-1]"
      />

      <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white px-6 py-2 rounded-full font-bold shadow-lg transition-all"
          >
            <Mic size={18} /> Start Recording
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-6 py-2 rounded-full font-bold shadow-lg border border-slate-600 animate-pulse transition-all"
          >
            <StopCircle size={18} /> Stop & Submit
          </button>
        )}
      </div>

      <div className="absolute top-4 left-4 bg-black/50 px-3 py-1 rounded-full flex items-center gap-2 backdrop-blur-md">
        <Video size={14} className="text-emerald-400" />
        <span className="text-xs text-white font-medium">Camera Active</span>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>(AppSection.DASHBOARD);
  const [resume, setResume] = useState<ResumeData>(initialResume);
  const [design, setDesign] = useState<ResumeDesignConfig>(initialDesign);
  const [progress, setProgress] = useState<UserProgress>(defaultProgress);
  const [history, setHistory] = useState<ResumeVersion[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  // Builder State
  const [builderTab, setBuilderTab] = useState<'CONTENT' | 'DESIGN' | 'HISTORY'>('CONTENT');
  const [mobileTab, setMobileTab] = useState<'EDITOR' | 'PREVIEW'>('EDITOR');
  const [versionName, setVersionName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // AI States
  const [atsScore, setAtsScore] = useState<{ score: number; suggestions: string[] } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [coverLetter, setCoverLetter] = useState<string>("");
  const [jobDesc, setJobDesc] = useState("");
  const [isGeneratingCL, setIsGeneratingCL] = useState(false);

  // Job Match State
  const [jobMatches, setJobMatches] = useState<JobMatchResult[]>([]);
  const [isMatching, setIsMatching] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobMatchResult | null>(null);

  // Interview State
  const [interviewQs, setInterviewQs] = useState<InterviewQnA[]>([]);
  const [interviewConfig, setInterviewConfig] = useState({ role: '', type: 'Mixed' });
  const [isGeneratingQs, setIsGeneratingQs] = useState(false);
  const [analyzingAnswerId, setAnalyzingAnswerId] = useState<string | null>(null);
  const [activeRecorderId, setActiveRecorderId] = useState<string | null>(null);
  const [interviewMode, setInterviewMode] = useState<'STRUCTURED' | 'LIVE'>('STRUCTURED');

  // Skills & Tutor State
  const [skillGaps, setSkillGaps] = useState<SkillGap[]>([]);
  const [isAnalyzingSkills, setIsAnalyzingSkills] = useState(false);
  const [tutorContext, setTutorContext] = useState<string>('');
  const [tutorMessages, setTutorMessages] = useState<ChatMessage[]>([]);
  const [isTutorTyping, setIsTutorTyping] = useState(false);
  const [tutorInput, setTutorInput] = useState('');

  // Pricing State
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');

  // Profile Upload Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Retention & Persistence ---

  // Load State on Mount
  useEffect(() => {
    const initializeData = async () => {
      // Check for active session
      const { data: { session: existingSession } } = await supabase.auth.getSession();
      setSession(existingSession);

      const userId = existingSession?.user?.id;
      const loaded = await loadState(userId);

      if (loaded) {
        setResume(loaded.resume);
        setDesign(loaded.design);
        setProgress(loaded.progress);
        if (loaded.history) setHistory(loaded.history);
      }
      setLoading(false);
    };

    initializeData();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session?.user) {
        setLoading(true);
        // Reload data for the new user
        const loaded = await loadState(session.user.id);
        if (loaded) {
          setResume(loaded.resume);
          setDesign(loaded.design);
          setProgress(loaded.progress);
          if (loaded.history) setHistory(loaded.history);
        } else {
          // If new user with no data, reset to defaults but keep onboarding status if necessary
          // For now, we assume OnboardingWizard handles the initial save
        }
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Save State on Change
  useEffect(() => {
    if (!loading) {
      saveState({ resume, design, progress, history }, session?.user?.id);
    }
  }, [resume, design, progress, history, loading, session]);

  // Sync role with resume if empty
  useEffect(() => {
    if (resume.personalInfo.role && !interviewConfig.role) {
      setInterviewConfig(prev => ({ ...prev, role: resume.personalInfo.role }));
    }
  }, [resume.personalInfo.role, interviewConfig.role]);

  // Gamification Helper
  const awardXP = (amount: number, statKey?: keyof UserProgress['stats']) => {
    setProgress(prev => {
      const newXp = prev.xp + amount;
      const newLevel = calculateLevel(newXp);
      const levelUp = newLevel > prev.level;

      let newBadges = [...prev.badges];
      if (levelUp) newBadges.push(`Level ${newLevel}`);
      if (newXp >= 100 && !newBadges.includes('Rookie')) newBadges.push('Rookie');
      if (newXp >= 500 && !newBadges.includes('Pro')) newBadges.push('Pro');

      // Update Stats
      const newStats = { ...prev.stats };
      if (statKey) {
        newStats[statKey] = (newStats[statKey] || 0) + 1;

        // Milestone Badges
        if (statKey === 'jobMatches' && newStats.jobMatches === 5 && !newBadges.includes('Job Hunter')) {
          newBadges.push('Job Hunter');
        }
        if (statKey === 'interviews' && newStats.interviews === 5 && !newBadges.includes('Orator')) {
          newBadges.push('Orator');
        }
      }

      // Add Notification if Level Up or Badge
      const newNotifications = [...prev.notifications];
      if (levelUp) {
        newNotifications.unshift({
          id: Date.now().toString(),
          title: 'Level Up!',
          message: `You reached Level ${newLevel}. Keep it up!`,
          type: 'TIP',
          read: false,
          date: new Date().toISOString()
        });
      }

      return {
        ...prev,
        xp: newXp,
        level: newLevel,
        badges: newBadges,
        stats: newStats,
        notifications: newNotifications
      };
    });
  };

  // Resume Form Handlers
  const updatePersonalInfo = (field: string, value: string) => {
    setResume(prev => ({ ...prev, personalInfo: { ...prev.personalInfo, [field]: value } }));
  };

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        // Basic check to ensure it's an image
        if (result.startsWith('data:image')) {
          updatePersonalInfo('profilePicture', result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    // Reset to defaults or show onboarding
    setResume(initialResume);
    setProgress(defaultProgress);
    localStorage.clear(); // Clear all local storage
    window.location.reload();
  };

  const handleAIAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeResumeForATS(resume);
      setAtsScore(result);

      setProgress(prev => ({
        ...prev,
        resumeScoreHistory: [...prev.resumeScoreHistory, { date: new Date().toISOString(), score: result.score }]
      }));

      awardXP(50, 'resumesCreated');
    } catch (e) {
      console.error(e);
      alert("Failed to analyze resume. Check API Key.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleOptimizeSummary = async () => {
    setIsAnalyzing(true);
    try {
      const optimized = await optimizeResumeSummary(resume.personalInfo.summary, resume.personalInfo.role);
      updatePersonalInfo('summary', optimized);
      awardXP(20);
    } catch (e) {
      alert("Optimization failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleMatchJobs = async () => {
    setIsMatching(true);
    try {
      const matches = await matchJobs(resume);
      setJobMatches(matches);
      awardXP(30, 'jobMatches');
    } catch (e) {
      alert("Job matching failed.");
    } finally {
      setIsMatching(false);
    }
  };

  const handleGenerateQuestions = async () => {
    if (!interviewConfig.role) return alert("Please specify a target role.");
    setIsGeneratingQs(true);
    try {
      const qs = await generateInterviewQuestions(interviewConfig.role, interviewConfig.type);
      setInterviewQs(qs.map(q => ({ ...q, userAnswer: '' })));
      awardXP(10);
    } catch (e) {
      alert("Failed to generate questions.");
    } finally {
      setIsGeneratingQs(false);
    }
  };

  const handleAnalyzeAnswer = async (qId: string, question: string, answer: string, audioBlob?: Blob) => {
    if (!answer.trim() && !audioBlob) return;
    setAnalyzingAnswerId(qId);

    try {
      let feedback;
      if (audioBlob) {
        // Convert blob to base64
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          feedback = await evaluateInterviewAnswer(question, "Audio Answer", base64Audio);
          finishAnalysis(qId, feedback);
        }
      } else {
        feedback = await evaluateInterviewAnswer(question, answer);
        finishAnalysis(qId, feedback);
      }
    } catch (e) {
      alert("Failed to analyze answer.");
      setAnalyzingAnswerId(null);
    }
  };

  const finishAnalysis = (qId: string, feedback: any) => {
    setInterviewQs(prev => prev.map(q => q.id === qId ? { ...q, feedback } : q));
    awardXP(30, 'interviews');
    setAnalyzingAnswerId(null);
    setActiveRecorderId(null); // Close recorder
  };

  const handleAnalyzeSkills = async () => {
    setIsAnalyzingSkills(true);
    try {
      const gaps = await analyzeSkillGaps(resume);
      setSkillGaps(gaps);
      awardXP(40);
    } catch (e) {
      alert("Skill analysis failed.");
    } finally {
      setIsAnalyzingSkills(false);
    }
  };

  const handleStartTutoring = (skill: string) => {
    setTutorContext(skill);
    setActiveSection(AppSection.AI_TUTOR);

    // Automatically trigger the first plan
    const initialUserMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: `I want to learn **${skill}**. Please create a study plan for me.`,
      timestamp: new Date().toISOString()
    };

    setTutorMessages([initialUserMsg]);
    setIsTutorTyping(true);

    chatWithTutor([initialUserMsg], skill).then(responseText => {
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date().toISOString()
      };
      setTutorMessages([initialUserMsg, aiMsg]);
      setIsTutorTyping(false);
    }).catch(() => setIsTutorTyping(false));
  };

  const handleTutorSendMessage = async () => {
    if (!tutorInput.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: tutorInput,
      timestamp: new Date().toISOString()
    };

    setTutorMessages(prev => [...prev, userMsg]);
    setTutorInput('');
    setIsTutorTyping(true);

    try {
      const responseText = await chatWithTutor([...tutorMessages, userMsg], tutorContext || resume.personalInfo.role);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date().toISOString()
      };
      setTutorMessages(prev => [...prev, aiMsg]);
      awardXP(5, 'skillsLearned');
    } catch (e) {
      alert("Tutor is momentarily unavailable.");
    } finally {
      setIsTutorTyping(false);
    }
  };

  const handleOnboardingComplete = (data: Partial<ResumeData>) => {
    setResume(prev => {
      const updated = {
        ...prev,
        ...data,
        personalInfo: { ...prev.personalInfo, ...data.personalInfo }
      };
      return updated;
    });

    // We must update progress state first to trigger awardXP correctly or batch them
    setProgress(prev => {
      const updatedProgress = { ...prev, onboardingComplete: true };

      // Calculate XP award here directly to ensure we save the final state
      const newXp = updatedProgress.xp + 50;
      const newLevel = calculateLevel(newXp);
      const levelUp = newLevel > updatedProgress.level;
      let newBadges = [...updatedProgress.badges];
      if (levelUp) newBadges.push(`Level ${newLevel}`);

      const finalProgress = {
        ...updatedProgress,
        xp: newXp,
        level: newLevel,
        badges: newBadges
      };

      // Save to cloud immediately with correct data
      if (session?.user?.id) {
        saveState({
          resume: {
            ...resume,
            ...data,
            personalInfo: { ...resume.personalInfo, ...data.personalInfo }
          },
          design: design,
          progress: finalProgress,
          history: history
        }, session.user.id);
      }

      return finalProgress;
    });
  };

  // --- Version History Handlers ---
  const handleCreateVersion = () => {
    const name = versionName.trim() || `Version ${new Date().toLocaleTimeString()}`;
    const newVersion: ResumeVersion = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      name: name,
      data: JSON.parse(JSON.stringify(resume)), // Deep copy
      design: JSON.parse(JSON.stringify(design)) // Deep copy of design
    };
    // Limit history to 20 items to prevent storage bloat
    setHistory(prev => [newVersion, ...prev].slice(0, 20));
    setVersionName('');
  };

  const handleRestoreVersion = (version: ResumeVersion) => {
    if (window.confirm(`Are you sure you want to restore "${version.name}"? Current unsaved changes will be lost.`)) {
      setResume(JSON.parse(JSON.stringify(version.data))); // Deep copy
      if (version.design) {
        setDesign(JSON.parse(JSON.stringify(version.design)));
      }
      alert("Resume and design settings restored successfully!");
    }
  };

  const handleDeleteVersion = (id: string) => {
    if (window.confirm("Delete this version permanently?")) {
      setHistory(prev => prev.filter(v => v.id !== id));
    }
  };

  const handleManualSave = () => {
    setIsSaving(true);
    saveState({ resume, design, progress, history }, session?.user?.id);
    setTimeout(() => setIsSaving(false), 1500);
  };

  // Helper for array updates
  const updateResumeArray = (section: 'experience' | 'education' | 'projects', index: number, field: string, value: string) => {
    setResume(prev => {
      const newArray = [...prev[section]];
      newArray[index] = { ...newArray[index], [field]: value };
      return { ...prev, [section]: newArray };
    });
  };

  const addItem = (section: 'experience' | 'education' | 'projects') => {
    setResume(prev => {
      const newItem = section === 'experience'
        ? { id: Date.now().toString(), company: '', role: '', duration: '', details: '' }
        : section === 'education'
          ? { id: Date.now().toString(), school: '', degree: '', year: '', description: '' }
          : { id: Date.now().toString(), name: '', description: '', link: '' };
      return { ...prev, [section]: [...prev[section], newItem] };
    });
  };

  const removeItem = (section: 'experience' | 'education' | 'projects', index: number) => {
    setResume(prev => {
      const newArray = [...prev[section]];
      newArray.splice(index, 1);
      return { ...prev, [section]: newArray };
    });
  };

  // --- Views ---

  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {resume.personalInfo.fullName.split(' ')[0]}</h1>
          <p className="text-slate-400">Here is your career progress overview.</p>
        </div>
        <div className="text-right hidden md:block">
          <div className="text-2xl font-bold text-white">{new Date().toLocaleDateString()}</div>
          <div className="text-indigo-400 font-medium">Pro Plan Active</div>
        </div>
      </div>

      {/* New XP Progress Section */}
      <div className="glass p-6 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <Trophy size={140} />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <div className="text-sm font-bold text-indigo-400 uppercase tracking-wider mb-1">Current XP</div>
            <div className="text-4xl font-bold text-white mb-2">{progress.xp} <span className="text-lg text-slate-500 font-medium">/ {getNextLevelXp(progress.level)}</span></div>
            <p className="text-slate-300">Level {progress.level} • <span className="text-indigo-300 font-medium animate-pulse">Earn more XP to unlock premium AI features!</span></p>
          </div>
          <div className="w-full md:w-1/3">
            <div className="h-4 bg-slate-800 rounded-full overflow-hidden border border-slate-700 relative">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-1000 relative"
                style={{ width: `${(progress.xp % 100)}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div>
              </div>
            </div>
            <div className="flex justify-between text-xs text-slate-500 mt-2 font-medium">
              <span>Level {progress.level}</span>
              <span>Level {progress.level + 1}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass p-6 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-indigo-500/30 transition-all">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Briefcase size={80} />
          </div>
          <div className="text-3xl font-bold text-white mb-1">{progress.stats.jobMatches}</div>
          <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Jobs Matched</div>
        </div>
        <div className="glass p-6 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-emerald-500/30 transition-all">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Headset size={80} />
          </div>
          <div className="text-3xl font-bold text-white mb-1">{progress.stats.interviews}</div>
          <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Mock Interviews</div>
        </div>
        <div className="glass p-6 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-purple-500/30 transition-all">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <GradCap size={80} />
          </div>
          <div className="text-3xl font-bold text-white mb-1">{progress.stats.skillsLearned}</div>
          <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Skills Mastered</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass p-6 rounded-2xl border border-white/5">
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <Bell size={20} className="text-amber-400" /> Recent Notifications
          </h3>
          <div className="space-y-4">
            {progress.notifications.length > 0 ? progress.notifications.slice(0, 3).map(notif => (
              <div key={notif.id} className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex gap-4">
                <div className="mt-1">
                  {notif.type === 'TIP' ? <Lightbulb size={18} className="text-amber-400" /> : <Award size={18} className="text-indigo-400" />}
                </div>
                <div>
                  <div className="font-bold text-slate-200 text-sm">{notif.title}</div>
                  <div className="text-slate-400 text-xs mt-1">{notif.message}</div>
                </div>
              </div>
            )) : (
              <div className="text-slate-500 text-center py-4">No new notifications</div>
            )}
          </div>
        </div>

        <div className="glass p-6 rounded-2xl border border-white/5">
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <Trophy size={20} className="text-yellow-400" /> Achievements
          </h3>
          <div className="flex flex-wrap gap-2">
            {progress.badges.map((badge, i) => (
              <span key={i} className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center gap-2">
                <Star size={12} className="text-yellow-500" /> {badge}
              </span>
            ))}
            {progress.badges.length === 0 && <span className="text-slate-500 text-sm">No badges yet. Start your journey!</span>}
          </div>
        </div>
      </div>
    </div>
  );

  const renderResumeBuilder = () => (
    <div className="h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in">
      {/* Editor Column */}
      <div className={`flex-1 flex flex-col glass rounded-2xl border border-white/5 overflow-hidden ${mobileTab === 'PREVIEW' ? 'hidden md:flex' : 'flex'}`}>
        {/* Builder Tabs */}
        <div className="flex border-b border-white/5 bg-slate-900/50">
          <button onClick={() => setBuilderTab('CONTENT')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${builderTab === 'CONTENT' ? 'bg-indigo-600/10 text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-500 hover:text-slate-300'}`}>Content</button>
          <button onClick={() => setBuilderTab('DESIGN')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${builderTab === 'DESIGN' ? 'bg-indigo-600/10 text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-500 hover:text-slate-300'}`}>Design</button>
          <button onClick={() => setBuilderTab('HISTORY')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${builderTab === 'HISTORY' ? 'bg-indigo-600/10 text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-500 hover:text-slate-300'}`}>Versions</button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          {builderTab === 'CONTENT' && (
            <>
              {/* Personal Info */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-2">Personal Info</h3>
                <div className="grid grid-cols-2 gap-4">
                  <InputGroup label="Full Name" value={resume.personalInfo.fullName} onChange={(v: string) => updatePersonalInfo('fullName', v)} />
                  <InputGroup label="Role Title" value={resume.personalInfo.role} onChange={(v: string) => updatePersonalInfo('role', v)} />
                </div>
                <InputGroup label="Summary" value={resume.personalInfo.summary} onChange={(v: string) => updatePersonalInfo('summary', v)} />
                <div className="flex justify-end">
                  <button onClick={handleOptimizeSummary} disabled={isAnalyzing} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                    {isAnalyzing ? <RefreshCw className="animate-spin" size={12} /> : <Wand2 size={12} />} Optimize with AI
                  </button>
                </div>
              </div>

              {/* Experience */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h3 className="text-lg font-bold text-white">Experience</h3>
                  <button onClick={() => addItem('experience')} className="text-indigo-400 hover:text-indigo-300"><Plus size={20} /></button>
                </div>
                {resume.experience.map((exp, i) => (
                  <div key={exp.id} className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex justify-between">
                      <h4 className="font-bold text-slate-300">#{i + 1}</h4>
                      <button onClick={() => removeItem('experience', i)} className="text-rose-400 hover:text-rose-300"><Trash2 size={16} /></button>
                    </div>
                    <InputGroup label="Company" value={exp.company} onChange={(v: string) => updateResumeArray('experience', i, 'company', v)} />
                    <div className="grid grid-cols-2 gap-4">
                      <InputGroup label="Role" value={exp.role} onChange={(v: string) => updateResumeArray('experience', i, 'role', v)} />
                      <InputGroup label="Duration" value={exp.duration} onChange={(v: string) => updateResumeArray('experience', i, 'duration', v)} />
                    </div>
                    <TextAreaGroup label="Details" value={exp.details} onChange={(v: string) => updateResumeArray('experience', i, 'details', v)} />
                  </div>
                ))}
              </div>

              {/* Education */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h3 className="text-lg font-bold text-white">Education</h3>
                  <button onClick={() => addItem('education')} className="text-indigo-400 hover:text-indigo-300"><Plus size={20} /></button>
                </div>
                {resume.education.map((edu, i) => (
                  <div key={edu.id} className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex justify-between">
                      <h4 className="font-bold text-slate-300">#{i + 1}</h4>
                      <button onClick={() => removeItem('education', i)} className="text-rose-400 hover:text-rose-300"><Trash2 size={16} /></button>
                    </div>
                    <InputGroup label="School" value={edu.school} onChange={(v: string) => updateResumeArray('education', i, 'school', v)} />
                    <div className="grid grid-cols-2 gap-4">
                      <InputGroup label="Degree" value={edu.degree} onChange={(v: string) => updateResumeArray('education', i, 'degree', v)} />
                      <InputGroup label="Year" value={edu.year} onChange={(v: string) => updateResumeArray('education', i, 'year', v)} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Skills */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-2">Skills</h3>
                <TextAreaGroup label="List skills (comma separated)" value={resume.skills.join(', ')} onChange={(v: string) => setResume(prev => ({ ...prev, skills: v.split(', ') }))} rows={2} />
              </div>
            </>
          )}

          {builderTab === 'DESIGN' && (
            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-3 block">Template</label>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setDesign({ ...design, template: 'ATS' })} className={`p-4 rounded-xl border-2 transition-all ${design.template === 'ATS' ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-700 bg-slate-800/50'}`}>
                    <div className="font-bold text-white mb-1">ATS Friendly</div>
                    <div className="text-xs text-slate-400">Clean, parsing-optimized layout.</div>
                  </button>
                  <button onClick={() => setDesign({ ...design, template: 'VISUAL' })} className={`p-4 rounded-xl border-2 transition-all ${design.template === 'VISUAL' ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-700 bg-slate-800/50'}`}>
                    <div className="font-bold text-white mb-1">Visual Modern</div>
                    <div className="text-xs text-slate-400">Two-column layout with sidebar.</div>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-3 block">Accent Color</label>
                <div className="flex gap-3">
                  {['#0ea5e9', '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6'].map(color => (
                    <button
                      key={color}
                      onClick={() => setDesign({ ...design, accentColor: color })}
                      className={`w-10 h-10 rounded-full border-2 ${design.accentColor === color ? 'border-white' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-3 block">Font Style</label>
                <div className="flex gap-3">
                  <button onClick={() => setDesign({ ...design, font: 'SANS' })} className={`px-4 py-2 rounded-lg border text-sm font-bold ${design.font === 'SANS' ? 'bg-white text-black border-white' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>Sans Serif</button>
                  <button onClick={() => setDesign({ ...design, font: 'SERIF' })} className={`px-4 py-2 rounded-lg border text-sm font-serif font-bold ${design.font === 'SERIF' ? 'bg-white text-black border-white' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>Serif</button>
                </div>
              </div>
            </div>
          )}

          {builderTab === 'HISTORY' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                  placeholder="Version Name (e.g. 'Software Engineer')"
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm text-white"
                />
                <button onClick={handleCreateVersion} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-bold">Save</button>
              </div>
              <div className="space-y-2">
                {history.length === 0 && <div className="text-slate-500 text-center py-4">No saved versions</div>}
                {history.map(ver => (
                  <div key={ver.id} className="p-3 bg-slate-800/50 rounded-lg border border-slate-700 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-white text-sm">{ver.name}</div>
                      <div className="text-xs text-slate-500">{new Date(ver.timestamp).toLocaleString()}</div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleRestoreVersion(ver)} className="text-indigo-400 hover:text-indigo-300 p-2"><RotateCcw size={16} /></button>
                      <button onClick={() => handleDeleteVersion(ver.id)} className="text-rose-400 hover:text-rose-300 p-2"><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ATS Score Footer in Editor */}
        <div className="p-4 bg-slate-900 border-t border-white/5">
          <div className="flex justify-between items-center mb-2">
            <div className="text-xs font-bold text-slate-500 uppercase">ATS Score</div>
            {atsScore && <div className={`text-lg font-bold ${atsScore.score >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>{atsScore.score}/100</div>}
          </div>
          <button
            onClick={handleAIAnalysis}
            disabled={isAnalyzing}
            className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2"
          >
            {isAnalyzing ? <RefreshCw className="animate-spin" size={14} /> : <Zap size={14} />} Analyze Resume
          </button>
          {atsScore && atsScore.suggestions.length > 0 && (
            <div className="mt-3 p-3 bg-amber-500/10 rounded-lg border border-amber-500/20 text-xs text-amber-200">
              <div className="font-bold mb-1">Improvements:</div>
              <ul className="list-disc list-inside space-y-1">
                {atsScore.suggestions.slice(0, 2).map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Preview Column */}
      <div className={`flex-1 glass rounded-2xl border border-white/5 overflow-hidden flex flex-col ${mobileTab === 'EDITOR' ? 'hidden md:flex' : 'flex'}`}>
        <div className="flex-1 bg-slate-950/50 overflow-hidden relative">
          <ResumePreview data={resume} design={design} />
        </div>
      </div>

      {/* Mobile Toggle */}
      <div className="md:hidden fixed bottom-6 right-6 z-50 flex gap-2">
        <button onClick={() => setMobileTab('EDITOR')} className={`p-4 rounded-full shadow-xl ${mobileTab === 'EDITOR' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}><PenTool size={24} /></button>
        <button onClick={() => setMobileTab('PREVIEW')} className={`p-4 rounded-full shadow-xl ${mobileTab === 'PREVIEW' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}><Eye size={24} /></button>
      </div>
    </div>
  );

  const renderCoverLetter = () => (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <SectionHeader title="Cover Letter Generator" subtitle="Instantly craft a tailored cover letter for any job." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="glass p-6 rounded-2xl border border-white/5">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Briefcase size={20} className="text-indigo-400" /> Job Details
            </h3>
            <TextAreaGroup
              label="Paste Job Description"
              placeholder="Paste the full job description here..."
              value={jobDesc}
              onChange={setJobDesc}
              rows={12}
            />
            <div className="mt-4 pt-4 border-t border-white/5">
              <button
                onClick={async () => {
                  if (!jobDesc.trim()) return alert("Please paste a job description first.");
                  setIsGeneratingCL(true);
                  try {
                    const letter = await generateCoverLetter(resume, jobDesc, 'Formal');
                    setCoverLetter(letter);
                    awardXP(20, 'coverLetters');
                  } catch (e) {
                    alert("Failed to generate cover letter.");
                  } finally {
                    setIsGeneratingCL(false);
                  }
                }}
                disabled={isGeneratingCL || !jobDesc}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-3 rounded-xl font-bold shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isGeneratingCL ? <RefreshCw className="animate-spin" /> : <Sparkles />} Generate Letter
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass p-6 rounded-2xl border border-white/5 h-full min-h-[500px] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText size={20} className="text-emerald-400" /> Result
              </h3>
              {coverLetter && (
                <button onClick={() => { navigator.clipboard.writeText(coverLetter); alert("Copied!") }} className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
                  <CheckCircle size={14} /> Copy
                </button>
              )}
            </div>
            {coverLetter ? (
              <textarea
                className="flex-1 w-full bg-slate-900/50 border border-slate-700/50 rounded-xl p-4 text-slate-300 leading-relaxed focus:ring-2 focus:ring-indigo-500/50 outline-none resize-none"
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-600 border-2 border-dashed border-slate-800 rounded-xl">
                <FileText size={48} className="mb-4 opacity-50" />
                <p>Generated letter will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderJobMatch = () => (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <SectionHeader title="Job Match" subtitle="AI-curated opportunities tailored to your resume." />

      <div className="flex justify-between items-center">
        <p className="text-slate-400">Based on your profile: <span className="text-white font-bold">{resume.personalInfo.role}</span></p>
        <button
          onClick={handleMatchJobs}
          disabled={isMatching}
          className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-xl font-bold shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
        >
          {isMatching ? <RefreshCw className="animate-spin" size={18} /> : <Briefcase size={18} />} Find Matches
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {jobMatches.map((job, i) => (
          <div key={i} className="glass p-6 rounded-2xl border border-white/5 hover:border-indigo-500/30 transition-all group flex flex-col">
            <div className="flex justify-between items-start mb-4">
              <div className={`px-3 py-1 rounded-full text-xs font-bold ${job.platform === 'LinkedIn' ? 'bg-blue-900/30 text-blue-400' : job.platform === 'Upwork' ? 'bg-emerald-900/30 text-emerald-400' : 'bg-purple-900/30 text-purple-400'}`}>
                {job.platform}
              </div>
              <div className="text-emerald-400 font-bold text-sm">{job.matchScore}% Match</div>
            </div>
            <h3 className="text-xl font-bold text-white mb-1 line-clamp-1" title={job.role}>{job.role}</h3>
            <div className="text-slate-400 text-sm mb-4">{job.company}</div>

            <p className="text-slate-500 text-sm mb-4 line-clamp-3 flex-1">{job.description}</p>

            <div className="space-y-4 mt-auto">
              <div className="flex flex-wrap gap-2">
                {job.requirements?.slice(0, 3).map((req, j) => (
                  <span key={j} className="text-xs bg-slate-800 text-slate-400 px-2 py-1 rounded">{req}</span>
                ))}
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-white/5">
                <span className="text-white font-bold">{job.salary}</span>
                <span className="text-xs text-slate-500">{job.postedTime}</span>
              </div>
              <a href={job.url} target="_blank" rel="noreferrer" className="block w-full text-center bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-lg text-sm font-bold transition-colors">
                Apply Now
              </a>
            </div>
          </div>
        ))}
        {jobMatches.length === 0 && !isMatching && (
          <div className="col-span-full py-20 text-center text-slate-500 border-2 border-dashed border-slate-800 rounded-3xl">
            <Briefcase size={48} className="mx-auto mb-4 opacity-50" />
            <p>No jobs found yet. Click "Find Matches" to start.</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderInterviewPrep = () => (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <SectionHeader title="Interview Coach" subtitle="Master your interview skills with AI-driven mock sessions." />

      <div className="flex justify-center gap-4 mb-8">
        <button
          onClick={() => setInterviewMode('STRUCTURED')}
          className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${interviewMode === 'STRUCTURED' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
        >
          <MessageSquare size={18} /> Structured Q&A
        </button>
        <button
          onClick={() => setInterviewMode('LIVE')}
          className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${interviewMode === 'LIVE' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
        >
          <Mic size={18} /> Live Voice Sim
        </button>
      </div>

      {interviewMode === 'LIVE' ? (
        <LiveInterview role={resume.personalInfo.role} />
      ) : (
        <div className="space-y-8">
          <div className="glass p-8 rounded-2xl border border-white/5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <InputGroup label="Target Role" value={interviewConfig.role} onChange={(v: string) => setInterviewConfig({ ...interviewConfig, role: v })} />
              <div>
                <label className="text-xs font-semibold text-indigo-300/80 uppercase tracking-wider pl-1 block mb-2">Question Type</label>
                <select
                  value={interviewConfig.type}
                  onChange={(e) => setInterviewConfig({ ...interviewConfig, type: e.target.value })}
                  className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-200 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                >
                  <option value="Mixed">Mixed (Behavioral & Technical)</option>
                  <option value="Behavioral">Behavioral Only</option>
                  <option value="Technical">Technical Only</option>
                </select>
              </div>
            </div>
            <button
              onClick={handleGenerateQuestions}
              disabled={isGeneratingQs || !interviewConfig.role}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isGeneratingQs ? <RefreshCw className="animate-spin" /> : <Sparkles />} Generate Questions
            </button>
          </div>

          <div className="space-y-6">
            {interviewQs.map((q, i) => (
              <div key={q.id} className="glass p-6 rounded-2xl border border-white/5">
                <h3 className="text-lg font-bold text-white mb-4 flex items-start gap-3">
                  <span className="bg-indigo-500/20 text-indigo-400 w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0">Q{i + 1}</span>
                  {q.question}
                </h3>

                {!q.feedback ? (
                  <div className="space-y-4">
                    {activeRecorderId === q.id ? (
                      <InterviewRecorder qId={q.id} onStop={(blob) => handleAnalyzeAnswer(q.id, q.question, "", blob)} />
                    ) : (
                      <TextAreaGroup
                        label="Your Answer"
                        placeholder="Type your answer here..."
                        value={q.userAnswer || ''}
                        onChange={(v: string) => setInterviewQs(prev => prev.map(item => item.id === q.id ? { ...item, userAnswer: v } : item))}
                      />
                    )}

                    <div className="flex justify-between items-center pt-2">
                      <button
                        onClick={() => setActiveRecorderId(activeRecorderId === q.id ? null : q.id)}
                        className={`flex items-center gap-2 text-sm font-bold ${activeRecorderId === q.id ? 'text-rose-400' : 'text-indigo-400 hover:text-indigo-300'}`}
                      >
                        {activeRecorderId === q.id ? <><XCircle size={16} /> Cancel Recording</> : <><Video size={16} /> Record Video Answer</>}
                      </button>

                      <button
                        onClick={() => handleAnalyzeAnswer(q.id, q.question, q.userAnswer || "")}
                        disabled={analyzingAnswerId === q.id || (!q.userAnswer && activeRecorderId !== q.id)}
                        className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50"
                      >
                        {analyzingAnswerId === q.id ? 'Analyzing...' : 'Submit Answer'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-800 animate-in fade-in">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2">
                        <Award className={q.feedback.score >= 70 ? "text-emerald-400" : "text-amber-400"} />
                        <span className={`text-xl font-bold ${q.feedback.score >= 70 ? "text-emerald-400" : "text-amber-400"}`}>Score: {q.feedback.score}/100</span>
                      </div>
                      <button onClick={() => setInterviewQs(prev => prev.map(item => item.id === q.id ? { ...item, feedback: undefined, userAnswer: '' } : item))} className="text-slate-500 hover:text-white text-xs underline">Retry</button>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-800/50 rounded-lg">
                          <span className="text-slate-500 font-bold uppercase text-xs block mb-1">Clarity</span>
                          <span className="text-slate-300">{q.feedback.clarity}</span>
                        </div>
                        <div className="p-3 bg-slate-800/50 rounded-lg">
                          <span className="text-slate-500 font-bold uppercase text-xs block mb-1">Confidence</span>
                          <span className="text-slate-300">{q.feedback.confidence}</span>
                        </div>
                      </div>
                      <div className="p-3 bg-indigo-900/20 rounded-lg border border-indigo-500/20">
                        <span className="text-indigo-400 font-bold uppercase text-xs block mb-1">Expert Tip</span>
                        <span className="text-indigo-200">{q.feedback.improvement}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {interviewQs.length === 0 && !isGeneratingQs && (
              <div className="text-center py-20 text-slate-500 border-2 border-dashed border-slate-800 rounded-3xl">
                <MessageSquare size={48} className="mx-auto mb-4 opacity-50" />
                <p>Configure your role above to generate questions.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const renderSkillsGap = () => (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <SectionHeader title="Skills Gap Analysis" subtitle="Identify and bridge the gaps in your skillset." />

      <div className="glass p-8 rounded-2xl border border-white/5 text-center">
        <h3 className="text-2xl font-bold text-white mb-2">Target Role: {resume.personalInfo.role}</h3>
        <p className="text-slate-400 mb-6 max-w-lg mx-auto">
          We'll analyze your current resume against industry standards for this role to find what you're missing.
        </p>
        <button
          onClick={handleAnalyzeSkills}
          disabled={isAnalyzingSkills}
          className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg transition-all disabled:opacity-50 flex items-center gap-2 mx-auto"
        >
          {isAnalyzingSkills ? <RefreshCw className="animate-spin" /> : <Scale />} Analyze Profile
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {skillGaps.map((gap, i) => (
          <div key={i} className="glass p-6 rounded-2xl border border-white/5 flex flex-col">
            <div className="flex justify-between items-start mb-4">
              <h4 className="text-xl font-bold text-white">{gap.skill}</h4>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${gap.importance === 'High' ? 'bg-rose-900/30 text-rose-400' : 'bg-amber-900/30 text-amber-400'}`}>
                {gap.importance} Priority
              </span>
            </div>
            <p className="text-slate-400 text-sm mb-4">{gap.reason}</p>
            <div className="mt-auto bg-slate-900/50 p-4 rounded-xl border border-slate-800">
              <div className="text-xs font-bold text-indigo-400 uppercase mb-2">Recommended Path</div>
              <p className="text-slate-300 text-sm mb-3">{gap.learningPath}</p>
              <button
                onClick={() => handleStartTutoring(gap.skill)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2"
              >
                <GradCap size={14} /> Start Learning
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAITutor = () => (
    <div className="h-[calc(100vh-8rem)] flex flex-col glass rounded-2xl border border-white/5 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
      <div className="p-4 border-b border-white/5 bg-slate-900/50 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg">
            <GradCap size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white">AI Tutor</h3>
            <p className="text-xs text-slate-400">{tutorContext ? `Learning: ${tutorContext}` : 'General Career Mentoring'}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {tutorMessages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'}`}>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</div>
            </div>
          </div>
        ))}
        {isTutorTyping && (
          <div className="flex justify-start">
            <div className="bg-slate-800 p-4 rounded-2xl rounded-tl-none border border-slate-700 flex gap-2">
              <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-100"></div>
              <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-200"></div>
            </div>
          </div>
        )}
        {tutorMessages.length === 0 && (
          <div className="text-center py-20 opacity-50">
            <GradCap size={64} className="mx-auto mb-4 text-slate-600" />
            <p className="text-slate-500">Select a topic from "Skills Gap" or ask a question below to start.</p>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-900/50 border-t border-white/5">
        <div className="flex gap-4">
          <input
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500/50 outline-none"
            placeholder="Ask anything..."
            value={tutorInput}
            onChange={(e) => setTutorInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleTutorSendMessage()}
          />
          <button
            onClick={handleTutorSendMessage}
            disabled={!tutorInput.trim() || isTutorTyping}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 rounded-xl font-bold transition-all disabled:opacity-50"
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  );

  const renderPricing = () => (
    <div className="max-w-5xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 py-8">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-bold text-white">Invest in your career</h2>
        <p className="text-xl text-slate-400">Unlock the full potential of AI to land your dream job.</p>

        <div className="inline-flex bg-slate-800 p-1 rounded-xl mt-6">
          <button onClick={() => setBillingCycle('MONTHLY')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'MONTHLY' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>Monthly</button>
          <button onClick={() => setBillingCycle('ANNUAL')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'ANNUAL' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>Annual (-20%)</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Free Tier */}
        <div className="glass p-8 rounded-3xl border border-white/5 flex flex-col">
          <div className="mb-4 text-slate-400 font-bold tracking-widest text-xs uppercase">Starter</div>
          <div className="text-4xl font-bold text-white mb-2">$0</div>
          <p className="text-slate-400 text-sm mb-8">Forever free for basic resume building.</p>
          <ul className="space-y-4 mb-8 flex-1">
            {['Basic Resume Template', 'Manual Editing', 'Export to PDF', 'Limited AI Suggestions'].map((feat, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-300 text-sm">
                <CheckCircle size={16} className="text-slate-500" /> {feat}
              </li>
            ))}
          </ul>
          <button className="w-full py-3 rounded-xl border border-slate-700 text-white font-bold hover:bg-slate-800 transition-colors">Current Plan</button>
        </div>

        {/* Pro Tier */}
        <div className="glass p-8 rounded-3xl border border-indigo-500/30 flex flex-col relative transform md:-translate-y-4 shadow-2xl shadow-indigo-500/10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">Most Popular</div>
          <div className="mb-4 text-indigo-400 font-bold tracking-widest text-xs uppercase">Pro</div>
          <div className="text-4xl font-bold text-white mb-2">${billingCycle === 'MONTHLY' ? '19' : '15'} <span className="text-lg text-slate-500 font-normal">/mo</span></div>
          <p className="text-slate-400 text-sm mb-8">Everything you need to get hired faster.</p>
          <ul className="space-y-4 mb-8 flex-1">
            {['Advanced AI Resume Optimization', 'Unlimited Cover Letters', 'Job Matcher', 'Interview Coach (Text & Audio)', 'Visual Resume Templates'].map((feat, i) => (
              <li key={i} className="flex items-center gap-3 text-white text-sm">
                <CheckCircle size={16} className="text-emerald-400" /> {feat}
              </li>
            ))}
          </ul>
          <button className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/25">Upgrade to Pro</button>
        </div>

        {/* Ultimate Tier */}
        <div className="glass p-8 rounded-3xl border border-white/5 flex flex-col">
          <div className="mb-4 text-purple-400 font-bold tracking-widest text-xs uppercase">Ultimate</div>
          <div className="text-4xl font-bold text-white mb-2">${billingCycle === 'MONTHLY' ? '39' : '29'} <span className="text-lg text-slate-500 font-normal">/mo</span></div>
          <p className="text-slate-400 text-sm mb-8">For dedicated career changers.</p>
          <ul className="space-y-4 mb-8 flex-1">
            {['All Pro Features', 'Live Video Mock Interviews', '1-on-1 Human Career Coaching', 'Priority Support', 'Skills Gap Analysis'].map((feat, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-300 text-sm"><CheckCircle size={16} className="text-purple-400" /> {feat}</li>
            ))}
          </ul>
          <button className="w-full py-3 rounded-xl bg-slate-800 text-white font-bold hover:bg-slate-700 transition-colors">Contact Sales</button>
        </div>
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <SectionHeader title="My Profile" subtitle="Manage your account settings and preferences." />

      <div className="glass p-8 rounded-3xl border border-white/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16"></div>

        <div className="flex flex-col items-center mb-8 relative z-10">
          <div className="relative group">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-indigo-500/30 shadow-2xl mb-4 bg-slate-800">
              {resume.personalInfo.profilePicture ? (
                <img src={resume.personalInfo.profilePicture} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-600">
                  <User size={48} />
                </div>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-4 right-0 p-2 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-500 transition-colors"
            >
              <Camera size={16} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleProfilePictureUpload}
            />
          </div>
          <h3 className="text-2xl font-bold text-white">{resume.personalInfo.fullName}</h3>
          <p className="text-slate-400">{resume.personalInfo.role}</p>
        </div>

        <div className="space-y-6 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputGroup label="Full Name" value={resume.personalInfo.fullName} onChange={(v: string) => updatePersonalInfo('fullName', v)} />
            <InputGroup label="Email" value={resume.personalInfo.email} onChange={(v: string) => updatePersonalInfo('email', v)} />
          </div>
          <InputGroup label="Phone" value={resume.personalInfo.phone} onChange={(v: string) => updatePersonalInfo('phone', v)} />
          <InputGroup label="Location" value={resume.personalInfo.location} onChange={(v: string) => updatePersonalInfo('location', v)} />

          <div className="pt-6 border-t border-white/5 flex gap-4">
            <button
              onClick={handleManualSave}
              disabled={isSaving}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2"
            >
              {isSaving ? <RefreshCw className="animate-spin" size={18} /> : <Save size={18} />} Save Changes
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-300 py-3 rounded-xl font-bold border border-slate-700 hover:border-rose-500/30 transition-all flex items-center justify-center gap-2"
            >
              <LogOut size={18} /> Log Out
            </button>
          </div>
        </div>
      </div>

      <div className="glass p-8 rounded-3xl border border-white/5">
        <h3 className="text-lg font-bold text-white mb-6">Account Stats</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
            <div className="text-2xl font-bold text-indigo-400">{progress.level}</div>
            <div className="text-xs text-slate-500 uppercase font-bold">Current Level</div>
          </div>
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
            <div className="text-2xl font-bold text-emerald-400">{progress.xp}</div>
            <div className="text-xs text-slate-500 uppercase font-bold">Total XP</div>
          </div>
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
            <div className="text-2xl font-bold text-amber-400">{progress.badges.length}</div>
            <div className="text-xs text-slate-500 uppercase font-bold">Badges Earned</div>
          </div>
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
            <div className="text-2xl font-bold text-purple-400">{progress.stats.resumesCreated}</div>
            <div className="text-xs text-slate-500 uppercase font-bold">Resumes Built</div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 bg-slate-900/90 backdrop-blur-xl w-72 border-r border-white/5 z-50 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center gap-3 mb-8 px-2">
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Zap className="text-white" size={18} />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Job AI</span>
          </div>

          <div className="space-y-2 flex-1 overflow-y-auto">
            <NavButton active={activeSection === AppSection.DASHBOARD} onClick={() => { setActiveSection(AppSection.DASHBOARD); setSidebarOpen(false); }} icon={LayoutDashboard} label="Dashboard" />
            <NavButton active={activeSection === AppSection.RESUME_BUILDER} onClick={() => { setActiveSection(AppSection.RESUME_BUILDER); setSidebarOpen(false); }} icon={FileUser} label="Resume Builder" />
            <NavButton active={activeSection === AppSection.COVER_LETTER} onClick={() => { setActiveSection(AppSection.COVER_LETTER); setSidebarOpen(false); }} icon={FileSignature} label="Cover Letter" badge="AI" />

            <div className="pt-4 pb-2 px-4 text-xs font-bold text-slate-600 uppercase tracking-widest">Career Tools</div>
            <NavButton active={activeSection === AppSection.JOB_MATCH} onClick={() => { setActiveSection(AppSection.JOB_MATCH); setSidebarOpen(false); }} icon={Briefcase} label="Job Match" badge="Beta" />
            <NavButton active={activeSection === AppSection.INTERVIEW_PREP} onClick={() => { setActiveSection(AppSection.INTERVIEW_PREP); setSidebarOpen(false); }} icon={Headset} label="Interview Coach" />
            <NavButton active={activeSection === AppSection.SKILLS_GAP} onClick={() => { setActiveSection(AppSection.SKILLS_GAP); setSidebarOpen(false); }} icon={BookOpenCheck} label="Skills Gap" />
            <NavButton active={activeSection === AppSection.AI_TUTOR} onClick={() => { setActiveSection(AppSection.AI_TUTOR); setSidebarOpen(false); }} icon={GradCap} label="AI Tutor" badge="New" />

            <div className="pt-4 pb-2 px-4 text-xs font-bold text-slate-600 uppercase tracking-widest">Account</div>
            <NavButton active={activeSection === AppSection.PROFILE} onClick={() => { setActiveSection(AppSection.PROFILE); setSidebarOpen(false); }} icon={User} label="My Profile" />
            <NavButton active={activeSection === AppSection.PRICING} onClick={() => { setActiveSection(AppSection.PRICING); setSidebarOpen(false); }} icon={CreditCard} label="Plans & Pricing" />
          </div>

          <div className="mt-auto pt-6 border-t border-white/5">
            {session && (
              <button
                onClick={handleLogout}
                className="w-full mb-4 flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors group"
              >
                <LogOut size={20} />
                <span className="font-bold">Log Out</span>
              </button>
            )}
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-4 border border-white/5">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold border border-indigo-500/30">
                  {progress.level}
                </div>
                <div>
                  <div className="text-xs text-slate-400 font-medium">Current Level</div>
                  <div className="text-sm font-bold text-white">Career Pilot</div>
                </div>
              </div>
              <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 w-3/4" style={{ width: `${(progress.xp % 100)}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-0 md:ml-72' : 'ml-0 md:ml-72'}`}>
        {/* Mobile Header */}
        <div className="md:hidden sticky top-0 bg-slate-950/80 backdrop-blur-md p-4 border-b border-white/5 z-40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
              <Zap className="text-white" size={16} />
            </div>
            <span className="font-bold text-white">Job AI</span>
          </div>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-slate-400">
            {sidebarOpen ? <X /> : <Menu />}
          </button>
        </div>

        <div className="p-4 md:p-8 max-w-7xl mx-auto min-h-screen">
          {loading ? (
            <div className="flex items-center justify-center h-[80vh]">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-slate-500 animate-pulse">Loading your career profile...</p>
              </div>
            </div>
          ) : !progress.onboardingComplete ? (
            <OnboardingWizard onComplete={handleOnboardingComplete} />
          ) : (
            <>
              {activeSection === AppSection.DASHBOARD && renderDashboard()}
              {activeSection === AppSection.RESUME_BUILDER && renderResumeBuilder()}
              {activeSection === AppSection.COVER_LETTER && renderCoverLetter()}
              {activeSection === AppSection.JOB_MATCH && renderJobMatch()}
              {activeSection === AppSection.INTERVIEW_PREP && renderInterviewPrep()}
              {activeSection === AppSection.SKILLS_GAP && renderSkillsGap()}
              {activeSection === AppSection.AI_TUTOR && renderAITutor()}
              {activeSection === AppSection.PRICING && renderPricing()}
              {activeSection === AppSection.PROFILE && renderProfile()}
            </>
          )}
        </div>
      </main>
    </div>
  );
}