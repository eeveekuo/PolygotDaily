# Polyglot Daily: Translation Review Practice

[![Open in Google AI Studio](https://img.shields.io/badge/Open%20in-Google%20AI%20Studio-4285F4?style=for-the-badge&logo=google)](https://ai.studio/apps/a034338f-344b-45c7-ae39-8074045e1bd1)

**Live AI Studio App:** [https://ai.studio/apps/a034338f-344b-45c7-ae39-8074045e1bd1](https://ai.studio/apps/a034338f-344b-45c7-ae39-8074045e1bd1)

**Polyglot Daily** is a daily multilingual translation and conversational review app. Instead of practicing isolated words or textbook drills, you translate realistic, everyday English messages across multiple target languages and receive structured native-speaker feedback powered by Gemini.

---

## What the App Does

### 1. Daily Prompt Workflow
- **Generate Daily Prompt**: Uses Gemini on the server to create realistic 1–3 sentence conversational English scenarios (e.g., apologizing for a late reply, asking what time someone gets off work, running late in transit) tailored by category and difficulty.
- **Provide Your Own in English**: Enter any custom English message and optional social context to translate across all active languages.
- **Quick Testing**: Includes a **Load Day 2 sample inputs** button in the challenge workspace so you can immediately test the full evaluation pipeline.

### 2. Multilingual Translation Workspace
- **Default Language Sequence**:
  1. **Taiwan Mandarin** (台灣華語 / 繁體中文)
  2. **Spanish** (Español)
  3. **Korean** (한국어)
  4. **Japanese** (日本語)
  5. **Taiwanese Hokkien** (台灣閩南語 — Hanji + Tâi-lô)
- **Configurable Languages & Drag-and-Drop Order**: Add extra preset languages (Cantonese, Vietnamese, French, German, Italian, Portuguese, Thai, Tagalog / Filipino) or create custom languages, toggle or remove languages, and reorder them via a touch-friendly grip handle with insertion gap previews.
- **Built-in Typing Helpers**: On-screen accent/diacritic insert toolbars (including Spanish accents and Taiwanese Tâi-lô tone marks) and optional toggleable **Focus Hints** kept hidden by default during translation.

### 3. Native-Speaker Evaluation & Review Dashboard
- **Per-Language Scoring & Corrections**: Compares your draft side-by-side against a polished, natural native-speaker version with concrete line-by-line fixes (**What to Improve & Correct**) and a **Key Conversational Takeaway** card.
- **Specialized Taiwanese Hokkien Support**: Evaluates plain keyboard romanization (or Hanji) without penalizing missing tone marks, while returning full **Hanji (漢字)** and **Tâi-lô (台羅)** forms, a sentence-by-sentence breakdown, and pronunciation/tone notes.
- **Key Takeaways Summary**: Highlights essential **Vocabulary & Phrases to Remember** alongside **Mistakes to Watch Out For & Traps to Avoid**.
- **Conversational Chunks Comparison Matrix**: Displays core multi-word building blocks side-by-side across all your target languages for cross-linguistic pattern recognition.
- **Audio, Export & History**: Listen to native pronunciation via Web Speech synthesis, copy the complete evaluation as formatted Markdown, and track daily streaks and past sessions in local browser storage.
- **Resilient Fallback Engine**: Automatically falls back to a built-in linguistic evaluator and curated prompt library if the Gemini API is unavailable or unconfigured.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, `canvas-confetti`
- **Backend**: Express (`server.ts`) with `@google/genai` SDK
- **Persistence**: Browser `localStorage` for language order, daily streak, and session history

---

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and add your Gemini API key (optional—the built-in fallback evaluator works even without a key):
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   APP_URL="http://localhost:3000"
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   The Express + Vite server runs on `http://localhost:3000`.

4. **Build for production**
   ```bash
   npm run build
   npm start
   ```
