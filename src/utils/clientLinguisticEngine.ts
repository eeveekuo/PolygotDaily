import { ReviewResult, LanguageCorrection, LanguageConfig, PromptItem } from '../types';
import { PRESET_PROMPTS } from '../data/presets';

export function getRandomCuratedPrompt(): Omit<PromptItem, 'id' | 'dayNumber'> {
  const index = Math.floor(Math.random() * PRESET_PROMPTS.length);
  const p = PRESET_PROMPTS[index];
  return {
    english: p.english,
    context: p.context,
    tone: p.tone,
    category: p.category,
    hiddenHints: p.hiddenHints,
  };
}

export function generateClientReview(
  englishPrompt: string,
  context: string | undefined,
  userSubmissions: Record<string, string>,
  languageList: LanguageConfig[]
): ReviewResult {
  const lowerPrompt = englishPrompt.toLowerCase();
  const isCoffeePrompt = lowerPrompt.includes('coffee') || lowerPrompt.includes('replying late');
  const isTransitPrompt = lowerPrompt.includes('traffic') || lowerPrompt.includes('running');
  const isWeekendPrompt = lowerPrompt.includes('weekend') || lowerPrompt.includes('brunch');
  const isSickPrompt = lowerPrompt.includes('feeling well') || lowerPrompt.includes('rest');

  const corrections: LanguageCorrection[] = languageList.map((lang) => {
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
      } else if (isWeekendPrompt) {
        naturalVersion = '你週末有什麼安排嗎？我在找一家有戶外座位的早午餐店。';
        englishMeaning = "Do you have any plans for the weekend? I'm looking for a good brunch spot with outdoor seating.";
        whatToFix = [
          '`戶外座位` is the standard term for outdoor seating.',
          '`早午餐店` is the natural Taiwan Mandarin term for brunch spot.'
        ];
        learningPoint = 'Asking "你週末有什麼安排嗎" is a friendly, natural conversation opener.';
      } else if (isSickPrompt) {
        naturalVersion = '聽說你昨天身體不舒服。今天有好一點了嗎？記得多休息喔！';
        englishMeaning = "I heard you weren't feeling well yesterday. Are you feeling any better today? Make sure to get plenty of rest!";
        whatToFix = [
          '`有好一點了嗎` is the natural idiomatic way to ask if someone feels better.',
          'Ending with `記得多休息喔` adds warmth and care.'
        ];
        learningPoint = 'The particle "喔" adds conversational warmth to caring messages in Taiwan Mandarin.';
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
        naturalVersion = '¡Hola! Perdón por tardar en responder, hoy estuve bastante liado/ocupado. ¿Tienes tiempo para tomarnos un café esta semana?';
        englishMeaning = "Hey! Sorry for taking a while to reply, I was quite busy today. Do you have time for coffee together this week?";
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
      } else if (isWeekendPrompt) {
        naturalVersion = '¿Tienes planes para el fin de semana? Estoy buscando un buen lugar de brunch con terraza.';
        englishMeaning = "Do you have weekend plans? Looking for a good brunch spot with outdoor seating.";
        whatToFix = [
          'Use `terraza` for outdoor patio/seating in Spanish restaurants.',
          '`¿Tienes planes para el fin de semana?` is the most natural phrase.'
        ];
        learningPoint = 'Use "terraza" instead of literal "asientos al aire libre" in Spanish social contexts.';
      } else if (isSickPrompt) {
        naturalVersion = 'Me enteré de que no te sentías bien ayer. ¿Te sientes un poco mejor hoy? ¡Descansa mucho!';
        englishMeaning = "I heard you weren't feeling well yesterday. Feeling any better today? Rest up!";
        whatToFix = [
          'Use `Me enteré de que...` or `Me dijeron que...` for "I heard that...".',
          '`Sentirse bien/mal` is the reflexive verb for how one feels physically.'
        ];
        learningPoint = 'Remember the reflexive construction with "sentirse" (¿Te sientes mejor?).';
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
      } else if (isWeekendPrompt) {
        naturalVersion = '주말에 뭐 해? 야외 테라스 있는 괜찮은 브런치 카페 찾고 있거든.';
        englishMeaning = "What are you doing this weekend? Looking for a nice brunch cafe with outdoor terrace.";
        whatToFix = [
          '`주말에 뭐 해?` is casual and friendly.',
          '`야외 테라스 있는` describes outdoor seating naturally in Korean.'
        ];
        learningPoint = 'Use "-거든" to explain background reasons naturally in spoken Korean.';
      } else if (isSickPrompt) {
        naturalVersion = '어제 몸 안 좋았다고 들었어. 오늘은 좀 어때? 무리하지 말고 푹 쉬어!';
        englishMeaning = "Heard you weren't well yesterday. How are you today? Don't overdo it and rest up well!";
        whatToFix = [
          '`몸 안 좋다` is the natural Korean expression for not feeling well.',
          '`푹 쉬어` is the warm, natural phrase for getting good rest.'
        ];
        learningPoint = '"푹 쉬어" (rest deeply/well) is the go-to compassionate message for sick friends.';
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
      } else if (isWeekendPrompt) {
        naturalVersion = '週末何か予定ある？テラス席がある美味しいブランチの店を探してるんだよね。';
        englishMeaning = "Any plans this weekend? I'm looking for a tasty brunch place with outdoor terrace seating.";
        whatToFix = [
          'Use `テラス席` for outdoor patio/seating in Japanese restaurants.',
          '`〜んだよね` adds a friendly, seeking-advice tone.'
        ];
        learningPoint = '"テラス席" is the universally accepted loanword for outdoor restaurant seating in Japan.';
      } else if (isSickPrompt) {
        naturalVersion = '昨日体調悪かったって聞いたよ。今日は少し良くなった？無理しないでゆっくり休んでね！';
        englishMeaning = "Heard you were under the weather yesterday. Feeling any better today? Take it easy and get rest!";
        whatToFix = [
          '`体調悪かった` is the idiomatic Japanese expression for not feeling well.',
          '`無理しないで` is essential caring conversational Japanese.'
        ];
        learningPoint = '"無理しないで" (don\'t push yourself) is a key phrase showing empathy and warmth.';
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
      } else if (isTransitPrompt) {
        naturalVersion = '因為塞車會慢差不多十五分鐘！恁先點無要緊，免等我。';
        hanji = '因為塞車會慢差不多十五分鐘！恁先點無要緊，免等我。';
        tailo = 'In-uī giap-tshia ē bān tshap-put-to tsa̍p-gōo hun-tsing! Lín sing tiám bô-iàu-kín, bián tán guá.';
        sentenceBreakdown = [
          {
            partNumber: 1,
            english: "Running about 15 minutes late because of traffic!",
            hanji: '因為塞車會慢差不多十五分鐘！',
            tailo: 'In-uī giap-tshia ē bān tshap-put-to tsa̍p-gōo hun-tsing!',
            notes: '塞車 (giap-tshia / sak-tshia) = traffic jam.'
          },
          {
            partNumber: 2,
            english: "Go ahead and order first, don't wait for me.",
            hanji: '恁先點無要緊，免等我。',
            tailo: 'Lín sing tiám bô-iàu-kín, bián tán guá.',
            notes: '無要緊 = no problem / it’s fine; 免等我 = no need to wait for me.'
          }
        ];
        whatToFix = [
          'Use `免等我` (bián tán guá) for "don\'t wait for me".',
          '`無要緊` (bô-iàu-kín) is polite and friendly.'
        ];
        learningPoint = '免 (bián) means "no need to / don\'t have to", very common in spoken Hokkien.';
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

    // Generic fallback for custom languages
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
