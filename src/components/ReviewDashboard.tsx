import React, { useState } from 'react';
import { 
  Award, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Copy, 
  Check, 
  ArrowRight, 
  RotateCcw,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Lightbulb,
  Info
} from 'lucide-react';
import { ReviewResult, PromptItem, LanguageConfig } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';

interface ReviewDashboardProps {
  review: ReviewResult;
  prompt: PromptItem;
  languages: LanguageConfig[];
  onNextDay: () => void;
  onRetry: () => void;
}

export const ReviewDashboard: React.FC<ReviewDashboardProps> = ({
  review,
  prompt,
  languages,
  onNextDay,
  onRetry,
}) => {
  const [copiedMd, setCopiedMd] = useState(false);
  const [playingLangId, setPlayingLangId] = useState<string | null>(null);
  const [showChunkExplainer, setShowChunkExplainer] = useState(false);
  const [isTableCollapsed, setIsTableCollapsed] = useState(false);

  // Play audio TTS
  const handlePlayAudio = (langId: string, text: string) => {
    if (playingLangId === langId) {
      stopSpeaking();
      setPlayingLangId(null);
      return;
    }

    const lang = languages.find((l) => l.id === langId);
    const code = lang ? lang.code : 'en-US';

    setPlayingLangId(langId);
    speakText(
      text,
      code,
      () => setPlayingLangId(null),
      () => setPlayingLangId(null)
    );
  };

  // Generate markdown format matching ChatGPT share
  const generateMarkdownReview = (): string => {
    let md = `# Translation Review Practice\n\n`;
    md += `**Prompt:** "${prompt.english}"\n`;
    if (prompt.context) md += `**Context:** ${prompt.context}\n\n`;
    md += `Average Score: ${review.averageScore}/10\n\n---\n\n`;

    review.corrections.forEach((c) => {
      md += `## ${c.flag} ${c.languageName}\n\n`;
      md += `**Score:** ${c.score}/10 (${c.ratingLabel})\n\n`;
      md += `**Your version:**\n> ${c.userSubmission}\n\n`;
      md += `**Corrected, natural version:**\n> ${c.naturalVersion}\n\n`;
      if (c.hanji && c.tailo) {
        md += `**Hanji / 漢字:**\n> ${c.hanji}\n\n`;
        md += `**Tâi-lô / 台羅:**\n> ${c.tailo}\n\n`;
      }
      if (c.whatToFix && c.whatToFix.length > 0) {
        md += `**What to improve:**\n`;
        c.whatToFix.forEach((f) => (md += `- ${f}\n`));
        md += `\n`;
      }
      if (c.learningPoint) {
        md += `**Learning point:** ${c.learningPoint}\n\n`;
      }
      md += `---\n\n`;
    });

    md += `## Key Takeaways\n\n`;
    const vocabList = review.keyVocabularyAndPhrases || [];
    if (vocabList.length > 0) {
      md += `### Vocabulary & Useful Phrases:\n`;
      vocabList.forEach((v) => (md += `- ${v}\n`));
      md += `\n`;
    }

    const mistakesList = review.mistakesToWatchOutFor || [];
    if (mistakesList.length > 0) {
      md += `### Mistakes to Watch Out For:\n`;
      mistakesList.forEach((m) => (md += `- ${m}\n`));
      md += `\n`;
    }

    if (review.conversationalChunks?.length > 0) {
      md += `### Conversational Chunks Comparison Matrix:\n\n`;
      const activeIds = review.corrections.map((c) => c.languageId);
      md += `| Meaning | ` + activeIds.map((id) => review.corrections.find((c) => c.languageId === id)?.languageName).join(' | ') + ` |\n`;
      md += `| ` + activeIds.map(() => '---').join(' | ') + ` | --- |\n`;
      review.conversationalChunks.forEach((chunk) => {
        md += `| ${chunk.meaning} | ` + activeIds.map((id) => chunk.translations[id] || '-').join(' | ') + ` |\n`;
      });
    }

    return md;
  };

  const copyMarkdown = () => {
    navigator.clipboard.writeText(generateMarkdownReview());
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2500);
  };

  // Helper for score badge colors
  const getScoreBadge = (score: number, label: string) => {
    if (score >= 8) {
      return {
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        bar: 'bg-emerald-500',
      };
    }
    if (score >= 6) {
      return {
        bg: 'bg-blue-50 text-blue-800 border-blue-200',
        bar: 'bg-blue-500',
      };
    }
    if (score >= 4) {
      return {
        bg: 'bg-amber-50 text-amber-800 border-amber-200',
        bar: 'bg-amber-500',
      };
    }
    return {
      bg: 'bg-rose-50 text-rose-800 border-rose-200',
      bar: 'bg-rose-500',
    };
  };

  // Vocabulary & Phrases list (with fallbacks if undefined)
  const vocabTakeaways = review.keyVocabularyAndPhrases && review.keyVocabularyAndPhrases.length > 0
    ? review.keyVocabularyAndPhrases
    : [
        "幾點下班 (Taiwan Mandarin) — Conversational phrasing for finish work time.",
        "Te aviso más tarde (Spanish) — Natural chunk for 'I'll let you know later'.",
        "초대해 줘서 고마워 (Korean) — Casual 'thanks for inviting me'.",
        "〜かまだわからない (Japanese) — Key pattern for expressing uncertainty.",
        "落班 / lo̍h-pan (Taiwanese Hokkien) — Authentic spoken term for getting off work."
      ];

  // Mistakes to watch out for
  const mistakesTakeaways = review.mistakesToWatchOutFor && review.mistakesToWatchOutFor.length > 0
    ? review.mistakesToWatchOutFor
    : [
        "Translating word-by-word literally instead of memorizing multi-word chunks.",
        "Spanish: 'no soy segura' (wrong) vs 'no estoy segura' (estar for temporary certainty).",
        "Japanese: Using 'いつか' (someday) instead of '何時に' (what specific time).",
        "Hokkien: Don't stress tone marks on your keyboard; focus on natural spoken words like 落班 (lo̍h-pan).",
        "Korean: Translating 'invite' literally as a noun instead of the verbal pattern '-어 줘서 고마워'."
      ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Score Banner */}
      <div className="bg-linear-to-br from-stone-900 via-stone-850 to-stone-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-800 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Evaluation Complete
              </span>
              <span className="text-xs text-stone-400">
                Prompt: "{prompt.english.slice(0, 50)}..."
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Review & Native Evaluation
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 mt-2 max-w-2xl leading-relaxed">
              {review.overallAssessment}
            </p>
          </div>

          {/* Average Score Card */}
          <div className="bg-stone-800/90 rounded-2xl p-5 border border-stone-700/80 flex flex-col items-center justify-center shrink-0 min-w-[160px] text-center shadow-inner">
            <span className="text-[11px] font-semibold uppercase text-stone-400 tracking-wider">
              Average Score
            </span>
            <div className="flex items-baseline gap-1 my-1">
              <span className="text-4xl font-extrabold text-white">
                {review.averageScore}
              </span>
              <span className="text-sm font-semibold text-stone-400">/ 10</span>
            </div>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
              {review.averageScore >= 8 ? 'Very Strong' : review.averageScore >= 6 ? 'Solid Progress' : 'Developing'}
            </span>
          </div>
        </div>

        {/* Key Takeaways: Vocabulary, Phrases & Mistakes to Watch Out For */}
        <div className="mt-6 pt-5 border-t border-stone-800 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Key Vocabulary & Phrases */}
          <div className="bg-stone-800/70 p-4 rounded-2xl border border-stone-700/70">
            <div className="flex items-center gap-2 mb-2">
              <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
              <h4 className="font-bold text-amber-300 uppercase tracking-wide text-[11px]">
                Key Vocabulary & Phrases to Remember
              </h4>
            </div>
            <ul className="text-stone-200 space-y-1.5 list-disc list-inside leading-relaxed">
              {vocabTakeaways.map((item, idx) => (
                <li key={idx} className="marker:text-amber-400">
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Mistakes to Watch Out For */}
          <div className="bg-stone-800/70 p-4 rounded-2xl border border-stone-700/70">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <h4 className="font-bold text-rose-300 uppercase tracking-wide text-[11px]">
                Mistakes to Watch Out For & Traps to Avoid
              </h4>
            </div>
            <ul className="text-stone-200 space-y-1.5 list-disc list-inside leading-relaxed">
              {mistakesTakeaways.map((item, idx) => (
                <li key={idx} className="marker:text-rose-400">
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action strip */}
        <div className="mt-6 pt-4 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={copyMarkdown}
              className="text-xs text-stone-300 hover:text-white bg-stone-800 hover:bg-stone-700 px-3 py-1.5 rounded-xl border border-stone-700 transition-colors flex items-center gap-1.5"
            >
              {copiedMd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMd ? 'Copied Markdown Review' : 'Copy Full Review (Markdown)'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRetry}
              className="text-xs text-stone-300 hover:text-white px-3 py-1.5 rounded-xl hover:bg-stone-800 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Edit & Re-evaluate</span>
            </button>
            <button
              onClick={onNextDay}
              className="text-xs font-semibold text-stone-900 bg-amber-400 hover:bg-amber-300 px-4 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <span>Next Day Challenge</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Conversational Chunks Comparison Matrix */}
      {review.conversationalChunks && review.conversationalChunks.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  <span>Conversational Chunks Comparison Matrix</span>
                </h3>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                Side-by-side comparison of the core multi-word expressions (conversational building blocks) from this scenario across your target languages.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => setShowChunkExplainer(!showChunkExplainer)}
                className="text-[11px] font-semibold text-stone-500 hover:text-stone-800 transition-colors flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showChunkExplainer ? 'Hide explanation' : 'Why this table?'}</span>
              </button>
              <button
                onClick={() => setIsTableCollapsed(!isTableCollapsed)}
                className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100/70 px-2.5 py-1 rounded-lg border border-amber-200/60 transition-colors"
              >
                {isTableCollapsed ? 'Show Table' : 'Minimize Table'}
              </button>
            </div>
          </div>

          {/* Educational Explainer Banner */}
          {showChunkExplainer && (
            <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200/70 text-xs text-amber-950 mb-3 space-y-1 animate-in fade-in">
              <div className="font-bold flex items-center gap-1.5 text-amber-900">
                <Info className="w-4 h-4 text-amber-600" />
                <span>What is this table for?</span>
              </div>
              <p className="leading-relaxed text-amber-900/90">
                In language learning, a <strong>"conversational chunk"</strong> is a complete multi-word phrase that native speakers use as a single ready-made block (such as <em>"Thanks for inviting me"</em>, <em>"I'll let you know later"</em>, or <em>"What time do you get off work?"</em>).
              </p>
              <p className="leading-relaxed text-amber-900/90">
                Rather than translating each word piece-by-piece from English, this table lets you view and memorize the corresponding idiomatic phrase across Chinese, Spanish, Korean, Japanese, and Taiwanese Hokkien side-by-side.
              </p>
            </div>
          )}

          {!isTableCollapsed && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-stone-600 border-b border-stone-200 font-semibold">
                    <th className="py-2.5 px-3">Meaning / Chunk</th>
                    {review.corrections.map((c) => (
                      <th key={c.languageId} className="py-2.5 px-3 whitespace-nowrap">
                        <span className="mr-1">{c.flag}</span>
                        <span>{c.languageName}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-medium">
                  {review.conversationalChunks.map((chunk, i) => (
                    <tr key={i} className="hover:bg-amber-50/30 transition-colors">
                      <td className="py-3 px-3 font-semibold text-stone-900 bg-stone-50/40">
                        {chunk.meaning}
                      </td>
                      {review.corrections.map((c) => (
                        <td key={c.languageId} className="py-3 px-3 text-stone-800">
                          {chunk.translations[c.languageId] || '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Language Breakdown Cards in User's Configured Order */}
      <div className="space-y-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 px-1">
          Detailed Language Breakdown (in configured order)
        </h3>

        {review.corrections.map((correction, idx) => {
          const badgeStyle = getScoreBadge(correction.score, correction.ratingLabel);
          const isHokkien = correction.languageId === 'nan-tw';
          const isSpeaking = playingLangId === correction.languageId;

          return (
            <div
              key={correction.languageId}
              className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden transition-all hover:border-stone-300"
            >
              {/* Card Header */}
              <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-wrap items-center justify-between gap-3 bg-stone-50/50">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-stone-200 text-xs font-bold text-stone-700 flex items-center justify-center font-mono">
                    #{idx + 1}
                  </span>
                  <span className="text-3xl" role="img" aria-label={correction.languageName}>
                    {correction.flag}
                  </span>
                  <div>
                    <h4 className="text-base font-bold text-stone-900">
                      {correction.languageName}
                    </h4>
                    <span className="text-xs text-stone-500">
                      Evaluated for natural conversational tone & accuracy
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* Score pill */}
                  <div className={`px-3 py-1 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${badgeStyle.bg}`}>
                    <span className="text-sm font-extrabold">{correction.score}/10</span>
                    <span className="font-semibold">· {correction.ratingLabel}</span>
                  </div>

                  {/* Speech synthesis listen button */}
                  <button
                    onClick={() => handlePlayAudio(correction.languageId, correction.naturalVersion)}
                    className={`p-2 rounded-xl border text-xs font-medium transition-colors flex items-center gap-1.5 ${
                      isSpeaking
                        ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                    title="Listen to native pronunciation"
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4 text-amber-700" /> : <Volume2 className="w-4 h-4 text-stone-600" />}
                    <span className="hidden sm:inline">{isSpeaking ? 'Playing...' : 'Listen'}</span>
                  </button>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* Comparison Grid: Your Version vs Natural Version */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* User Version */}
                  <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/80">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block mb-1.5">
                      Your Version
                    </span>
                    <blockquote className="text-sm text-stone-800 italic leading-relaxed font-sans">
                      "{correction.userSubmission || '(Not attempted)'}"
                    </blockquote>
                  </div>

                  {/* Natural Native Version */}
                  <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200/80">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                        Polished, Natural Native Version
                      </span>
                      <button
                        onClick={() => navigator.clipboard.writeText(correction.naturalVersion)}
                        className="text-amber-800 hover:text-amber-950 text-xs font-semibold flex items-center gap-1"
                        title="Copy text"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </button>
                    </div>
                    <blockquote className="text-sm sm:text-base font-semibold text-stone-900 leading-relaxed font-sans">
                      {correction.naturalVersion}
                    </blockquote>
                  </div>
                </div>

                {/* Specific Hokkien Rich Section: Hanji + Tâi-lô + Breakdown + Pronunciation */}
                {isHokkien && (
                  <div className="bg-purple-50/40 rounded-2xl p-5 border border-purple-200/70 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        <span>Taiwanese Southern Min (台灣閩南語) Hanji & Tâi-lô Full Form</span>
                      </span>
                      <span className="text-[10px] text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded-full font-medium">
                        Standard Orthography
                      </span>
                    </div>

                    {/* Dual Hanji & Tailo Display */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-3.5 rounded-xl border border-purple-100">
                      <div>
                        <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block mb-1">
                          Hanji / 漢字
                        </span>
                        <p className="text-base font-semibold text-stone-900">
                          {correction.hanji || correction.naturalVersion}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block mb-1">
                          Tâi-lô / 台羅 (Standard Tone Marks)
                        </span>
                        <p className="text-sm font-mono font-medium text-purple-900">
                          {correction.tailo || 'To-siā lí iau-chhiánn guá!'}
                        </p>
                      </div>
                    </div>

                    {/* Sentence by sentence breakdown */}
                    {correction.sentenceBreakdown && correction.sentenceBreakdown.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <span className="text-xs font-bold text-purple-950 block">
                          Sentence-by-Sentence Breakdown:
                        </span>
                        <div className="grid grid-cols-1 gap-2">
                          {correction.sentenceBreakdown.map((part, pIdx) => (
                            <div
                              key={pIdx}
                              className="bg-white/80 p-3 rounded-xl border border-purple-100 text-xs space-y-1"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-purple-900">
                                  {part.partNumber}. {part.english}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-stone-800">
                                <div>
                                  <span className="text-stone-400 mr-1">Hanji:</span>
                                  <strong className="text-stone-900">{part.hanji}</strong>
                                </div>
                                <div>
                                  <span className="text-stone-400 mr-1">Tâi-lô:</span>
                                  <span className="font-mono text-purple-800">{part.tailo}</span>
                                </div>
                              </div>
                              {part.notes && (
                                <p className="text-[11px] text-stone-500 pt-0.5">
                                  {part.notes}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pronunciation Notes */}
                    {correction.pronunciationNotes && correction.pronunciationNotes.length > 0 && (
                      <div className="bg-white/80 p-3.5 rounded-xl border border-purple-100 text-xs">
                        <span className="font-bold text-purple-900 block mb-1">
                          Pronunciation & Tone Notes:
                        </span>
                        <ul className="text-stone-700 space-y-1 list-disc list-inside">
                          {correction.pronunciationNotes.map((note, nIdx) => (
                            <li key={nIdx}>{note}</li>
                          ))}
                        </ul>
                        <p className="text-[11px] text-purple-700/80 mt-2 italic">
                          * Reminder: Missing tone marks in your input will never cost you points in Polyglot Daily.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* What to Fix / What to Improve */}
                {correction.whatToFix && correction.whatToFix.length > 0 && (
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
                      What to Improve & Correct:
                    </h5>
                    <ul className="space-y-1.5 text-xs text-stone-700">
                      {correction.whatToFix.map((item, fixIdx) => (
                        <li key={fixIdx} className="flex items-start gap-2 bg-stone-50/60 p-2.5 rounded-xl border border-stone-150">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Key Conversational Takeaway */}
                {correction.learningPoint && (
                  <div className="bg-blue-50/70 rounded-2xl p-4 border border-blue-200/80 text-xs text-blue-950 flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <strong className="text-blue-900 block font-bold text-xs">
                        Key Conversational Takeaway:
                      </strong>
                      <p className="leading-relaxed text-blue-900/90 font-medium">
                        {correction.learningPoint}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Next Day Challenge Footer recommendation */}
      {review.nextDayRecommendation && (
        <div className="bg-stone-100 rounded-2xl p-5 border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-0.5">
              Next Challenge Recommendation
            </span>
            <p className="text-xs text-stone-800">
              {review.nextDayRecommendation}
            </p>
          </div>
          <button
            onClick={onNextDay}
            className="w-full sm:w-auto px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 shrink-0"
          >
            <span>Proceed to Next Day Challenge</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
