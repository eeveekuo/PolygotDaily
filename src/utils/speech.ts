// Web Speech API helper for native pronunciation playback

export function speakText(text: string, langCode: string, onEnd?: () => void, onError?: () => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    console.warn('Speech synthesis not supported in this browser.');
    onError?.();
    return () => {};
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9; // slightly slower for language learners
  utterance.pitch = 1.0;

  // Language mapping
  let targetLang = langCode;
  if (langCode === 'zh-TW' || langCode === 'nan-tw') {
    targetLang = 'zh-TW';
  } else if (langCode === 'es' || langCode === 'es-ES') {
    targetLang = 'es-ES';
  } else if (langCode === 'ko' || langCode === 'ko-KR') {
    targetLang = 'ko-KR';
  } else if (langCode === 'ja' || langCode === 'ja-JP') {
    targetLang = 'ja-JP';
  }

  utterance.lang = targetLang;

  // Try to find matching voice
  const voices = window.speechSynthesis.getVoices();
  const matchedVoice = voices.find(
    (v) => v.lang.toLowerCase() === targetLang.toLowerCase() || v.lang.toLowerCase().startsWith(targetLang.slice(0, 2).toLowerCase())
  );
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }

  utterance.onend = () => {
    onEnd?.();
  };

  utterance.onerror = () => {
    onError?.();
  };

  window.speechSynthesis.speak(utterance);

  return () => {
    window.speechSynthesis.cancel();
  };
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
