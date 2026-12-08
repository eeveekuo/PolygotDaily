import React, { useState, useRef } from 'react';
import { 
  X, 
  Check, 
  Plus, 
  RotateCcw, 
  GripVertical, 
  Trash2,
  Info
} from 'lucide-react';
import { LanguageConfig } from '../types';
import { AVAILABLE_EXTRA_LANGUAGES, DEFAULT_LANGUAGES } from '../data/languages';

interface LanguageSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  languages: LanguageConfig[];
  onUpdateLanguages: (newLanguages: LanguageConfig[]) => void;
  onResetToDefault: () => void;
}

// All predefined languages (defaults + extras)
const ALL_PRESET_LANGUAGES: LanguageConfig[] = [
  ...DEFAULT_LANGUAGES,
  ...AVAILABLE_EXTRA_LANGUAGES.filter(
    (extra) => !DEFAULT_LANGUAGES.some((def) => def.id === extra.id)
  ),
];

export const LanguageSettingsModal: React.FC<LanguageSettingsModalProps> = ({
  isOpen,
  onClose,
  languages,
  onUpdateLanguages,
  onResetToDefault,
}) => {
  const [showAddSection, setShowAddSection] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customNativeName, setCustomNativeName] = useState('');
  const [customFlag, setCustomFlag] = useState('🌐');

  // Drag and drop state: dragged item index and preview gap index (0 to languages.length)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dropGapIndex, setDropGapIndex] = useState<number | null>(null);

  const listContainerRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  // Toggle active/inactive
  const toggleLanguage = (id: string) => {
    const next = languages.map((lang) => {
      if (lang.id === id) {
        return { ...lang, enabled: !lang.enabled };
      }
      return lang;
    });
    onUpdateLanguages(next);
  };

  // Delete language from list (works for ANY language)
  const handleDeleteLanguage = (id: string) => {
    if (languages.length <= 1) {
      alert('You need at least one target language in your practice list.');
      return;
    }
    const next = languages.filter((lang) => lang.id !== id);
    onUpdateLanguages(next);
  };

  // Execute the move based on dropGapIndex
  const executeReorder = (fromIdx: number, toGap: number) => {
    // If toGap is immediately adjacent to fromIdx, no position change
    if (toGap === fromIdx || toGap === fromIdx + 1) return;

    const next = [...languages];
    const [movedItem] = next.splice(fromIdx, 1);
    const targetIdx = toGap > fromIdx ? toGap - 1 : toGap;
    next.splice(targetIdx, 0, movedItem);
    onUpdateLanguages(next);
  };

  // Desktop Drag Handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    setDropGapIndex(null);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleCardDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    // Calculate whether mouse is in top or bottom half of the card
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const isTopHalf = offsetY < rect.height / 2;

    const targetGap = isTopHalf ? index : index + 1;
    if (dropGapIndex !== targetGap) {
      setDropGapIndex(targetGap);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedIndex !== null && dropGapIndex !== null) {
      executeReorder(draggedIndex, dropGapIndex);
    }
    setDraggedIndex(null);
    setDropGapIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDropGapIndex(null);
  };

  // Mobile Touch Handlers on the Grip Handle
  const handleTouchStart = (e: React.TouchEvent, index: number) => {
    setDraggedIndex(index);
    setDropGapIndex(null);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (draggedIndex === null) return;
    const touch = e.touches[0];
    const container = listContainerRef.current;
    if (!container) return;

    // Find cards inside container
    const cardElements = container.querySelectorAll<HTMLElement>('[data-card-index]');
    if (cardElements.length === 0) return;

    let targetGap: number = languages.length;

    for (let i = 0; i < cardElements.length; i++) {
      const card = cardElements[i];
      const rect = card.getBoundingClientRect();
      const cardMidY = rect.top + rect.height / 2;

      if (touch.clientY < cardMidY) {
        targetGap = i;
        break;
      }
    }

    if (dropGapIndex !== targetGap) {
      setDropGapIndex(targetGap);
    }
  };

  const handleTouchEnd = () => {
    if (draggedIndex !== null && dropGapIndex !== null) {
      executeReorder(draggedIndex, dropGapIndex);
    }
    setDraggedIndex(null);
    setDropGapIndex(null);
  };

  // Add a preset language back into the list
  const addPresetLanguage = (preset: LanguageConfig) => {
    if (languages.some((l) => l.id === preset.id)) {
      onUpdateLanguages(
        languages.map((l) => (l.id === preset.id ? { ...l, enabled: true } : l))
      );
      return;
    }
    onUpdateLanguages([...languages, { ...preset, enabled: true }]);
  };

  // Add custom language
  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const id = `custom-${Date.now()}`;
    const newLang: LanguageConfig = {
      id,
      name: customName.trim(),
      nativeName: customNativeName.trim() || customName.trim(),
      flag: customFlag || '🌐',
      code: 'en-US',
      enabled: true,
      notes: 'Custom target language added by user.',
      specialSupport: 'standard',
    };

    onUpdateLanguages([...languages, newLang]);
    setCustomName('');
    setCustomNativeName('');
    setCustomFlag('🌐');
    setShowAddSection(false);
  };

  // Languages currently not in the user's active list
  const availableToAdd = ALL_PRESET_LANGUAGES.filter(
    (preset) => !languages.some((l) => l.id === preset.id)
  );

  const isDragging = draggedIndex !== null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-stone-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-settings-title"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div>
            <h2 id="language-settings-title" className="text-lg font-bold text-stone-900">
              Configure Target Languages & Order
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Hold and drag the grip icon to reorder. A preview line shows the exact gap where it will land.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div 
          ref={listContainerRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="p-4 sm:p-6 overflow-y-auto space-y-2 select-none"
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-400 px-1 mb-1">
            <span>
              Target Sequence ({languages.filter((l) => l.enabled).length} active)
            </span>
            <button
              onClick={onResetToDefault}
              className="flex items-center gap-1 text-amber-700 hover:text-amber-800 transition-colors lowercase font-medium"
              title="Reset to default order: Chinese, Spanish, Korean, Japanese, Taiwanese Hokkien"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset to default order</span>
            </button>
          </div>

          {/* Draggable Language Cards List */}
          <div className="space-y-1">
            {languages.map((lang, index) => {
              const isBeingDragged = draggedIndex === index;
              // Show insertion indicator above card if dropGapIndex === index and it represents an actual move
              const showGapAbove = isDragging && dropGapIndex === index && dropGapIndex !== draggedIndex && dropGapIndex !== draggedIndex + 1;

              return (
                <React.Fragment key={lang.id}>
                  {/* Insertion Gap Preview Indicator (Above Card) */}
                  {showGapAbove && (
                    <div className="py-1 px-1 my-0.5 flex items-center gap-2 animate-in fade-in duration-100">
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-amber-300/40" />
                      <div className="flex-1 h-1 bg-amber-500 rounded-full shadow-xs" />
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full shadow-2xs">
                        Drop here (#{index + 1})
                      </span>
                      <div className="flex-1 h-1 bg-amber-500 rounded-full shadow-xs" />
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-amber-300/40" />
                    </div>
                  )}

                  {/* Language Card */}
                  <div
                    data-card-index={index}
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleCardDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`relative flex items-center justify-between p-3 sm:p-3.5 rounded-xl border transition-all ${
                      isBeingDragged
                        ? 'opacity-30 border-dashed border-stone-300 bg-stone-100 scale-[0.98]'
                        : lang.enabled
                        ? 'bg-white border-stone-200 hover:border-stone-300 shadow-2xs'
                        : 'bg-stone-50/70 border-stone-200/60 opacity-60'
                    }`}
                  >
                    {/* Left Side: Grip Handle + Rank + Toggle + Flag + Name */}
                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 mr-2">
                      {/* Touch & Desktop Grip Handle */}
                      <div
                        onTouchStart={(e) => handleTouchStart(e, index)}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                        onTouchCancel={handleTouchEnd}
                        className="touch-none cursor-grab active:cursor-grabbing p-1.5 -ml-1 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition-colors shrink-0"
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-4 h-4" />
                      </div>

                      {/* Rank number */}
                      <span className="w-5 text-center text-xs font-mono font-bold text-stone-400 shrink-0">
                        #{index + 1}
                      </span>

                      {/* Enable/Disable Toggle */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLanguage(lang.id);
                        }}
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                          lang.enabled
                            ? 'bg-amber-600 border-amber-600 text-white'
                            : 'border-stone-300 bg-white hover:border-stone-400'
                        }`}
                        title={lang.enabled ? 'Click to disable' : 'Click to enable'}
                      >
                        {lang.enabled && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>

                      {/* Flag */}
                      <span className="text-xl sm:text-2xl shrink-0" role="img" aria-label={lang.name}>
                        {lang.flag}
                      </span>

                      {/* Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-stone-900 truncate">
                            {lang.name}
                          </span>
                          <span className="text-xs text-stone-500 font-medium truncate">
                            {lang.nativeName}
                          </span>
                          {lang.specialSupport === 'hokkien' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-purple-50 text-purple-700 font-medium border border-purple-200/60">
                              Hanji + Tâi-lô
                            </span>
                          )}
                          {lang.specialSupport === 'mandarin-tw' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-sky-50 text-sky-700 font-medium border border-sky-200/60">
                              Taiwan Mandarin
                            </span>
                          )}
                        </div>
                        {lang.notes && (
                          <p className="text-[11px] text-stone-400 mt-0.5 truncate hidden sm:block">
                            {lang.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right Side: Delete Button ONLY (no arrows) */}
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteLanguage(lang.id);
                        }}
                        className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title={`Delete ${lang.name} from practice list`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}

            {/* Insertion Gap Preview Indicator (After Last Card) */}
            {isDragging && dropGapIndex === languages.length && dropGapIndex !== draggedIndex + 1 && (
              <div className="py-1 px-1 my-0.5 flex items-center gap-2 animate-in fade-in duration-100">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-amber-300/40" />
                <div className="flex-1 h-1 bg-amber-500 rounded-full shadow-xs" />
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full shadow-2xs">
                  Drop at bottom (#{languages.length})
                </span>
                <div className="flex-1 h-1 bg-amber-500 rounded-full shadow-xs" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-amber-300/40" />
              </div>
            )}
          </div>

          {/* Quick Notice about default order & dragging */}
          <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/60 flex items-start gap-2.5 text-xs text-amber-900 mt-3">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              Drag the grip icon on mobile or desktop to move any language into your preferred gap. If you delete a language, you can restore it from the list below or click <em>Reset to default order</em>.
            </p>
          </div>

          {/* Add Languages Section (Shows deleted languages + extras) */}
          <div className="pt-3 border-t border-stone-200">
            <button
              onClick={() => setShowAddSection(!showAddSection)}
              className="w-full py-2.5 px-4 rounded-xl border border-dashed border-stone-300 hover:border-amber-500 hover:bg-amber-50/50 text-stone-600 hover:text-amber-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>
                {showAddSection
                  ? 'Hide Extra Language Options'
                  : `Add More Languages (${availableToAdd.length} available to add / custom...)`}
              </span>
            </button>

            {showAddSection && (
              <div className="mt-3 p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-4 animate-in fade-in">
                {/* Available Presets */}
                {availableToAdd.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-stone-700 mb-2">Available Languages to Add:</h4>
                    <div className="flex flex-wrap gap-2">
                      {availableToAdd.map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => addPresetLanguage(preset)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-amber-50 hover:border-amber-300 border border-stone-200 rounded-lg text-xs font-medium text-stone-700 transition-colors shadow-2xs"
                        >
                          <span>{preset.flag}</span>
                          <span>{preset.name}</span>
                          <Plus className="w-3 h-3 text-stone-400 ml-0.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom language form */}
                <form onSubmit={handleAddCustom} className="pt-3 border-t border-stone-200/80">
                  <h4 className="text-xs font-bold text-stone-700 mb-2">Add Any Custom Language:</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Language Name (e.g. Italian)"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Native Name (e.g. Italiano)"
                      value={customNativeName}
                      onChange={(e) => setCustomNativeName(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Flag emoji (e.g. 🇮🇹)"
                        value={customFlag}
                        onChange={(e) => setCustomFlag(e.target.value)}
                        className="w-16 px-2 py-2 text-center text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="submit"
                        className="flex-1 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold transition-colors"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-stone-200 bg-stone-50 flex items-center justify-between">
          <span className="text-xs text-stone-500">
            {languages.filter((l) => l.enabled).length} of {languages.length} languages enabled
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
