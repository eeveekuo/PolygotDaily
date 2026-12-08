import React from 'react';
import { Languages, Settings, History, Sparkles, Award } from 'lucide-react';

interface HeaderProps {
  dayNumber: number;
  streak: number;
  activeLanguageCount: number;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  dayNumber,
  streak,
  activeLanguageCount,
  onOpenSettings,
  onOpenHistory,
}) => {
  return (
    <header className="border-b border-stone-200 bg-white/95 backdrop-blur-md sticky top-0 z-30 shadow-xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-amber-600 via-orange-500 to-rose-500 flex items-center justify-center text-white shadow-md shadow-orange-500/20">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-stone-900 tracking-tight leading-none">
                Polyglot Daily
              </h1>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-50 text-amber-700 border border-amber-200/60">
                Day {dayNumber}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5 hidden sm:block">
              Everyday translation & native review practice
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Streak indicator */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200/70 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
            <span>{streak} {streak === 1 ? 'day' : 'days'} streak</span>
          </div>

          {/* History button */}
          <button
            onClick={onOpenHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors"
            title="View Past Practice History"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden md:inline">History</span>
          </button>

          {/* Settings button */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-800 bg-stone-100 hover:bg-stone-200 transition-colors border border-stone-200/80"
            title="Configure Target Languages & Order"
          >
            <Settings className="w-3.5 h-3.5 text-stone-600" />
            <span className="hidden sm:inline">Languages</span>
            <span className="w-5 h-5 rounded-full bg-stone-800 text-white flex items-center justify-center text-[11px] font-bold">
              {activeLanguageCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
