export interface LanguageConfig {
  id: string;
  name: string;
  nativeName: string;
  flag: string;
  code: string; // ISO / speech synthesis code e.g. zh-TW, es-ES, ko-KR, ja-JP
  enabled: boolean;
  notes?: string;
  specialSupport?: 'hokkien' | 'mandarin-tw' | 'standard';
}

export interface PromptItem {
  id: string;
  dayNumber?: number;
  english: string;
  context?: string;
  tone?: string;
  category?: string;
  hiddenHints?: Record<string, string>; // Language-specific focus hints, hidden during challenge
}

export interface LanguageCorrection {
  languageId: string;
  languageName: string;
  flag: string;
  score: number; // 1-10
  ratingLabel: string; // "Very good", "Developing", "Needs revision", "Excellent"
  ratingColor: 'success' | 'warning' | 'danger' | 'info';
  userSubmission: string;
  naturalVersion: string;
  englishMeaning?: string;
  whatToFix: string[];
  learningPoint: string;
  // Specific to Taiwanese Hokkien / multi-script
  hanji?: string;
  tailo?: string;
  sentenceBreakdown?: Array<{
    partNumber: number;
    english: string;
    hanji: string;
    tailo: string;
    notes?: string;
  }>;
  pronunciationNotes?: string[];
}

export interface ConversationalChunk {
  meaning: string;
  translations: Record<string, string>; // languageId -> phrase
}

export interface ReviewResult {
  overallAssessment: string;
  averageScore: number;
  keyVocabularyAndPhrases?: string[]; // Essential vocabulary & idiomatic phrases to remember
  mistakesToWatchOutFor?: string[]; // Pitfalls, grammar traps, or false friends to avoid
  strongestAreas?: string[]; // Backward compat
  weakestAreas?: string[]; // Backward compat
  corrections: LanguageCorrection[];
  conversationalChunks: ConversationalChunk[];
  nextDayRecommendation?: string;
  createdAt: string;
}

export interface PracticeSession {
  id: string;
  dayNumber: number;
  date: string;
  prompt: PromptItem;
  userSubmissions: Record<string, string>;
  review: ReviewResult;
}
