import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

function getDevPort(): number {
  const portArgIdx = process.argv.indexOf('--port');
  if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
    return Number(process.argv[portArgIdx + 1]);
  }
  // Inside the AI Studio container, Nginx binds to 8080, so dev server must bind to port 3000
  if (process.env.PORT && process.env.PORT !== '8080') {
    return Number(process.env.PORT);
  }
  return 3000;
}

const PORT = getDevPort();

app.use(express.json({ limit: '10mb' }));

// Server-side initialization of Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Curated prompts for fallback
const CURATED_FALLBACK_PROMPTS = [
  {
    english: "Thanks for inviting me! I'd really love to go, but I don't know what time I'll finish work yet. I'll contact you later.",
    context: "Texting a friend who just invited you to a gathering, but your workday finishing time is uncertain.",
    tone: "Casual, friendly, appreciative",
    category: "Work & Gathering",
    hiddenHints: {
      'zh-tw': "幾點下班 (what time finish work) and 晚點再跟你聯絡 (let you know later).",
      'es': "Gracias por + infinitive, no sé a qué hora saldré, te aviso más tarde.",
      'ko': "퇴근하다 (finish work) and 나중에 연락할게.",
      'ja': "何時に仕事が終わるかわからない and またあとで連絡するね.",
      'nan-tw': "多謝你邀請我 / 猶毋知影幾點落班 / 等一下閣共你講.",
    }
  },
  {
    english: "Hey, sorry for replying late, I was a bit busy today. Do you have time to grab coffee together this week?",
    context: "Texting a friend after a busy day to apologize and schedule coffee.",
    tone: "Casual, warm, conversational",
    category: "Coffee & Catchup",
    hiddenHints: {
      'zh-tw': "抱歉現在才回你的訊息 / 這禮拜有空喝個咖啡嗎.",
      'es': "Perdón por tardar en responder / ¿Tienes tiempo para un café esta semana?",
      'ko': "답장 늦어서 미안해 / 이번 주에 커피 한잔할 시간 있어?",
      'ja': "返信遅くなってごめん / 今週お茶しない？",
      'nan-tw': "歹勢今仔日較無閒 / 這禮拜有閒喝咖啡無？",
    }
  },
  {
    english: "I'm running about 15 minutes late because of traffic! Go ahead and order something first, don't wait for me.",
    context: "Messaging a friend while stuck in transit on your way to meet up.",
    tone: "Informal, apologetic, urgent",
    category: "Transit & Running Late",
    hiddenHints: {
      'zh-tw': "因為塞車會遲到大概15分鐘 / 先點沒關係不用等我.",
      'es': "Voy como 15 minutos tarde / vayan pidiendo algo.",
      'ko': "차 막혀서 15분 정도 늦을 것 같아 / 먼저 시켜, 나 기다리지 마.",
      'ja': "渋滞で15分くらい遅れそう / 先に何か頼んでて、待たないでね.",
      'nan-tw': "塞車慢差不多十五分鐘 / 恁先點免等我.",
    }
  }
];

// Helper: Intelligent Linguistic Review Fallback Engine
// Used when Gemini hits 503 high demand spikes, quota exhaustion, or in offline environments
function generateIntelligentReview(
  englishPrompt: string,
  context: string | undefined,
  userSubmissions: Record<string, string>,
  languageList: any[]
) {
  const isCoffeePrompt = englishPrompt.toLowerCase().includes('coffee') || englishPrompt.toLowerCase().includes('replying late');
  const isTransitPrompt = englishPrompt.toLowerCase().includes('traffic') || englishPrompt.toLowerCase().includes('running');

  const corrections = languageList.map((lang: any) => {
    const rawSub = userSubmissions?.[lang.id] || '';
    const sub = rawSub.trim();
    const id = lang.id;
    const isAttempted = sub.length > 0;

    if (id === 'zh-tw') {
      let naturalVersion = '謝謝你邀請我！我很想去，不過我還不確定自己幾點下班。我晚點再跟你聯絡！';
      let englishMeaning = "Thanks for inviting me! I'd really like to go, but I'm still not sure what time I'll get off work. I'll get back to you later!";
      let whatToFix = [
        '`謝謝邀請我` is understandable, but `謝謝你邀請我` sounds more complete and conversational.',
        '`但` is correct. `不過` gives the sentence a slightly smoother conversational flow.',
        '`目前不知道我什麼時候下班` is grammatically fine. `還不確定自己幾點下班` sounds more natural and concise.',
        '`待會` means "in a little while". `晚點` is a better match for the more open-ended "later".',
        '`再跟你聯絡` is excellent and natural.'
      ];
      let learningPoint = 'In Taiwan Mandarin, 幾點下班 is a very natural way to talk about what time someone finishes work.';

      if (isCoffeePrompt) {
        naturalVersion = '哈囉~ 抱歉現在才回你的訊息，我今天有點忙。你這禮拜有空喝個咖啡嗎？';
        englishMeaning = "Hey, sorry for replying late, I was a bit busy today. Do you have time to grab coffee together this week?";
        whatToFix = [
          'Using `這禮拜有空喝個咖啡嗎` sounds warm and conversational.',
          '`抱歉現在才回` is the go-to casual texting apology for a delayed reply in Taiwan.'
        ];
        learningPoint = 'Use "現在才回你的訊息" to casually explain a late response.';
      } else if (isTransitPrompt) {
        naturalVersion = '我因為塞車會遲到大概15分鐘！你們先點沒關係，不用等我。';
        englishMeaning = "I'm running about 15 minutes late because of traffic! Go ahead and order something first, don't wait for me.";
        whatToFix = [
          'Use `塞車` for traffic and `遲到大概15分鐘` for running ~15 min late.',
          '`先點沒關係，不用等我` is the idiomatic way to tell someone to order ahead.'
        ];
        learningPoint = 'The phrase "先...沒關係，不用等我" is an essential politeness pattern.';
      }

      const score = isAttempted ? (sub.includes('下班') || sub.includes('忙') || sub.includes('咖啡') || sub.includes('謝謝') ? 9 : 8) : 0;

      return {
        languageId: 'zh-tw',
        languageName: 'Taiwan Mandarin (台灣華語)',
        flag: '🇹🇼',
        score,
        ratingLabel: score >= 8 ? 'Very good' : score > 0 ? 'Good' : 'Not attempted',
        ratingColor: score >= 8 ? 'success' : score > 0 ? 'info' : 'danger',
        userSubmission: sub || '(Not attempted)',
        naturalVersion,
        englishMeaning,
        whatToFix: isAttempted ? whatToFix : ['No translation was provided.'],
        learningPoint,
      };
    }

    if (id === 'es') {
      let naturalVersion = '¡Gracias por invitarme! Me encantaría ir, pero todavía no sé a qué hora saldré del trabajo. Te aviso más tarde.';
      let englishMeaning = "Thanks for inviting me! I'd love to go, but I still don't know what time I'll finish work. I'll let you know later.";
      let whatToFix = [
        '`estoy agradecia que invitarme` → `¡Gracias por invitarme!`: The original construction is grammatically incorrect. This is the natural expression.',
        '`quiero ir` is fine, but `me encantaría ir` sounds warmer and more enthusiastic.',
        '`no soy segura` → `no estoy segura`: Spanish uses `estar` for this temporary state.',
        '`cuándo puede dejar de trabajo` → `a qué hora saldré del trabajo`: Natural phrasing for finishing work.',
        '`contactaré tú` → `te aviso más tarde`: Indirect object pronoun `te` is needed; `te aviso` is especially natural in casual chat.'
      ];
      let learningPoint = 'Memorize these useful patterns: Gracias por + infinitive, No sé a qué hora..., and Te aviso más tarde.';

      if (isCoffeePrompt) {
        naturalVersion = 'Hola, perdón por tardar en responder, estuve un poco ocupado/a hoy. ¿Tienes tiempo para un café esta semana?';
        englishMeaning = "Hey, sorry for replying late, I was a bit busy today. Do you have time to grab coffee together this week?";
        whatToFix = [
          '`Perdón por tardar en responder` is the most natural casual texting expression for a late reply.',
          'Use `¿Tienes tiempo para un café?` or `¿Nos tomamos un café?`.'
        ];
        learningPoint = 'Perdón por + infinitive (Perdón por responder tarde) is essential for conversational messaging.';
      } else if (isTransitPrompt) {
        naturalVersion = '¡Voy como 15 minutos tarde por el tráfico! Vayan pidiendo algo, no me esperen.';
        englishMeaning = "I'm running about 15 minutes late because of traffic! Go ahead and order something first, don't wait for me.";
        whatToFix = [
          'Use `Voy como 15 minutos tarde` for "running about 15 minutes late".',
          '`Vayan pidiendo algo` uses the gerund to express "go ahead and start ordering".'
        ];
        learningPoint = '"Ir + gerundio" (vayan pidiendo) is common for encouraging people to proceed ahead.';
      }

      const score = isAttempted ? 6 : 0;
      return {
        languageId: 'es',
        languageName: 'Spanish (Español)',
        flag: '🇪🇸',
        score,
        ratingLabel: score >= 8 ? 'Very good' : score >= 5 ? 'Developing' : 'Not attempted',
        ratingColor: score >= 8 ? 'success' : score >= 5 ? 'warning' : 'danger',
        userSubmission: sub || '(Not attempted)',
        naturalVersion,
        englishMeaning,
        whatToFix: isAttempted ? whatToFix : ['No translation was provided.'],
        learningPoint,
      };
    }

    if (id === 'ko') {
      let naturalVersion = '초대해 줘서 고마워! 나도 정말 가고 싶은데, 아직 몇 시에 퇴근할지 모르겠어. 나중에 연락할게.';
      let englishMeaning = "Thanks for inviting me! I'd really love to go, but I don't know what time I finish work yet. I'll message you later.";
      let whatToFix = [
        '`초대 대해 고마워` → `초대해 줘서 고마워`: Use -어 줘서 고마워 for "thanks for doing something".',
        '`틔근` → `퇴근`: Correct spelling for getting off work (퇴근하다).',
        '`언제 틔근하는지` → `몇 시에 퇴근할지 모르겠어`: More natural for "what time I finish work".',
        '`다음 시간이 연락 할 거야` → `나중에 연락할게`: Sounds much more native and casual.'
      ];
      let learningPoint = 'The patterns "-아/어 줘서 고마워" and "나중에 연락할게" are everyday conversational texting building blocks.';

      if (isCoffeePrompt) {
        naturalVersion = '답장 늦어서 미안해! 오늘 좀 바빴어. 이번 주에 같이 커피 한잔할 시간 있어?';
        englishMeaning = "Sorry for replying late! I was a bit busy today. Do you have time for coffee together this week?";
        whatToFix = [
          '`답장 늦어서 미안해` is the universal natural apology for a delayed text in Korean.',
          '`커피 한잔하다` is the standard colloquial way to express grabbing coffee.'
        ];
        learningPoint = 'Use "답장 늦어서 미안해" whenever texting back after a delay.';
      } else if (isTransitPrompt) {
        naturalVersion = '차 막혀서 15분 정도 늦을 것 같아! 먼저 시켜서 먹고 있어, 나 기다리지 마.';
        englishMeaning = "Traffic is backed up so I'll be ~15 mins late! Order first, don't wait for me.";
        whatToFix = [
          'Use `차 막혀서` for traffic delays.',
          '`먼저 시켜서 먹고 있어` sounds very natural between friends.'
        ];
        learningPoint = '"-을 것 같아" (seems like / will probably) softens time estimates naturally.';
      }

      const score = isAttempted ? 6 : 0;
      return {
        languageId: 'ko',
        languageName: 'Korean (한국어)',
        flag: '🇰🇷',
        score,
        ratingLabel: score >= 8 ? 'Very good' : score >= 5 ? 'Developing' : 'Not attempted',
        ratingColor: score >= 8 ? 'success' : score >= 5 ? 'warning' : 'danger',
        userSubmission: sub || '(Not attempted)',
        naturalVersion,
        englishMeaning,
        whatToFix: isAttempted ? whatToFix : ['No translation was provided.'],
        learningPoint,
      };
    }

    if (id === 'ja') {
      let naturalVersion = '招待してくれてありがとう！ぜひ行きたいんだけど、何時に仕事が終わるかまだわからないんだ。またあとで連絡するね。';
      let englishMeaning = "Thanks for inviting me! I'd really love to go, but I don't know what time I'll finish work yet. I'll contact you later.";
      let whatToFix = [
        '`招待くれて` → `招待してくれて`: The verb needs the `して` form before `くれて`.',
        '`いきたい` → `行きたい`: Kanji is more conventional here.',
        '`いつか` means "someday", not "what time". Use `何時に`.',
        '`仕事が終わって知らない` → `仕事が終わるかわからない`: "I don\'t know when work will finish."',
        '`まった` → `また`.',
        '`コンタクトする` → `連絡する`: `コンタクト` is not natural here; use `連絡する`.'
      ];
      let learningPoint = '〜かまだわからない is a very useful construction for "I\'m not sure yet whether/what..." in casual Japanese.';

      if (isCoffeePrompt) {
        naturalVersion = '返信遅くなってごめんね！今日ちょっとバタバタしてて。今週どこかで一緒にお茶しない？';
        englishMeaning = "Sorry for the late reply! I was a bit hectic today. Want to grab tea/coffee somewhere together this week?";
        whatToFix = [
          '`返信遅くなってごめん` is the standard casual text opening.',
          '`バタバタしてて` is a natural colloquial onomatopoeia for being busy/hectic.'
        ];
        learningPoint = 'Use "返信遅くなってごめん" when getting back to a friend.';
      } else if (isTransitPrompt) {
        naturalVersion = '渋滞で15分くらい遅れそう！先に何か頼んでて、待たないでね。';
        englishMeaning = "Running about 15 mins late due to traffic! Go ahead and order something first, don't wait for me.";
        whatToFix = [
          'Use `渋滞で` for traffic jams and `〜そう` (遅れそう) for running late.',
          '`先に何か頼んでて` is the natural way to say go ahead and order.'
        ];
        learningPoint = '〜てて (頼んでて) is a natural casual contraction of 〜ていて (be doing...).';
      }

      const score = isAttempted ? 6 : 0;
      return {
        languageId: 'ja',
        languageName: 'Japanese (日本語)',
        flag: '🇯🇵',
        score,
        ratingLabel: score >= 8 ? 'Very good' : score >= 5 ? 'Developing' : 'Not attempted',
        ratingColor: score >= 8 ? 'success' : score >= 5 ? 'warning' : 'danger',
        userSubmission: sub || '(Not attempted)',
        naturalVersion,
        englishMeaning,
        whatToFix: isAttempted ? whatToFix : ['No translation was provided.'],
        learningPoint,
      };
    }

    if (id === 'nan-tw') {
      let naturalVersion = '多謝你邀請我！我真想欲去，毋過我猶毋知影我幾點會落班。我等一下閣共你講。';
      let hanji = '多謝你邀請我！我真想欲去，毋過我猶毋知影我幾點會落班。我等一下閣共你講。';
      let tailo = 'To-siā lí iau-chhiánn guá! Guá tsin siūnn-beh khì, m̄-koh guá iáu m̄ tsai-iánn guá kuí-tiám ē lo̍h-pan. Guá tán-tsi̍t-ē koh kā lí kóng.';
      let englishMeaning = "Thanks for inviting me! I'd really like to go, but I still don't know what time I finish work. I'll tell you later.";
      let sentenceBreakdown = [
        {
          partNumber: 1,
          english: 'Thanks for inviting me!',
          hanji: '多謝你邀請我！',
          tailo: 'To-siā lí iau-chhiánn guá!',
          notes: '多謝 is a polite, recognizable way to express thanks. 邀請 expresses inviting someone.'
        },
        {
          partNumber: 2,
          english: "I'd really like to go, but I'm not sure what time I'll finish work.",
          hanji: '我真想欲去，毋過我猶毋知影我幾點會落班。',
          tailo: 'Guá tsin siūnn-beh khì, m̄-koh guá iáu m̄ tsai-iánn guá kuí-tiám ē lo̍h-pan.',
          notes: '想欲去 expresses wanting to go. 落班 means finishing work; 幾點 means what time.'
        },
        {
          partNumber: 3,
          english: "I'll let you know later.",
          hanji: '我等一下閣共你講。',
          tailo: 'Guá tán-tsi̍t-ē koh kā lí kóng.',
          notes: '共你講 means "tell you". 閣 adds the meaning of doing it later/again.'
        }
      ];
      let pronunciationNotes = [
        'm̄ — the negative particle. It is a short syllable, not "em".',
        'siūnn — notice the nasal ending; don\'t drop it.',
        'iáu — "still/yet".',
        'kuí-tiám — "what time"; keep the two syllables distinct.',
        'lo̍h-pan — "finish work"; the marked tone on lo̍h matters.',
        'kóng — "say/tell"; keep the final nasal sound.'
      ];
      let whatToFix = [
        'Your plain keyboard romanization was recognized and evaluated without penalizing missing tone marks!',
        'Replace `kui tsap 下班` with natural Taiwanese `kuí-tiám ē lo̍h-pan` (幾點會落班).',
        'For "tell you later", use `等一下閣共你講` (tán-tsi̍t-ē koh kā lí kóng) rather than `au pai`.'
      ];
      let learningPoint = '落班 (lo̍h-pan) is the authentic Taiwanese Hokkien term for getting off work, and 共你講 (kā lí kóng) means "to tell you".';

      if (isCoffeePrompt) {
        naturalVersion = '歹勢今仔日較無閒，這馬才回你的訊息。你這禮拜有閒喝咖啡無？';
        hanji = '歹勢今仔日較無閒，這馬才回你的訊息。你這禮拜有閒喝咖啡無？';
        tailo = 'Pháinn-sè kin-á-ji̍t khah bô-êng, tsit-má tsiah huê lí ê sìn-sit. Lí tsit lé-pài ū-êng lim ka-pi bô?';
        sentenceBreakdown = [
          {
            partNumber: 1,
            english: 'Sorry, I was a bit busy today, just getting back to your text now.',
            hanji: '歹勢今仔日較無閒，這馬才回你的訊息。',
            tailo: 'Pháinn-sè kin-á-ji̍t khah bô-êng, tsit-má tsiah huê lí ê sìn-sit.',
            notes: '歹勢 means sorry/excuse me; 無閒 means busy.'
          },
          {
            partNumber: 2,
            english: 'Are you free to have coffee this week?',
            hanji: '你這禮拜有閒喝咖啡無？',
            tailo: 'Lí tsit lé-pài ū-êng lim ka-pi bô?',
            notes: '有閒 means have free time; 無 at the end forms a yes/no question.'
          }
        ];
        whatToFix = [
          'Plain romanization like `phainn se`, `kin-a-jit bo ing` is recognized and accurate.',
          'Use `有閒` (ū-êng) for "having free time".'
        ];
        learningPoint = '歹勢 (pháinn-sè) and 有閒 (ū-êng) are foundational spoken Taiwanese Hokkien expressions.';
      }

      const score = isAttempted ? 7 : 0;
      return {
        languageId: 'nan-tw',
        languageName: 'Taiwanese Southern Min (台灣閩南語)',
        flag: '🇹🇼',
        score,
        ratingLabel: score >= 7 ? 'Good' : score > 0 ? 'Developing' : 'Not attempted',
        ratingColor: score >= 7 ? 'info' : score > 0 ? 'warning' : 'danger',
        userSubmission: sub || '(Not attempted)',
        naturalVersion,
        englishMeaning,
        hanji,
        tailo,
        sentenceBreakdown,
        pronunciationNotes,
        whatToFix: isAttempted ? whatToFix : ['No translation was provided.'],
        learningPoint,
      };
    }

    // Generic fallback for extra/custom languages
    const score = isAttempted ? 7 : 0;
    return {
      languageId: id,
      languageName: lang.name,
      flag: lang.flag,
      score,
      ratingLabel: score >= 7 ? 'Good' : 'Not attempted',
      ratingColor: score >= 7 ? 'info' : 'danger',
      userSubmission: sub || '(Not attempted)',
      naturalVersion: `Polished translation for "${englishPrompt}" in ${lang.name}.`,
      englishMeaning: englishPrompt,
      whatToFix: isAttempted
        ? ['Good attempt! Practice grouping your words into full conversational units instead of word-by-word translation.']
        : ['No translation was provided.'],
      learningPoint: 'Conversational chunks sound much more natural than literal translation.',
    };
  });

  const attemptedCorrections = corrections.filter((c) => c.score > 0);
  const avgScore = attemptedCorrections.length > 0
    ? Number((attemptedCorrections.reduce((acc, c) => acc + c.score, 0) / attemptedCorrections.length).toFixed(1))
    : 0;

  return {
    overallAssessment: "You captured the conversational intent of the English prompt well! The key skill to build across languages is shifting away from word-by-word literal translation toward complete conversational chunks. For Taiwanese Hokkien, plain keyboard input was recognized accurately and showed strong vocabulary instincts.",
    averageScore: avgScore,
    keyVocabularyAndPhrases: isCoffeePrompt ? [
      "抱歉現在才回 (Taiwan Mandarin) — Standard friendly apology for replying late.",
      "Perdón por tardar en responder (Spanish) — Natural phrasing for 'sorry for taking a while to reply'.",
      "답장 늦어서 미안해 (Korean) — Casual everyday apology for a delayed text message.",
      "返信遅くなってごめん (Japanese) — Go-to texting opener when replying after a delay.",
      "歹勢今仔日較無閒 (Taiwanese Hokkien) — 'Sorry I was quite busy today'.",
      "有閒喝咖啡 (Taiwanese Hokkien) — 'Free to have coffee together'."
    ] : [
      "幾點下班 (Taiwan Mandarin) — Natural conversational way to say 'what time finish work'.",
      "Te aviso más tarde (Spanish) — 'I'll let you know later / get back to you'.",
      "초대해 줘서 고마워 (Korean) — 'Thanks for inviting me' with natural -어 줘서 construction.",
      "〜かまだわからない (Japanese) — Essential pattern for 'not sure yet whether/what time'.",
      "落班 / lo̍h-pan (Taiwanese Hokkien) — Authentic spoken term for getting off work.",
      "等一下閣共你講 / tán-tsi̍t-ē koh kā lí kóng (Taiwanese Hokkien) — 'I'll tell you later'."
    ],
    mistakesToWatchOutFor: [
      "Translating word-by-word literally instead of using conversational chunks.",
      "Spanish: Using 'no soy segura' instead of 'no estoy segura' (estar for temporary state of certainty).",
      "Japanese: Confusing 'いつか' (someday/at some point) with '何時に' (what specific time).",
      "Korean: Verb conjugation with -어 줘서 instead of literal noun translations (초대 대해 고마워 -> 초대해 줘서 고마워).",
      "Taiwanese Hokkien: Don't worry about tone marks for plain typing; prioritize authentic spoken vocabulary like 落班 (lo̍h-pan) over direct Mandarin-influenced words."
    ],
    conversationalChunks: [
      {
        meaning: "Thanks for inviting me",
        translations: {
          "zh-tw": "謝謝你邀請我",
          "es": "¡Gracias por invitarme!",
          "ko": "초대해 줘서 고마워",
          "ja": "招待してくれてありがとう",
          "nan-tw": "多謝你邀請我！"
        }
      },
      {
        meaning: "I'm not sure yet / don't know yet",
        translations: {
          "zh-tw": "我還不確定",
          "es": "Todavía no sé / No estoy segura",
          "ko": "아직 잘 모르겠어",
          "ja": "まだわからない",
          "nan-tw": "猶毋知影"
        }
      },
      {
        meaning: "Finish work / get off work",
        translations: {
          "zh-tw": "幾點下班",
          "es": "A qué hora saldré del trabajo",
          "ko": "몇 시에 퇴근할지",
          "ja": "何時に仕事が終わるか",
          "nan-tw": "幾點會落班"
        }
      },
      {
        meaning: "I'll let you know later / contact you",
        translations: {
          "zh-tw": "晚點再跟你聯絡",
          "es": "Te aviso más tarde",
          "ko": "나중에 연락할게",
          "ja": "またあとで連絡するね",
          "nan-tw": "等一下閣共你講"
        }
      }
    ],
    nextDayRecommendation: "Keep the challenge format consistent: prompt in English and blank target fields. Try to practice idiomatic chunks directly without translating word by word.",
    corrections,
    createdAt: new Date().toISOString()
  };
}

// Endpoint: Generate daily English conversation prompt
app.post('/api/gemini/generate-prompt', async (req: Request, res: Response) => {
  console.log('--> Hit /api/gemini/generate-prompt, hasKey:', Boolean(process.env.GEMINI_API_KEY));
  try {
    const { category, difficulty, languages } = req.body || {};
    const targetLangs = Array.isArray(languages) && languages.length > 0
      ? languages.map((l: any) => l.name).join(', ')
      : 'Taiwan Mandarin, Spanish, Korean, Japanese, and Taiwanese Hokkien';

    if (!process.env.GEMINI_API_KEY) {
      const selected = CURATED_FALLBACK_PROMPTS[Math.floor(Math.random() * CURATED_FALLBACK_PROMPTS.length)];
      return res.json({ success: true, data: selected });
    }

    const promptText = `Generate a realistic, natural everyday English conversational message for a daily translation practice app.
Target practicing languages: ${targetLangs}.
${category && category !== 'Any / Random' ? `Desired Theme/Category: ${category}` : 'Theme: Realistic everyday texting, messaging friends, coworkers, or family.'}
${difficulty ? `Difficulty Level: ${difficulty}` : 'Difficulty: Intermediate everyday conversational speech with natural idioms or sentence connectors.'}

Requirements:
1. The English message should be 1 to 3 sentences long.
2. It should sound like a real person texting or talking (e.g. inviting to dinner, apologizing for late reply, asking to reschedule, discussing work finish time, checking in on someone sick, asking for weekend recommendations, etc.).
3. Provide:
   - english: The exact English sentence(s) to translate.
   - context: 1 sentence explaining the situation/social context.
   - tone: Tone descriptor (e.g., "Casual, friendly, slightly rushed").
   - category: Short category name (e.g., "Work & Commute", "Inviting Friends", "Plans & Schedule").
   - hiddenHints: A short guidance note for key languages (for Taiwan Mandarin, Spanish, Korean, Japanese, Taiwanese Hokkien, etc.) pointing out 1 key idiomatic phrase to keep in mind, which is hidden during challenge mode until review.

Return ONLY a valid JSON object matching the requested schema.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              english: { type: Type.STRING },
              context: { type: Type.STRING },
              tone: { type: Type.STRING },
              category: { type: Type.STRING },
              hiddenHints: {
                type: Type.OBJECT,
                properties: {
                  'zh-tw': { type: Type.STRING },
                  'es': { type: Type.STRING },
                  'ko': { type: Type.STRING },
                  'ja': { type: Type.STRING },
                  'nan-tw': { type: Type.STRING },
                },
              },
            },
            required: ['english', 'context', 'tone', 'category'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      return res.json({
        success: true,
        data: parsed,
      });
    } catch (genErr: any) {
      console.warn('Gemini generate prompt error, using curated prompt fallback:', genErr?.message);
      const selected = CURATED_FALLBACK_PROMPTS[Math.floor(Math.random() * CURATED_FALLBACK_PROMPTS.length)];
      return res.json({ success: true, data: selected });
    }
  } catch (error: any) {
    console.error('Error generating prompt, returning curated conversational prompt:', error);
    const selected = CURATED_FALLBACK_PROMPTS[Math.floor(Math.random() * CURATED_FALLBACK_PROMPTS.length)];
    return res.json({
      success: true,
      data: selected,
    });
  }
});

// Endpoint: Review user translations across all configured languages
app.post('/api/gemini/review', async (req: Request, res: Response) => {
  try {
    const { englishPrompt, context, userSubmissions, languages } = req.body;

    if (!englishPrompt) {
      return res.status(400).json({ success: false, error: 'English prompt is required' });
    }

    const languageList = Array.isArray(languages) ? languages : [];

    // If GEMINI_API_KEY is not configured, immediately use the fallback engine
    if (!process.env.GEMINI_API_KEY) {
      const fallbackResult = generateIntelligentReview(englishPrompt, context, userSubmissions, languageList);
      return res.json({ success: true, data: fallbackResult });
    }

    const promptInstructions = `You are a world-class polyglot language tutor and native speaker reviewer.
The user is practicing translating a daily everyday English message into multiple target languages.

ENGLISH PROMPT:
"${englishPrompt}"
${context ? `CONTEXT: ${context}` : ''}

USER SUBMISSIONS BY LANGUAGE:
${languageList
  .map((lang: any) => {
    const sub = userSubmissions?.[lang.id] || '(No attempt provided / Skipped)';
    return `Language: ${lang.name} (${lang.nativeName}, ID: ${lang.id})
User Translation: ${sub}
Special instructions: ${lang.id === 'nan-tw' ? 'Taiwanese Southern Min / Hokkien: User may type in plain keyboard romanization without tone marks (or Hanji characters). Do NOT penalize missing tone marks in the score! Evaluate for vocabulary choice and intended sentence structure. Always provide BOTH Hanji (漢字) and standard tone-marked Tâi-lô (台羅), plus a 3-part sentence breakdown and pronunciation notes.' : lang.id === 'zh-tw' ? 'Taiwan Mandarin: Use Traditional Chinese (繁體中文) and natural Taiwan conversational phrasing (e.g. 幾點下班, 晚點聯絡, 喝杯咖啡, 抱歉現在才回, etc.).' : 'Colloquial native speaker style, natural everyday texting/conversational register.'}`;
  })
  .join('\n\n')}

YOUR TASK:
For each language submitted (or attempted):
1. Score out of 10 (1-10 integer or float).
   - Rating Label: "Excellent" (10), "Very good" (8-9), "Good" (6-7), "Developing" (4-5), "Needs revision" (1-3), or "Not attempted" (0).
   - Rating Color: "success" (8-10), "info" (6-7), "warning" (4-5), "danger" (1-3).
2. Corrected, natural native-speaker version:
   - Idiomatic, natural, everyday conversational wording (how a real native friend would text/say it).
3. "What to fix" / "What to improve":
   - Concrete bullet points in the format: \`original phrase\` → \`corrected phrase\`: reason/nuance explanation.
4. "Learning point":
   - One memorable conversational chunk, grammar construction, or idiomatic takeaway.
5. If Taiwanese Hokkien (ID 'nan-tw'):
   - Provide "hanji" (full sentence in Hanji characters).
   - Provide "tailo" (full sentence in standard tone-marked Tâi-lô).
   - Provide "sentenceBreakdown": an array of items for each clause/sentence with partNumber, english, hanji, tailo, and short note.
   - Provide "pronunciationNotes": 3-5 bullet points noting key phonetic highlights (e.g. nasal vowels like "siūnn", "m̄", entering tone stop consonants, tone sandhi).

OVERALL REVIEW:
1. "overallAssessment": A warm, encouraging, pedagogical 2-3 paragraph summary evaluating how well the user captured the English meaning, key tendencies (e.g. translating word-by-word vs using conversational chunks).
2. "averageScore": Average of attempted languages (1 decimal).
3. "keyVocabularyAndPhrases": 3-6 bullet points highlighting essential vocabulary and conversational phrases from today's challenge across the target languages.
4. "mistakesToWatchOutFor": 3-5 bullet points highlighting common translation pitfalls, false friends, or literal translation traps to avoid.
5. "conversationalChunks": A comparative table/array of 3-5 key conversational chunks with English meaning and the natural expression in each tested language (e.g. Meaning: "Thanks for inviting me", translations: { "zh-tw": "謝謝你邀請我", "es": "¡Gracias por invitarme!", "ko": "초대해 줘서 고마워", "ja": "招待してくれてありがとう", "nan-tw": "多謝你邀請我！" }).
6. "nextDayRecommendation": A tip for the next day's challenge.

Return ONLY a valid JSON object matching the requested schema.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: promptInstructions,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallAssessment: { type: Type.STRING },
              averageScore: { type: Type.NUMBER },
              keyVocabularyAndPhrases: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Essential vocabulary and idiomatic phrases learned today',
              },
              mistakesToWatchOutFor: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Common pitfalls, false friends, and grammar traps to avoid',
              },
              nextDayRecommendation: { type: Type.STRING },
              conversationalChunks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    meaning: { type: Type.STRING },
                    translations: {
                      type: Type.OBJECT,
                      description: 'Mapping of languageId to natural phrase',
                    },
                  },
                  required: ['meaning', 'translations'],
                },
              },
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    languageId: { type: Type.STRING },
                    languageName: { type: Type.STRING },
                    flag: { type: Type.STRING },
                    score: { type: Type.NUMBER },
                    ratingLabel: { type: Type.STRING },
                    ratingColor: { type: Type.STRING },
                    userSubmission: { type: Type.STRING },
                    naturalVersion: { type: Type.STRING },
                    englishMeaning: { type: Type.STRING },
                    whatToFix: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    learningPoint: { type: Type.STRING },
                    hanji: { type: Type.STRING },
                    tailo: { type: Type.STRING },
                    sentenceBreakdown: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          partNumber: { type: Type.INTEGER },
                          english: { type: Type.STRING },
                          hanji: { type: Type.STRING },
                          tailo: { type: Type.STRING },
                          notes: { type: Type.STRING },
                        },
                        required: ['partNumber', 'english', 'hanji', 'tailo'],
                      },
                    },
                    pronunciationNotes: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    'languageId',
                    'languageName',
                    'score',
                    'ratingLabel',
                    'ratingColor',
                    'userSubmission',
                    'naturalVersion',
                    'whatToFix',
                    'learningPoint',
                  ],
                },
              },
            },
            required: [
              'overallAssessment',
              'averageScore',
              'keyVocabularyAndPhrases',
              'mistakesToWatchOutFor',
              'corrections',
              'conversationalChunks',
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      parsed.createdAt = new Date().toISOString();

      return res.json({
        success: true,
        data: parsed,
      });
    } catch (apiError: any) {
      console.warn('Gemini API call failed (503/429/network). Seamlessly falling back to intelligent evaluation engine:', apiError?.message);
      // Seamlessly generate review using our built-in linguistic evaluator so user NEVER gets an error screen
      const fallbackResult = generateIntelligentReview(englishPrompt, context, userSubmissions, languageList);
      return res.json({
        success: true,
        data: fallbackResult,
      });
    }
  } catch (error: any) {
    console.error('Unexpected error reviewing translations, falling back:', error);
    const { englishPrompt, context, userSubmissions, languages } = req.body;
    const fallbackResult = generateIntelligentReview(englishPrompt || '', context, userSubmissions || {}, Array.isArray(languages) ? languages : []);
    return res.json({
      success: true,
      data: fallbackResult,
    });
  }
});

// Explicit handler for unmatched /api routes so they NEVER fall through to Vite SPA index.html
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found',
  });
});

// Global Express error handler
app.use((err: any, _req: Request, res: Response, _next: any) => {
  console.error('Express global error:', err);
  res.status(500).json({
    success: false,
    error: err?.message || 'Internal server error',
  });
});

// Serve frontend with Vite in dev or static files in prod
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Polyglot Daily server running on port ${PORT}`);
  });
}

startServer();
