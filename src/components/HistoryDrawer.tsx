import React from 'react';
import { X, Calendar, Award, ArrowRight, Trash2 } from 'lucide-react';
import { PracticeSession } from '../types';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: PracticeSession[];
  onSelectSession: (session: PracticeSession) => void;
  onClearHistory: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  sessions,
  onSelectSession,
  onClearHistory,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-stone-900/60 backdrop-blur-xs animate-in fade-in">
      <div 
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-stone-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-drawer-title"
      >
        {/* Header */}
        <div className="p-5 border-b border-stone-200 flex items-center justify-between bg-stone-50/70">
          <div>
            <h2 id="history-drawer-title" className="text-base font-bold text-stone-900">
              Practice History
            </h2>
            <p className="text-xs text-stone-500">
              {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'} completed
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl transition-colors"
            aria-label="Close history"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sessions list */}
        <div className="p-4 flex-1 overflow-y-auto space-y-3">
          {sessions.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Calendar className="w-10 h-10 text-stone-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-stone-700">No practice history yet</p>
              <p className="text-xs text-stone-400 mt-1">
                Complete your first daily translation review to start your streak and track your progress!
              </p>
            </div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => {
                  onSelectSession(session);
                  onClose();
                }}
                className="p-4 rounded-2xl border border-stone-200 hover:border-amber-300 hover:bg-amber-50/30 transition-all cursor-pointer group shadow-2xs"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-stone-900">
                    Day {session.dayNumber} Practice
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-amber-700 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-full">
                      {session.review.averageScore}/10
                    </span>
                  </div>
                </div>

                <p className="text-xs text-stone-600 line-clamp-2 italic font-serif my-1">
                  "{session.prompt.english}"
                </p>

                <div className="flex items-center justify-between text-[11px] text-stone-400 pt-2 border-t border-stone-100">
                  <span>{new Date(session.date).toLocaleDateString()}</span>
                  <span className="text-amber-700 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 font-medium">
                    <span>View review</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {sessions.length > 0 && (
          <div className="p-4 border-t border-stone-200 bg-stone-50 flex items-center justify-between">
            <button
              onClick={onClearHistory}
              className="text-xs text-stone-500 hover:text-rose-600 flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear history</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
