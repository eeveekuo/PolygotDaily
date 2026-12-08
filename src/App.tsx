/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Header } from './components/Header';
import { LanguageSettingsModal } from './components/LanguageSettingsModal';
import { PromptManager } from './components/PromptManager';
import { ChallengeWorkspace } from './components/ChallengeWorkspace';
import { ReviewDashboard } from './components/ReviewDashboard';
import { HistoryDrawer } from './components/HistoryDrawer';
import { DEFAULT_LANGUAGES } from './data/languages';
import { PRESET_PROMPTS } from './data/presets';
import { LanguageConfig, PromptItem, ReviewResult, PracticeSession } from './types';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { generateClientReview } from './utils/clientLinguisticEngine';

const STORAGE_KEYS = {
  LANGUAGES: 'polyglot_languages_v2',
  DAY_NUMBER: 'polyglot_day_number',
  STREAK: 'polyglot_streak',
  HISTORY: 'polyglot_sessions_history',
};

export default function App() {
  // Configured target languages in user order
  const [languages, setLanguages] = useState<LanguageConfig[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LANGUAGES);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_LANGUAGES;
  });

  // Day number and streak
  const [dayNumber, setDayNumber] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DAY_NUMBER);
    return saved ? parseInt(saved, 10) : 2; // Defaulting to Day 2 practice
  });

  const [streak, setStreak] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STREAK);
    return saved ? parseInt(saved, 10) : 1;
  });

  // Current active prompt
  const [currentPrompt, setCurrentPrompt] = useState<PromptItem>(() => {
    return PRESET_PROMPTS[0]; // Day 2 prompt
  });

  // User input translations
  const [submissions, setSubmissions] = useState<Record<string, string>>({});

  // Review & Evaluation state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals & Drawers
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Past practice sessions
  const [sessions, setSessions] = useState<PracticeSession[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Save languages to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LANGUAGES, JSON.stringify(languages));
    } catch (e) {
      console.error(e);
    }
  }, [languages]);

  // Save sessions to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(sessions));
    } catch (e) {
      console.error(e);
    }
  }, [sessions]);

  // Handle language updates
  const handleUpdateLanguages = (newLanguages: LanguageConfig[]) => {
    setLanguages(newLanguages);
  };

  // Reset to default order: Chinese, Spanish, Korean, Japanese, Taiwanese Hokkien
  const handleResetLanguages = () => {
    setLanguages(DEFAULT_LANGUAGES);
  };

  // Select a new prompt
  const handleSelectPrompt = (prompt: PromptItem) => {
    setCurrentPrompt(prompt);
    setSubmissions({});
    setReviewResult(null);
    setErrorMessage(null);
  };

  // Update input for a specific language
  const handleChangeSubmission = (languageId: string, value: string) => {
    setSubmissions((prev) => ({
      ...prev,
      [languageId]: value,
    }));
  };

  // Fill sample inputs from Day 2 in the shared conversation
  const handleFillSampleDay2 = () => {
    setCurrentPrompt(PRESET_PROMPTS[0]); // Day 2 preset
    setSubmissions({
      'zh-tw': '謝謝邀請我!我很想去但我目前不知道我什麼時候下班。我待會再跟你聯絡!',
      'es': 'estoy agradecia que invitarme. quiero ir, pero ahora no soy segura cuándo puede dejar de trabajo. contactaré tú después.',
      'ko': '초대 대해 고마워! 가고 싶은데 근데 언제 틔근하는지 모르겠어. 다음 시간이 연락 할 거야.',
      'ja': '招待くれてありがとう！いきたいけれどいつか仕事が終わって知らない。まったコンタクトする。',
      'nan-tw': 'to sia tshing gua khi. gua beh-khi khi, tan-si gua m tsai gua kui tsap 下班. gua au pai kah li kong.',
    });
    setReviewResult(null);
    setErrorMessage(null);
  };

  // Clear inputs
  const handleClearAll = () => {
    setSubmissions({});
    setReviewResult(null);
    setErrorMessage(null);
  };

  // Submit translations for evaluation
  const handleSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const activeLangs = languages.filter((l) => l.enabled);

    try {
      let result: ReviewResult | null = null;

      try {
        const response = await fetch('/api/gemini/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            englishPrompt: currentPrompt.english,
            context: currentPrompt.context,
            userSubmissions: submissions,
            languages: activeLangs,
          }),
        });

        // Safely extract text first to avoid "Unexpected token '<', <DOCTYPE... is not valid JSON"
        const rawText = await response.text();
        let json: any = null;

        if (rawText && !rawText.trim().startsWith('<')) {
          try {
            json = JSON.parse(rawText);
          } catch (parseErr) {
            console.warn('API response was not valid JSON, using built-in linguistic engine');
          }
        }

        if (response.ok && json && json.success && json.data) {
          result = json.data;
        } else {
          console.warn('Backend review unavailable or returned non-JSON, falling back to built-in linguistic evaluator');
        }
      } catch (fetchErr) {
        console.warn('Network or server error contacting review endpoint, falling back to local evaluator:', fetchErr);
      }

      // If backend failed, was offline, or returned HTML (server reload/SPA fallback),
      // evaluate immediately using our client-side linguistic engine so the user is NEVER blocked!
      if (!result) {
        result = generateClientReview(
          currentPrompt.english,
          currentPrompt.context,
          submissions,
          activeLangs
        );
      }

      setReviewResult(result);

      // Save to practice session history
      const newSession: PracticeSession = {
        id: `sess-${Date.now()}`,
        dayNumber,
        date: new Date().toISOString(),
        prompt: currentPrompt,
        userSubmissions: { ...submissions },
        review: result,
      };

      setSessions((prev) => [newSession, ...prev]);

      // Fire celebratory confetti!
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#f59e0b', '#ea580c', '#e11d48', '#8b5cf6', '#10b981'],
        });
      } catch (e) {
        // Ignore if confetti fails
      }
    } catch (err: any) {
      console.error(err);
      // Even in the worst unhandled case, produce a review
      const fallback = generateClientReview(
        currentPrompt.english,
        currentPrompt.context,
        submissions,
        activeLangs
      );
      setReviewResult(fallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Advance to next day practice
  const handleNextDay = () => {
    const nextDay = dayNumber + 1;
    const nextStreak = streak + 1;
    setDayNumber(nextDay);
    setStreak(nextStreak);
    localStorage.setItem(STORAGE_KEYS.DAY_NUMBER, nextDay.toString());
    localStorage.setItem(STORAGE_KEYS.STREAK, nextStreak.toString());

    // Switch to next preset if available, or generate a fresh one
    const nextPreset = PRESET_PROMPTS.find((p) => p.dayNumber === nextDay);
    if (nextPreset) {
      setCurrentPrompt(nextPreset);
    } else {
      // Pick another preset or reset
      setCurrentPrompt({
        id: `day-${nextDay}`,
        dayNumber: nextDay,
        category: 'Next Daily Challenge',
        context: 'Daily conversational practice',
        tone: 'Casual',
        english: "Are you free this weekend? Let's go try that new restaurant everyone's talking about!",
      });
    }

    setSubmissions({});
    setReviewResult(null);
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Inspect past session from history
  const handleSelectSession = (session: PracticeSession) => {
    setCurrentPrompt(session.prompt);
    setSubmissions(session.userSubmissions);
    setReviewResult(session.review);
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearHistory = () => {
    if (window.confirm('Clear all past practice history?')) {
      setSessions([]);
      localStorage.removeItem(STORAGE_KEYS.HISTORY);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100/70 text-stone-900 font-sans flex flex-col">
      {/* Top Navigation */}
      <Header
        dayNumber={dayNumber}
        streak={streak}
        activeLanguageCount={languages.filter((l) => l.enabled).length}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Error notification banner */}
        {errorMessage && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl flex items-start gap-3 text-xs sm:text-sm animate-in fade-in">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="font-semibold block mb-0.5">Evaluation Notice</strong>
              <p>{errorMessage}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
              >
                Retry
              </button>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-500 hover:text-rose-700 text-xs font-bold px-2 py-1"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Prompt Configurator (AI Generate / Custom / Presets) */}
        {!reviewResult && (
          <PromptManager
            currentPrompt={currentPrompt}
            dayNumber={dayNumber}
            languages={languages}
            onSelectPrompt={handleSelectPrompt}
            isLoading={isSubmitting}
          />
        )}

        {/* Challenge Workspace (Active recall translation input) */}
        {!reviewResult ? (
          <ChallengeWorkspace
            prompt={currentPrompt}
            languages={languages}
            submissions={submissions}
            onChangeSubmission={handleChangeSubmission}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            onFillSampleDay2={handleFillSampleDay2}
            onClearAll={handleClearAll}
          />
        ) : (
          /* Review & Native Speaker Evaluation Dashboard */
          <ReviewDashboard
            review={reviewResult}
            prompt={currentPrompt}
            languages={languages}
            onNextDay={handleNextDay}
            onRetry={() => setReviewResult(null)}
          />
        )}
      </main>

      {/* Language Settings Modal */}
      <LanguageSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        languages={languages}
        onUpdateLanguages={handleUpdateLanguages}
        onResetToDefault={handleResetLanguages}
      />

      {/* History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        sessions={sessions}
        onSelectSession={handleSelectSession}
        onClearHistory={handleClearHistory}
      />

      {/* Footer */}
      <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500 bg-white/50">
        <p>
          Polyglot Daily · Target order: 🇹🇼 Taiwan Mandarin → 🇪🇸 Spanish → 🇰🇷 Korean → 🇯🇵 Japanese → 🇹🇼 Taiwanese Hokkien
        </p>
      </footer>
    </div>
  );
}
