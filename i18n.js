// 한국어(기본) / English
window.I18N = {
  ko: {
    appName: "펠리컨 캠퍼스 퀘스트", tagline: "Google AI Studio · Gemini로 만든 3D 자전거 오픈월드", apiKey: "API 키",
    board: "퀘스트 보드", boardSub: "퀘스트를 고르거나 Gemini에게 새 퀘스트를 만들어 달라고 하세요.",
    free: "🚲 자유 주행", freeSub: "캠퍼스 곳곳의 깃털 15개를 찾아보세요",
    genTitle: "✨ AI 퀘스트 만들기", genPh: "예: 비 오는 날 동아리 축제 준비", gen: "생성", genning: "Gemini가 퀘스트를 쓰는 중…",
    sample: "샘플", ai: "AI 생성", steps: "단계", best: "최고 기록",
    chatTitle: "🦩 가이드 펠리에게 묻기", chatPh: "예: 도서관은 어디야?", ask: "묻기",
    hello: "안녕! 난 펠리컨 베이 대학교 안내 펠리컨, 펠리야. 퀘스트를 고르면 길을 알려 줄게.",
    play: "시작", close: "닫기", menu: "☰ 퀘스트", restart: "다시 하기", next: "보드로",
    time: "시간", speed: "속도", items: "수집", dist: "거리",
    controls: "W/↑ 페달 · S/↓ 브레이크 · A/D 핸들 · Shift 부스트 · Space 벨 · M 보드",
    freeTitle: "자유 주행", freeGoal: "깃털 모으기", freeDone: "깃털 15개를 모두 찾았어요!",
    goTo: "이동", collect: "모으기",
    doneTitle: "퀘스트 완료!", review: "펠리의 한마디", reviewing: "펠리가 기록을 보는 중…",
    keyTitle: "Gemini API 키 설정", keyHelp: "Google AI Studio(aistudio.google.com) → Get API key에서 무료로 발급받을 수 있습니다. 키 없이도 게임과 샘플 퀘스트는 모두 플레이할 수 있어요.",
    model: "모델", cancel: "취소", save: "저장", saved: "저장되었습니다",
    needKey: "AI 기능은 Gemini API 키가 필요해요 (?demo 로 미리 만든 결과 체험 가능)",
    demoNote: "데모 모드: AI 응답은 미리 만들어 둔 예시입니다", fail: "실패",
    foot: "가상의 캠퍼스입니다. API 키와 기록은 이 브라우저(localStorage)에만 저장되며 Google Gemini API 외 어디에도 전송되지 않습니다.",
    loading: "캠퍼스를 짓는 중…", webglFail: "이 브라우저에서 WebGL을 사용할 수 없습니다.",
    lm: { gate: "정문", plaza: "시계탑 광장", library: "중앙도서관", science: "과학관", dorm: "기숙사", stadium: "펠리컨 스타디움", lake: "펠리컨 호수", cafe: "캠퍼스 카페" },
    lang: "Korean",
  },
  en: {
    appName: "Pelican Campus Quest", tagline: "A 3D bike open world built with Google AI Studio · Gemini", apiKey: "API Key",
    board: "Quest Board", boardSub: "Pick a quest or ask Gemini to write a new one.",
    free: "🚲 Free Ride", freeSub: "Find 15 feathers hidden around campus",
    genTitle: "✨ Generate a quest with AI", genPh: "e.g. Prepping the club fair on a rainy day", gen: "Create", genning: "Gemini is writing your quest…",
    sample: "Sample", ai: "AI", steps: "steps", best: "Best",
    chatTitle: "🦩 Ask Pelly the guide", chatPh: "e.g. Where is the library?", ask: "Ask",
    hello: "Hi! I'm Pelly, the guide pelican of Pelican Bay University. Pick a quest and I'll show you the way.",
    play: "Start", close: "Close", menu: "☰ Quests", restart: "Retry", next: "Board",
    time: "Time", speed: "Speed", items: "Items", dist: "Distance",
    controls: "W/↑ pedal · S/↓ brake · A/D steer · Shift boost · Space bell · M board",
    freeTitle: "Free Ride", freeGoal: "Collect feathers", freeDone: "You found all 15 feathers!",
    goTo: "Go to", collect: "Collect",
    doneTitle: "Quest complete!", review: "Pelly says", reviewing: "Pelly is looking at your run…",
    keyTitle: "Gemini API key", keyHelp: "Get a free key at Google AI Studio (aistudio.google.com) → Get API key. The game and sample quests are fully playable without a key.",
    model: "Model", cancel: "Cancel", save: "Save", saved: "Saved",
    needKey: "AI features need a Gemini API key (try ?demo for pre-made results)",
    demoNote: "Demo mode: AI replies are pre-made examples", fail: "Failed",
    foot: "A fictional campus. Your API key and records are stored only in this browser (localStorage) and sent nowhere except the Google Gemini API.",
    loading: "Building the campus…", webglFail: "WebGL is not available in this browser.",
    lm: { gate: "Main Gate", plaza: "Clock Tower Plaza", library: "Central Library", science: "Science Hall", dorm: "Dormitory", stadium: "Pelican Stadium", lake: "Pelican Lake", cafe: "Campus Café" },
    lang: "English",
  },
};

// 샘플 퀘스트 (Gemini가 생성한 결과 형식과 동일한 구조)
window.SAMPLE_QUESTS = {
  ko: [
    { id: "s1", title: "신입생 첫날 캠퍼스 투어", intro: "환영해요, 새내기! 오늘 하루 캠퍼스 핵심 장소를 자전거로 돌아보며 필요한 물건을 챙겨 봐요.",
      steps: [
        { landmark: "gate", item: "학생증 조각", emoji: "🪪", count: 3, line: "학생증 완성! 이제 어디든 들어갈 수 있어요." },
        { landmark: "library", item: "전공 서적", emoji: "📘", count: 4, line: "책은 무겁지만 자전거 바구니면 문제없죠." },
        { landmark: "cafe", item: "아메리카노 쿠폰", emoji: "☕", count: 3, line: "카페인 충전 완료. 오후 수업도 거뜬해요." },
        { landmark: "plaza", item: "동아리 전단지", emoji: "📜", count: 4, line: "시계탑 광장은 캠퍼스의 심장이에요. 투어 끝!" },
      ], outro: "첫날 미션 클리어! 이제 펠리컨 베이의 진짜 학생이에요." },
    { id: "s2", title: "호수의 펠리컨 구출 작전", intro: "호수의 펠리컨들이 아침 먹이를 잃어버렸대요. 캠퍼스에 흩어진 물고기를 모아 돌려주세요!",
      steps: [
        { landmark: "science", item: "실험실 물고기", emoji: "🐟", count: 4, line: "과학관 수조에서 탈출한 물고기였군요!" },
        { landmark: "stadium", item: "응원단 물고기 풍선", emoji: "🎈", count: 3, line: "풍선도 펠리컨들이 좋아할 거예요." },
        { landmark: "lake", item: "황금 물고기", emoji: "🐠", count: 5, line: "끼룩! 펠리컨들이 고맙다고 날갯짓을 해요." },
      ], outro: "펠리컨 친구들이 배부르게 아침을 먹었어요. 진정한 캠퍼스 히어로!" },
    { id: "s3", title: "기숙사 축제 준비 대작전", intro: "오늘 밤은 기숙사 축제! 해 지기 전에 준비물을 모두 모아야 해요.",
      steps: [
        { landmark: "dorm", item: "꼬마전구", emoji: "💡", count: 4, line: "조명 준비 완료. 반짝반짝!" },
        { landmark: "stadium", item: "스피커", emoji: "🔊", count: 3, line: "스타디움 방송반이 스피커를 빌려줬어요." },
        { landmark: "cafe", item: "간식 상자", emoji: "🍩", count: 4, line: "간식은 축제의 핵심이죠." },
        { landmark: "dorm", item: "초대장", emoji: "💌", count: 3, line: "초대장까지 완성! 이제 파티만 남았어요." },
      ], outro: "축제 준비 끝! 오늘 밤 기숙사가 들썩이겠는데요?" },
  ],
  en: [
    { id: "s1", title: "Freshman Day Campus Tour", intro: "Welcome, freshman! Ride around the key spots on campus and pick up what you need for your first day.",
      steps: [
        { landmark: "gate", item: "ID card pieces", emoji: "🪪", count: 3, line: "ID card complete! Every door is open to you now." },
        { landmark: "library", item: "Textbooks", emoji: "📘", count: 4, line: "Books are heavy, but that's what the bike basket is for." },
        { landmark: "cafe", item: "Coffee coupons", emoji: "☕", count: 3, line: "Caffeine loaded. Afternoon classes, bring it on." },
        { landmark: "plaza", item: "Club flyers", emoji: "📜", count: 4, line: "The Clock Tower Plaza is the heart of campus. Tour done!" },
      ], outro: "Day one cleared! You're a true Pelican Bay student now." },
    { id: "s2", title: "Pelican Lake Rescue", intro: "The lake pelicans lost their breakfast. Collect the fish scattered across campus and bring them back!",
      steps: [
        { landmark: "science", item: "Lab fish", emoji: "🐟", count: 4, line: "So these escaped from the Science Hall tank!" },
        { landmark: "stadium", item: "Cheer-squad fish balloons", emoji: "🎈", count: 3, line: "The pelicans will love the balloons too." },
        { landmark: "lake", item: "Golden fish", emoji: "🐠", count: 5, line: "Squawk! The pelicans flap their wings in thanks." },
      ], outro: "The pelicans had a full breakfast. A true campus hero!" },
    { id: "s3", title: "Dorm Festival Prep", intro: "Tonight is the dorm festival! Gather every supply before sunset.",
      steps: [
        { landmark: "dorm", item: "Fairy lights", emoji: "💡", count: 4, line: "Lighting ready. Sparkle!" },
        { landmark: "stadium", item: "Speakers", emoji: "🔊", count: 3, line: "The stadium radio club lent us speakers." },
        { landmark: "cafe", item: "Snack boxes", emoji: "🍩", count: 4, line: "Snacks are the core of any festival." },
        { landmark: "dorm", item: "Invitations", emoji: "💌", count: 3, line: "Invitations done! Only the party is left." },
      ], outro: "Festival prep complete! The dorm is going to rock tonight." },
  ],
};

// ?demo 모드에서 'AI 퀘스트 만들기'가 돌려주는 사전 생성 결과
window.DEMO_GEN = {
  ko: { title: "비 오는 날 동아리 축제 준비", intro: "갑자기 비 소식이! 동아리 축제가 시작되기 전에 우산과 천막 재료를 모아 주세요.",
    steps: [
      { landmark: "library", item: "우산", emoji: "☂️", count: 4, line: "도서관 분실물 함에 우산이 이렇게 많았다니!" },
      { landmark: "science", item: "방수 테이프", emoji: "🧻", count: 3, line: "과학관 공작실에서 테이프를 넉넉히 챙겼어요." },
      { landmark: "plaza", item: "천막 기둥", emoji: "⛺", count: 4, line: "시계탑 광장에 천막이 하나둘 세워져요." },
    ], outro: "비가 와도 축제는 계속된다! 모두가 당신 덕분이에요." },
  en: { title: "Rainy-Day Club Fair Prep", intro: "Rain is coming! Gather umbrellas and tent supplies before the club fair starts.",
    steps: [
      { landmark: "library", item: "Umbrellas", emoji: "☂️", count: 4, line: "Who knew the library lost-and-found had so many umbrellas!" },
      { landmark: "science", item: "Waterproof tape", emoji: "🧻", count: 3, line: "Plenty of tape from the Science Hall workshop." },
      { landmark: "plaza", item: "Tent poles", emoji: "⛺", count: 4, line: "Tents are going up around the Clock Tower Plaza." },
    ], outro: "Rain or shine, the fair goes on — all thanks to you." },
};
