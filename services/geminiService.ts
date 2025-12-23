import { GoogleGenAI, Type } from "@google/genai";
import { ResumeData, JobMatchResult, InterviewQnA, CareerPath, SkillGap, ChatMessage } from "../types";

const getAI = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    console.error("Gemini API Key is missing! Please set VITE_GEMINI_API_KEY in .env.local");
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI(apiKey);
};

// --- Helpers ---

export async function optimizeResumeSummary(currentSummary: string, role: string): Promise<string> {
  const ai = getAI();
  const prompt = `Rewrite and optimize the following professional summary for a ${role} position. Make it concise, impactful, and professional. 
  Original: "${currentSummary}"`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
  });

  return response.text?.trim() || currentSummary;
}

export async function analyzeResumeForATS(resume: ResumeData): Promise<{ score: number; suggestions: string[] }> {
  const ai = getAI();
  const prompt = `Analyze this resume data for ATS readability and content quality. Return a JSON object with a score (0-100) and a list of specific improvement suggestions.
  Resume Data: ${JSON.stringify(resume)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          suggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      }
    }
  });

  const text = response.text;
  if (!text) return { score: 0, suggestions: [] };
  return JSON.parse(text);
}

export async function generateCoverLetter(resume: ResumeData, jobDesc: string, tone: 'Formal' | 'Friendly' | 'Confident'): Promise<string> {
  const ai = getAI();
  const prompt = `Write a ${tone} cover letter based on this resume and job description.
  
  Resume:
  ${JSON.stringify(resume.personalInfo)}
  ${JSON.stringify(resume.experience)}
  
  Job Description:
  ${jobDesc}
  
  Keep it professional, engaging, and under 300 words.`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
  });

  return response.text || "Could not generate cover letter.";
}

export async function matchJobs(resume: ResumeData): Promise<JobMatchResult[]> {
  const ai = getAI();
  const prompt = `Based on the following resume, simulate 6 realistic active job listings that would be found on platforms like LinkedIn, Upwork, and Fiverr.
  
  Resume: ${JSON.stringify(resume)}
  
  For each job, provide:
  - Role Title
  - Company Name (or Client Description for Upwork/Fiverr)
  - Platform (LinkedIn, Upwork, Fiverr, Indeed)
  - Realistic Salary/Rate (e.g. "$120k/yr", "$50/hr", "$500 fixed")
  - Match Score (0-100)
  - Reasoning
  - Posted Time (e.g. "2 hours ago")
  - url (A realistic looking full URL to the job post, e.g. https://www.linkedin.com/jobs/view/...)
  - description (A realistic 3-sentence summary of the job)
  - requirements (An array of 3-4 key skills required)
  
  Ensure a mix of full-time and freelance opportunities if applicable.`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            role: { type: Type.STRING },
            company: { type: Type.STRING },
            platform: { type: Type.STRING, enum: ['LinkedIn', 'Upwork', 'Fiverr', 'Indeed'] },
            salary: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            reasoning: { type: Type.STRING },
            postedTime: { type: Type.STRING },
            url: { type: Type.STRING },
            description: { type: Type.STRING },
            requirements: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    }
  });

  const text = response.text;
  return text ? JSON.parse(text) : [];
}

export async function generateInterviewQuestions(role: string, type: string = 'Mixed'): Promise<InterviewQnA[]> {
  const ai = getAI();
  const prompt = `Generate 10 specific and challenging ${type === 'Mixed' ? 'technical and behavioral' : type.toLowerCase()} interview questions for a ${role} position.
  
  If the role is technical, include coding or system design concepts.
  If the role is creative, include portfolio or process questions.
  Return a JSON array.`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            question: { type: Type.STRING }
          }
        }
      }
    }
  });

  const text = response.text;
  return text ? JSON.parse(text) : [];
}

export async function evaluateInterviewAnswer(question: string, answer: string, audioBase64?: string): Promise<InterviewQnA['feedback']> {
  const ai = getAI();

  let parts: any[] = [];

  if (audioBase64) {
    parts.push({
      inlineData: {
        mimeType: "audio/webm;codecs=opus",
        data: audioBase64
      }
    });
    parts.push({
      text: `Listen to the user's answer to the interview question: "${question}". 
      Evaluate the content, but also the delivery (tone, confidence, pace).
      Provide a score (0-100), feedback on clarity/delivery, confidence level, and specific improvement tips.`
    });
  } else {
    parts.push({
      text: `Evaluate this text-based interview answer.
        Question: ${question}
        Answer: ${answer}
        Provide a score (0-100), clarity feedback, confidence assessment, and specific improvement tips.`
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          clarity: { type: Type.STRING, description: "Feedback on clarity and delivery" },
          confidence: { type: Type.STRING },
          improvement: { type: Type.STRING }
        }
      }
    }
  });

  const text = response.text;
  return text ? JSON.parse(text) : undefined;
}

export async function getCareerGuidance(resume: ResumeData): Promise<CareerPath> {
  const ai = getAI();
  const prompt = `Analyze this resume and suggest a career growth path.
  Resume: ${JSON.stringify(resume)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          currentLevel: { type: Type.STRING },
          nextLevel: { type: Type.STRING },
          salaryRange: { type: Type.STRING },
          requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          timeline: { type: Type.STRING },
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Failed to generate career guidance");
  return JSON.parse(text);
}

export async function analyzeSkillGaps(resume: ResumeData): Promise<SkillGap[]> {
  const ai = getAI();
  const prompt = `Analyze this resume against the standard requirements for a senior level role in the user's field (${resume.personalInfo.role}).
  Identify top 4 critical skills the user is missing or needs to improve to become a top professional in this job.
  
  Resume: ${JSON.stringify(resume)}
  
  Return a JSON array.`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            importance: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
            reason: { type: Type.STRING },
            learningPath: { type: Type.STRING, description: "Short description of what to learn" }
          }
        }
      }
    }
  });

  const text = response.text;
  return text ? JSON.parse(text) : [];
}

export async function chatWithTutor(history: ChatMessage[], skillContext: string): Promise<string> {
  const ai = getAI();
  const systemInstruction = `You are an expert AI Tutor specializing in ${skillContext}. 
  Your goal is to teach the user this skill to help them advance their career.
  
  IMPORTANT: If this is the start of the conversation, immediately provide a concise, structured 3-step learning plan for ${skillContext} tailored to a professional.
  Then ask them which part of the plan they would like to start with.
  
  Keep responses encouraging, educational, and use Markdown for code or lists.`;

  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: { systemInstruction }
  });

  // Construct history for context
  const historyContent = history.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.text }]
  }));

  // If history is just the initial user prompt (e.g. "I want to learn React"), send it.
  // Otherwise, replay history logic if the SDK supports it, or simpler: just send the last message with the system instruction context.
  // The Gemini SDK `chats.create` with `history` param is ideal, but here we will just send the last message for simplicity 
  // as the context is heavy in systemInstruction.

  const lastUserMsg = history[history.length - 1].text;

  const response = await chat.sendMessage({
    message: lastUserMsg
  });

  return response.text;
}