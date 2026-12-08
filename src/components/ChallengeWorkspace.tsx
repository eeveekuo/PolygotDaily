import React, { useState } from 'react';
import { 
  Copy, 
  Check, 
  Send, 
  Eye, 
  EyeOff, 
  Sparkles, 
  HelpCircle, 
  RotateCcw,
  Volume2,
  FileCheck2,
  Keyboard
} from 'lucide-react';
import { PromptItem, LanguageConfig } from '../types';

interface ChallengeWorkspaceProps {
  prompt: PromptItem;
  languages: LanguageConfig[];
  submissions: Record<string, string>;
  onChangeSubmission: (languageId: string, value: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  onFillSampleDay2: () => void;
  onClearAll: () => void;
}

// Accent characters helper bar
const ACCENTS: Record<string, string[]> = {
  'es': ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
  'nan-tw': ['á', 'à', 'â', 'ā', 'a̍', 'é', 'è', 'ê', 'ē', 'e̍', 'í', 'ì', 'î', 'ī', 'i̍', 'ó', 'ò', 'ô', 'ō', 'o̍', 'o͘', 'ú', 'ù', 'û', 'ū', 'u̍', 'ⁿ'],
  'fr': ['é', 'è', 'ê', 'ë', 'à', 'â', 'î', 'ï', 'ô', 'ù', 'û', 'ç', 'œ'],
  'de': ['ä', 'ö', 'ü', 'ß'],
  'pt': ['ã', 'õ', 'á', 'é', 'í', 'ó', 'ú', 'à', 'ç'],
};

export const ChallengeWorkspace: React.FC<ChallengeWorkspaceProps> = ({
  prompt,
  languages,
  submissions,
  onChangeSubmission,
  onSubmit,
  isSubmitting,
  onFillSampleDay2,
  onClearAll,
}) => {
  const [copiedEnglish, setCopiedEnglish] = useState(false);
  const [showHints, setShowHints] = useState(false);

  // Active languages in configured order
  const activeLanguages = languages.filter((l) => l.enabled);

  const copyEnglishPrompt = () => {
    navigator.clipboard.writeText(prompt.english);
    setCopiedEnglish(true);
    setTimeout(() => setCopiedEnglish(false), 2000);
  };

  const insertAccent = (languageId: string, char: string) => {
    const current = submissions[languageId] || '';
    onChangeSubmission(languageId, current + char);
  };

  const hasAnyInput = Object.values(submissions).some((v) => v && v.trim().length > 0);

  return (
    <div className="space-y-6">
      {/* English Prompt Banner Card */}
      <div className="bg-stone-900 text-stone-100 rounded-3xl p-6 sm:p-7 shadow-lg relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-stone-800 text-amber-400 border border-stone-700/70">
              {prompt.category || 'Daily Challenge'}
            </span>
            {prompt.tone && (
              <span className="text-xs text-stone-400 font-medium">
                Tone: {prompt.tone}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHints(!showHints)}
              className="text-xs text-stone-300 hover:text-white flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 transition-colors"
              title="Focus tips are hidden by default to keep the challenge fair"
            >
              {showHints ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showHints ? 'Hide Hints' : 'Focus Hints (Hidden)'}</span>
            </button>

            <button
              onClick={copyEnglishPrompt}
              className="text-xs text-stone-300 hover:text-white flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 transition-colors"
              title="Copy English sentence"
            >
              {copiedEnglish ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedEnglish ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* English Message Text */}
        <blockquote className="text-xl sm:text-2xl font-serif font-medium leading-relaxed text-white tracking-wide my-2">
          "{prompt.english}"
        </blockquote>

        {prompt.context && (
          <p className="text-xs text-stone-400 mt-3 pt-3 border-t border-stone-800">
            <strong className="text-stone-300">Context:</strong> {prompt.context}
          </p>
        )}

        {/* Revealed Hints (if user intentionally toggles them) */}
        {showHints && prompt.hiddenHints && (
          <div className="mt-4 p-3.5 bg-stone-800/90 rounded-xl border border-stone-700 text-xs text-stone-300 space-y-1.5 animate-in fade-in">
            <span className="font-bold text-amber-300 block mb-1">
              Key Focus Highlights for Today:
            </span>
            {Object.entries(prompt.hiddenHints).map(([langId, hint]) => {
              const lang = languages.find((l) => l.id === langId);
              return (
                <div key={langId} className="flex items-start gap-2">
                  <span className="font-semibold text-stone-200 shrink-0">
                    {lang ? `${lang.flag} ${lang.name}` : langId}:
                  </span>
                  <span>{hint}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Helper Bar: Sample Filler & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">
            Your Translations ({activeLanguages.length} configured in order)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onFillSampleDay2}
            className="text-xs text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-200/80 px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors"
            title="Load sample inputs from Day 2 of the shared conversation to test the evaluator"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-amber-600" />
            <span>Load Day 2 Sample Inputs</span>
          </button>

          {hasAnyInput && (
            <button
              onClick={onClearAll}
              className="text-xs text-stone-500 hover:text-rose-600 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear fields</span>
            </button>
          )}
        </div>
      </div>

      {/* Language Input Cards in Order */}
      <div className="space-y-4">
        {activeLanguages.map((lang, index) => {
          const value = submissions[lang.id] || '';
          const accents = ACCENTS[lang.id] || [];

          return (
            <div
              key={lang.id}
              className="bg-white rounded-2xl border border-stone-200/90 shadow-xs hover:border-stone-300 transition-all overflow-hidden"
            >
              {/* Card Header */}
              <div className="px-5 py-3 border-b border-stone-100 bg-stone-50/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-stone-200/80 text-[11px] font-bold text-stone-600 flex items-center justify-center font-mono">
                    {index + 1}
                  </span>
                  <span className="text-xl" role="img" aria-label={lang.name}>
                    {lang.flag}
                  </span>
                  <div>
                    <span className="text-sm font-bold text-stone-900 mr-2">
                      {lang.name}
                    </span>
                    <span className="text-xs text-stone-500 font-medium">
                      {lang.nativeName}
                    </span>
                  </div>
                </div>

                {/* Badges and tags */}
                <div className="flex items-center gap-2">
                  {lang.specialSupport === 'hokkien' && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-medium border border-purple-200/70 flex items-center gap-1">
                      <Keyboard className="w-3 h-3" />
                      <span>Plain keyboard Tâi-lô or Hanji accepted</span>
                    </span>
                  )}
                  {lang.specialSupport === 'mandarin-tw' && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-medium border border-sky-200/70">
                      Traditional 繁體
                    </span>
                  )}
                </div>
              </div>

              {/* Textarea Workspace */}
              <div className="p-4 sm:p-5">
                <textarea
                  rows={2}
                  value={value}
                  onChange={(e) => onChangeSubmission(lang.id, e.target.value)}
                  placeholder={
                    lang.specialSupport === 'hokkien'
                      ? 'Type your translation here (e.g., to sia lí..., gua m tsai..., or 漢字). Tone marks are optional!'
                      : `Type your translation in ${lang.name}...`
                  }
                  className="w-full text-sm sm:text-base text-stone-900 bg-stone-50/40 border border-stone-200 rounded-xl p-3.5 focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all font-sans resize-y min-h-[72px]"
                />

                {/* Accents / Special characters helper bar */}
                {accents.length > 0 && (
                  <div className="mt-2.5 flex items-center flex-wrap gap-1">
                    <span className="text-[11px] font-medium text-stone-400 mr-1">
                      Quick Accents:
                    </span>
                    {accents.map((char) => (
                      <button
                        key={char}
                        type="button"
                        onClick={() => insertAccent(lang.id, char)}
                        className="px-2 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md text-xs font-mono font-medium transition-colors"
                        title={`Insert ${char}`}
                      >
                        {char}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Submit Action */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-stone-800 block">
            Ready for your native-speaker review?
          </span>
          <span className="text-xs text-stone-500">
            AI evaluates each language in order for accuracy, idiomatic phrasing, grammar, and scores out of 10.
          </span>
        </div>

        <button
          onClick={onSubmit}
          disabled={isSubmitting || !hasAnyInput}
          className="w-full sm:w-auto px-8 py-3.5 bg-linear-to-r from-amber-600 via-orange-600 to-rose-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-xl text-sm font-bold shadow-md shadow-orange-500/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Reviewing & Grading Translations...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Submit & Review My Translations</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
