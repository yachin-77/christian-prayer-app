require('dotenv').config({ path: require('path').join(__dirname, '.env'), override: true });
const express = require('express');
const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── 各風格補充說明（注入 prompt 中）──
const STYLE_GUIDANCE = {
  '一般基督徒': `
語感：溫暖真實，像一般弟兄姊妹在聚會中開口說的話。
句式特點：簡短呼求，多用「謝謝祢」「求祢」「讓我」。`,

  '個人靈修': `
語感：安靜親密，像在內室單獨與主交通。
句式特點：緩慢、默想式的節奏，多有等候與回應。`,

  '代禱聚會': `
語感：熱切有力，為具體需要一條一條帶到主面前。
特別要求：必須包含為聚會本身代求——聚會的帶領、每位分享的人、前來的弟兄姊妹、聖靈充滿。`,

  '晨興後禱告': `
語感：清新喜樂，從主話語得著滋養後的自然回應。
句式特點：先感謝主的話語，再把當天的需要帶到主面前。`,

  '召會生活': `
語感：有集體感，深深扎根在召會生活的實際裡。
必須使用的詞彙：裏面、生命、身體、建造、肢體、交通、供應、流出、享受、同在、元首、聯於身體、不單獨。
必須有「不是…乃是…」的轉折句式。`,

  '職事信息風格': `
語感：有屬靈眼光的深度，個人需要連結到神更大的旨意。
必須使用的詞彙：裏面、神的經綸、神的分賜、享受基督、基督作生命、生命長大、轉向主、讓主作主、召會建造、與主是一、天然反應、十字架、破碎。
必須有「不是…乃是…」的轉折句式，多次出現。`,
};

const DURATION_CONFIG = {
  '1分鐘': '約150-200字',
  '3分鐘': '約450-550字',
  '5分鐘': '約750-900字',
  '10分鐘': '約1500-1800字',
};

app.post('/api/generate-prayer', async (req, res) => {
  const { prayerRequest, duration, style } = req.body;

  if (!prayerRequest || !prayerRequest.trim()) {
    return res.status(400).json({ success: false, error: '請輸入代禱事項' });
  }

  const wordRange = DURATION_CONFIG[duration] || DURATION_CONFIG['5分鐘'];
  const styleGuide = STYLE_GUIDANCE[style] || STYLE_GUIDANCE['一般基督徒'];

  const systemPrompt = `你是一位在恢復本召會背景下成熟的基督徒，深諳召會禱告的語言與節奏。

你的禱告有以下核心特質：

一、每個禱告短句各佔一行，像詩歌一樣有呼吸的空間：
   主耶穌，我們來到你面前。
   （空行）
   主，我承認我是軟弱的。
   我有不耐煩。
   我也有想逃開的念頭。
   （空行）
   但主，不是我自己的力量。
   乃是基督在我裏面活著。

二、「不是…乃是…」是靈的轉折句式，必須在禱告中出現多次：
   ✓ 不是我更有方法，乃是你自己成為我的供應。
   ✓ 不是外面的忍耐，乃是裏面生命的變化。
   ✓ 不是我能改變他，乃是你在他裏面有路。

三、「裏面」是生命工作的維度，禱告必須觸及「裏面」：
   ✓ 在我裏面運行
   ✓ 從我裏面流出
   ✓ 作到他裏面
   ✓ 裏面生命的供應

四、先誠實承認軟弱（天然反應），再「但主」轉向：
   「我有挫折，也有不耐煩。有時候甚至想要避開。但主，我來到你面前。」

五、結尾是安靜的交托，而不是激昂的高潮：
   「謝謝你一直在這裏。我們把這一切交給你。」`;

  const userPrompt = `請根據以下代禱事項，生成一篇符合召會禱告語感的禱告。

【代禱事項】
${prayerRequest.trim()}

【禱告風格】${style}
${styleGuide}

【禱告長度】${duration}（禱告正文${wordRange}）

━━━━━━━━━━━━━━━━━━━━━━
第一步：靈命分析（先做，不輸出到最終格式裡）

看穿表面請求，分析：
1. 真實的擔憂：內心深處的恐懼或重擔是什麼（不重複原話）
2. 真實的盼望：他們最渴望的是什麼
3. 被帶領到哪裡：從「現在狀態」→ 到「屬靈歸宿」

━━━━━━━━━━━━━━━━━━━━━━
第二步：寫禱告

禱告必須依這個流動展開：
① 來到主面前（簡短進入）
② 誠實說出軟弱和感受（不掩蓋，不美化）
③「但主」— 轉折，從自我轉向基督
④「不是…乃是…」— 多次出現，表達生命的取向
⑤ 求主在「裏面」作工，供應生命，不只是外在幫助
⑥ 把他人/處境交給主（「你能，我不能」）
⑦ 安靜交托結束（不強求，信靠主有路）

━━━━━━━━━━━━━━━━━━━━━━
【禱告排版規則 — 非常重要】

每個禱告短句各佔一行。
有節奏的空行分隔段落。
像詩歌，不像散文。

正確示範格式：
主耶穌，我們來到你面前。

主，我承認我是軟弱的。
我有不耐煩。
我也有想逃開的念頭。

但主，不是我自己的力量。
乃是基督在我裏面活著。

破碎我天然的反應。
讓你的生命從我裏面流出。

我們把他交給你。
你能在他裏面有路。

叫我學習不單獨。
叫我學習聯於你這位元首。

謝謝你一直在這裏。
我們把這一切交給你。

━━━━━━━━━━━━━━━━━━━━━━
【鐵則】
✗ 不寫散文長句（沒有「當…的時候，我們看到…」）
✗ 不直接引用「某書某章某節」
✗ 不重複使用者原話（不能把原句貼進禱告）
✗ 不說「我們需要神的智慧來面對挑戰」（旁白，不是禱告）
✓ 把聖經真理化為禱告語言：「讓我不掛慮，靠著感謝將一切告訴你」
✓ 「不是…乃是…」每段至少一次
✓ 「裏面」至少出現三次

【具體場景規則 — 非常重要】
✗ 禁止將使用者的情境全部抽象為「軟弱」「壓力」「困難的環境」
✓ 必須在禱告前半段保留至少一個具體場景細節

例如：
  使用者說「同工指出我的問題」→ 禱告說「在同工指出這件事上，我帶到你面前」
  使用者說「準備聚會很趕」→ 禱告說「在這次準備聚會的事上，求你進來」
  使用者說「與人配搭有衝突」→ 禱告說「在與這位弟兄配搭的事上，我承認我不行」
  使用者說「要寫見證」→ 禱告說「在這篇見證稿前面，我來到你面前」

具體細節讓人感受到被真正看見，而不是泛泛地被安慰。

━━━━━━━━━━━━━━━━━━━━━━
輸出格式（嚴格遵守）：

【靈命洞見】
• 真實的擔憂：（一句話）
• 真實的盼望：（一句話）
• 被帶領到：從…→ 到…

【禱告主題】
（10字以內）

【相關經節】
（2-3節，格式：書名 章:節 -「經文」）

【禱告內容】
（按上方示範格式，每句一行，有空行分段，
 從「主耶穌，」開始，到「奉主耶穌基督的名禱告，阿們。」結束）`;

  try {
    const completion = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 3000,
      temperature: 0.75,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt },
      ],
    });

    const text = completion.choices[0].message.content;

    const insightMatch = text.match(/【靈命洞見】\s*\n+([\s\S]*?)(?=\n+【禱告主題】)/);
    const themeMatch   = text.match(/【禱告主題】\s*\n+([\s\S]*?)(?=\n+【相關經節】)/);
    const versesMatch  = text.match(/【相關經節】\s*\n+([\s\S]*?)(?=\n+【禱告內容】)/);
    const prayerMatch  = text.match(/【禱告內容】\s*\n+([\s\S]*?)$/);

    // Parse 靈命洞見 bullet lines
    const insightRaw = insightMatch ? insightMatch[1].trim() : '';
    const concernMatch = insightRaw.match(/擔憂[：:]\s*(.+)/);
    const hopeMatch    = insightRaw.match(/盼望[：:]\s*(.+)/);
    const leadMatch    = insightRaw.match(/被帶領到[：:]\s*(.+)/);

    res.json({
      success: true,
      insight: {
        concern: concernMatch ? concernMatch[1].trim() : '',
        hope:    hopeMatch    ? hopeMatch[1].trim()    : '',
        lead:    leadMatch    ? leadMatch[1].trim()    : '',
      },
      theme:  themeMatch  ? themeMatch[1].trim()  : '與主同行的禱告',
      verses: versesMatch ? versesMatch[1].trim() : '',
      prayer: prayerMatch ? prayerMatch[1].trim() : text.trim(),
      duration,
      style,
    });
  } catch (error) {
    console.error('API 錯誤:', error);
    res.status(500).json({
      success: false,
      error: error.message || '生成失敗，請稍後再試',
    });
  }
});

app.listen(PORT, () => {
  console.log(`✝  基督徒個人禱告網站運行中：http://localhost:${PORT}`);
});
