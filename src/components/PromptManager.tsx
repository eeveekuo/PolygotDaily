import React, { useState } from 'react';
import { Sparkles, Edit3, RefreshCw, Wand2, ArrowRight } from 'lucide-react';
import { PromptItem, LanguageConfig } from '../types';
import { getRandomCuratedPrompt } from '../utils/clientLinguisticEngine';

interface PromptManagerProps {
  currentPrompt: PromptItem;
  dayNumber: number;
  languages: LanguageConfig[];
  onSelectPrompt: (prompt: PromptItem) => void;
  isLoading: boolean;
}

const CATEGORIES = [
  'Any / Random',
  'Friend Chat & Catching Up',
  'Invitations & Hanging Out',
  'Work, Deadlines & Off-work Schedule',
  'Running Late & Traffic',
  'Dining Out, Boba & Food',
  'Weekend & Travel Plans',
  'Apologies & Polite Excuses',
  'Health & Checking In',
];

const DIFFICULTIES = ['Beginner', 'Intermediate (Conversational)', 'Advanced (Idiomatic)'];

export const PromptManager: React.FC<PromptManagerProps> = ({
  currentPrompt,
  dayNumber,
  languages,
  onSelectPrompt,
  isLoading,
}) => {
  const [activeTab, setActiveTab] = useState<'generate' | 'custom'>('generate');
  const [selectedCategory, setSelectedCategory] = useState('Any / Random');
  const [selectedDifficulty, setSelectedDifficulty] = useState('Intermediate (Conversational)');
  const [customEnglish, setCustomEnglish] = useState('');
  const [customContext, setCustomContext] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Generate prompt via server-side Gemini API or instant fallback
  const handleGenerate = async () => {
    setIsGenerating(true);
    setGenError(null);
    try {
      let promptData: any = null;
      const activeLangs = languages.filter((l) => l.enabled);

      try {
        const res = await fetch('/api/gemini/generate-prompt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: selectedCategory,
            difficulty: selectedDifficulty,
            languages: activeLangs,
          }),
        });

        const rawText = await res.text();
        let json: any = null;

        if (rawText && !rawText.trim().startsWith('<')) {
          try {
            json = JSON.parse(rawText);
          } catch (e) {
            console.warn('Generate-prompt returned invalid JSON, using curated backup');
          }
        }

        if (res.ok && json && json.success && json.data) {
          promptData = json.data;
        }
      } catch (networkErr) {
        console.warn('Network issue generating prompt, falling back to curated library:', networkErr);
      }

      if (!promptData) {
        promptData = getRandomCuratedPrompt();
      }

      const generated: PromptItem = {
        id: `gen-${Date.now()}`,
        dayNumber,
        english: promptData.english,
        context: promptData.context,
        tone: promptData.tone,
        category: promptData.category || selectedCategory,
        hiddenHints: promptData.hiddenHints,
      };

      onSelectPrompt(generated);
    } catch (err: any) {
      console.error(err);
      const fallback = getRandomCuratedPrompt();
      onSelectPrompt({
        id: `gen-${Date.now()}`,
        dayNumber,
        ...fallback,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Submit custom user prompt
  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEnglish.trim()) return;

    const customItem: PromptItem = {
      id: `custom-${Date.now()}`,
      dayNumber,
      english: customEnglish.trim(),
      context: customContext.trim() || 'User-provided English prompt for daily practice',
      tone: 'Conversational',
      category: 'Custom Practice',
    };

    onSelectPrompt(customItem);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
      {/* Mode switcher tabs (Generate Prompt vs Provide Own) */}
      <div className="flex border-b border-stone-200 bg-stone-50/70 p-1.5 gap-1.5">
        <button
          onClick={() => setActiveTab('generate')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'generate'
              ? 'bg-white text-stone-900 shadow-xs border border-stone-200/70'
              : 'text-stone-500 hover:text-stone-800 hover:bg-stone-100/60'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>Generate Daily Prompt</span>
        </button>

        <button
          onClick={() => setActiveTab('custom')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'custom'
              ? 'bg-white text-stone-900 shadow-xs border border-stone-200/70'
              : 'text-stone-500 hover:text-stone-800 hover:bg-stone-100/60'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5 text-blue-600" />
          <span>Provide My Own in English</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="p-4 sm:p-5">
        {activeTab === 'generate' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1.5">
                  Conversation Theme / Scenario
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full text-xs font-medium bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1.5">
                  Complexity Level
                </label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="w-full text-xs font-medium bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-stone-500 hidden sm:inline">
                Generates a realistic 1-3 sentence message to test natural conversational chunks.
              </span>
              <button
                onClick={handleGenerate}
                disabled={isGenerating || isLoading}
                className="w-full sm:w-auto px-5 py-2.5 bg-linear-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating prompt with AI...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Generate New Daily Prompt</span>
                  </>
                )}
              </button>
            </div>

            {genError && (
              <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                {genError}
              </p>
            )}
          </div>
        )}

        {activeTab === 'custom' && (
          <form onSubmit={handleApplyCustom} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Your English Message to Translate
              </label>
              <textarea
                rows={2}
                value={customEnglish}
                onChange={(e) => setCustomEnglish(e.target.value)}
                placeholder="e.g. Thanks for inviting me! I'd really love to go, but I don't know what time I'll finish work yet. I'll contact you later."
                className="w-full text-xs text-stone-900 bg-stone-50/60 border border-stone-200 rounded-xl p-3 focus:outline-hidden focus:ring-2 focus:ring-blue-500 resize-none font-sans"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={customContext}
                onChange={(e) => setCustomContext(e.target.value)}
                placeholder="Optional context note (e.g. Texting coworker / friend)"
                className="sm:col-span-2 text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={!customEnglish.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Set as Practice Prompt</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
