# 🚲 펠리컨 캠퍼스 퀘스트 (Pelican Campus Quest)

> **Google AI Studio · Gemini API**와 **Three.js**로 만든 무료 3D 자전거 오픈월드 웹게임
> 가상의 대학 캠퍼스 「펠리컨 베이 대학교」를 자전거로 누비며 수집 퀘스트를 깨고, Gemini에게 원하는 주제로 새 퀘스트를 만들어 달라고 할 수 있습니다.

**🔗 바로 플레이:** https://djai32521.github.io/Pelican_Campus_Quest/
**🧪 데모 모드(API 키 없이 AI 기능 체험):** https://djai32521.github.io/Pelican_Campus_Quest/?demo

![펠리컨 캠퍼스 퀘스트 화면](docs/demo_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 🚲 3D 자전거 주행 | 페달·브레이크·핸들·부스트, 기울기(lean)·바퀴 회전·충돌 처리, 뒤따라오는 3인칭 카메라 |
| 🗺️ 오픈월드 캠퍼스 | 정문·시계탑 광장·도서관·과학관·기숙사·스타디움·호수·카페 8개 랜드마크, 나무 170그루, 날아다니는 펠리컨 |
| 📜 수집 퀘스트 | 단계별로 랜드마크에 가서 아이템 모으기, 방향 화살표·회전 미니맵·진행 바, 최고 기록 저장 |
| ✨ AI 퀘스트 생성 | 주제를 입력하면 Gemini가 구조화 출력(JSON 스키마)으로 퀘스트·아이템·NPC 대사를 생성 |
| 🦩 가이드 펠리 | 내 위치와 현재 퀘스트를 아는 NPC 펠리컨에게 길을 묻는 대화 |
| 🏆 AI 라이딩 리뷰 | 완주 기록(시간·거리)을 보고 펠리가 한마디 + 라이딩 팁 |
| 🚴 자유 주행 | 캠퍼스 곳곳에 숨은 깃털 15개 찾기 |
| 📱 모바일 | 터치 버튼(◀ ▶ ⚡ ■ ▲), 반응형 HUD |
| 🌐 한국어 / English | 기본 한국어, 상단 버튼으로 전환 (`?lang=en`) |
| 🔒 개인정보 | 서버 없음. API 키와 기록은 브라우저 localStorage에만 저장 |

API 키가 없어도 게임과 샘플 퀘스트 3개, 자유 주행은 모두 플레이할 수 있습니다. `?demo`를 붙이면 AI 퀘스트 생성·가이드 대화도 미리 만들어 둔 결과로 체험할 수 있습니다.

## 조작법

| 키보드 | 모바일 | 동작 |
|---|---|---|
| W / ↑ | ▲ | 페달(가속) |
| S / ↓ | ■ | 브레이크 · 후진 |
| A D / ← → | ◀ ▶ | 핸들 |
| Shift | ⚡ | 부스트 |
| Space | – | 자전거 벨 |
| M | ☰ 퀘스트 | 퀘스트 보드 열기/닫기 |

## 사용 방법

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key** → 무료 API 키를 발급합니다. (게임만 할 거면 생략 가능)
2. 앱 오른쪽 위 **API 키** 버튼을 눌러 키를 붙여넣고 저장합니다. (기본 모델: `gemini-2.5-flash`)
3. **퀘스트 보드**에서 샘플 퀘스트나 자유 주행을 고릅니다.
4. **AI 퀘스트 만들기**에 "비 오는 날 동아리 축제 준비"처럼 주제를 넣고 **생성**을 누르면 새 퀘스트가 목록에 추가됩니다.
5. 길을 모르면 **가이드 펠리에게 묻기**로 물어보세요.

## 핵심 코드 — 게임 데이터를 JSON 스키마로 생성

```js
const QUEST_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    intro: { type: "STRING" },
    steps: { type: "ARRAY", items: { type: "OBJECT", properties: {
      landmark: { type: "STRING", enum: ["gate","plaza","library","science","dorm","stadium","lake","cafe"] },
      item:  { type: "STRING" },
      emoji: { type: "STRING" },
      count: { type: "INTEGER", description: "3 to 6" },
      line:  { type: "STRING", description: "NPC line when the step is done" }
    }, required: ["landmark","item","emoji","count","line"] } },
    outro: { type: "STRING" }
  },
  required: ["title","intro","steps","outro"]
};
const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
  body: JSON.stringify({
    contents: [{ role: "user", parts: [{ text: `캠퍼스 자전거 수집 퀘스트를 설계하세요. 주제: ${theme}` }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema: QUEST_SCHEMA }
  })
});
```

`landmark`를 **enum**으로 고정했기 때문에 Gemini가 만든 퀘스트가 항상 게임 월드에 실제로 있는 장소만 가리킵니다. 게임은 각 단계의 `count`만큼 해당 랜드마크 주변 빈 땅에 아이템을 배치합니다.

## 로컬 실행

빌드 과정이 없는 순수 HTML/CSS/JS 앱입니다. ES 모듈을 쓰므로 `file://`이 아니라 로컬 서버로 여세요.

```bash
git clone https://github.com/djai32521/Pelican_Campus_Quest.git
cd Pelican_Campus_Quest
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조 + SEO 메타태그 + JSON-LD + three.js importmap(0.160.0 고정)
app.js       3D 캠퍼스·자전거·펠리컨, 물리/충돌, 퀘스트, 미니맵, Gemini 호출
i18n.js      한국어/영어 문구 + 샘플 퀘스트 + 데모용 AI 결과
styles.css   HUD·퀘스트 보드·터치 버튼 스타일 (반응형)
```

## 시리즈: Google AI Studio 앱 17선

10번째 앱입니다. 전체 목록과 해설은 블로그 시리즈에서 확인하세요. 다음 편은 **AI 굿즈 스토어**입니다.

## 라이선스

MIT · 「펠리컨 베이 대학교」와 모든 장소는 가상입니다.

---

### English

**Pelican Campus Quest** — a free 3D bike open-world browser game built with Three.js and the Gemini API (Google AI Studio). Ride around the fictional Pelican Bay University, complete collection quests, and ask Gemini to write brand-new quests (structured JSON output constrained to real in-game landmarks). Pelly the guide pelican answers directions and reviews your run. Korean by default, English via the top-right toggle (`?lang=en`). Fully playable without an API key; `?demo` shows pre-made AI results.
