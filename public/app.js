/* ─── Option card selection ─── */
document.querySelectorAll('.opt-card').forEach(card => {
  card.addEventListener('click', () => {
    const radio = card.querySelector('input[type="radio"]');
    const group = card.dataset.group;
    document.querySelectorAll(`.opt-card[data-group="${group}"]`).forEach(c =>
      c.classList.remove('selected')
    );
    card.classList.add('selected');
    radio.checked = true;
  });
});

// Initialize checked state on load
document.querySelectorAll('input[type="radio"]:checked').forEach(radio =>
  radio.closest('.opt-card')?.classList.add('selected')
);

/* ─── Char counter ─── */
document.getElementById('prayerRequest').addEventListener('input', function () {
  document.getElementById('charCount').textContent = this.value.length;
  if (this.value.trim()) {
    document.getElementById('inputError').classList.remove('visible');
  }
});

/* ─── Loading messages ─── */
const LOADING_MSGS = [
  '正在尋求聖靈的帶領...',
  '正在為你尋找合適的聖經經節...',
  '正在撰寫你的禱告...',
  '願主的靈感動你的心...',
  '正在將你的負擔帶到主面前...',
  '主在傾聽你的心聲...',
  '祂比我們更明白我們的需要...',
];
let loadingTimer = null;

function startLoadingMessages() {
  let i = 0;
  const el = document.getElementById('loadingMsg');
  el.textContent = LOADING_MSGS[0];
  loadingTimer = setInterval(() => {
    i = (i + 1) % LOADING_MSGS.length;
    el.style.opacity = '0';
    setTimeout(() => {
      el.textContent = LOADING_MSGS[i];
      el.style.opacity = '1';
    }, 300);
  }, 2200);
}

function stopLoadingMessages() {
  clearInterval(loadingTimer);
}

/* ─── Generate prayer ─── */
async function generatePrayer() {
  const prayerRequest = document.getElementById('prayerRequest').value.trim();

  if (!prayerRequest) {
    document.getElementById('inputError').classList.add('visible');
    document.getElementById('prayerRequest').focus();
    return;
  }

  const duration = document.querySelector('input[name="duration"]:checked')?.value || '3分鐘';
  const style    = document.querySelector('input[name="style"]:checked')?.value   || '一般基督徒';

  // Show loading
  document.getElementById('loadingOverlay').classList.remove('hidden');
  document.getElementById('generateBtn').disabled = true;
  startLoadingMessages();

  try {
    const res  = await fetch('/api/generate-prayer', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ prayerRequest, duration, style }),
    });
    const data = await res.json();

    if (!data.success) throw new Error(data.error || '生成失敗');

    renderResult(data);
    document.getElementById('formSection').classList.add('hidden');
    document.getElementById('resultSection').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (err) {
    alert(`發生錯誤：${err.message}\n\n請確認伺服器正在運行，且 API 金鑰已正確設定。`);
  } finally {
    document.getElementById('loadingOverlay').classList.add('hidden');
    document.getElementById('generateBtn').disabled = false;
    stopLoadingMessages();
  }
}

/* ─── Render result ─── */
function renderResult(data) {
  document.getElementById('resultTheme').textContent = data.theme || '與主同行的禱告';

  // Tags
  const tagsEl = document.getElementById('resultTags');
  tagsEl.innerHTML = '';
  [data.duration, data.style].filter(Boolean).forEach(label => {
    const span = document.createElement('span');
    span.className = 'result-tag';
    span.textContent = label;
    tagsEl.appendChild(span);
  });

  // Insight
  const insight = data.insight || {};
  const hasConcern = insight.concern && insight.concern.trim();
  const hasHope    = insight.hope    && insight.hope.trim();
  const hasLead    = insight.lead    && insight.lead.trim();

  if (hasConcern || hasHope || hasLead) {
    document.getElementById('insightBox').classList.remove('hidden');
    const show = (rowId, textId, text) => {
      if (text && text.trim()) {
        document.getElementById(rowId).classList.remove('hidden');
        document.getElementById(textId).textContent = text.trim();
      } else {
        document.getElementById(rowId).classList.add('hidden');
      }
    };
    show('insightConcern', 'insightConcernText', insight.concern);
    show('insightHope',    'insightHopeText',    insight.hope);
    show('insightLead',    'insightLeadText',    insight.lead);
  } else {
    document.getElementById('insightBox').classList.add('hidden');
  }

  // Scripture
  const scriptureEl = document.getElementById('scriptureContent');
  scriptureEl.innerHTML = '';
  if (data.verses && data.verses.trim()) {
    data.verses.trim().split('\n').filter(v => v.trim()).forEach(line => {
      const p = document.createElement('p');
      p.className = 'scripture-verse';
      p.textContent = line.trim();
      scriptureEl.appendChild(p);
    });
    document.getElementById('scriptureBox').classList.remove('hidden');
  } else {
    document.getElementById('scriptureBox').classList.add('hidden');
  }

  // Prayer — preserve every line break for poetry-like formatting
  const prayerEl = document.getElementById('prayerContent');
  prayerEl.textContent = (data.prayer || '').trim();
}

/* ─── Copy prayer ─── */
async function copyPrayer() {
  const theme    = document.getElementById('resultTheme').textContent;
  const verses   = document.getElementById('scriptureContent').innerText;
  const prayer   = document.getElementById('prayerContent').innerText;
  const duration = document.querySelector('.result-tag')?.textContent || '';

  const text = [
    `【${theme}】`,
    '',
    '── 相關經節 ──',
    verses,
    '',
    '── 禱告內容 ──',
    prayer,
    '',
    `（${duration} 禱告 | 與主同行 prayer-app）`,
  ].join('\n');

  try {
    await navigator.clipboard.writeText(text);
    const btn = document.querySelector('.action-copy');
    const orig = btn.innerHTML;
    btn.innerHTML = '<span>✓</span> 已複製！';
    btn.style.background = '#27AE60';
    btn.style.color = '#fff';
    btn.style.borderColor = 'transparent';
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.style = '';
    }, 2200);
  } catch {
    alert('複製失敗，請手動選取文字複製。');
  }
}

/* ─── Print ─── */
function printPrayer() {
  window.print();
}

/* ─── New prayer ─── */
function newPrayer() {
  document.getElementById('resultSection').classList.add('hidden');
  document.getElementById('formSection').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ─── Enter key submit ─── */
document.getElementById('prayerRequest').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.ctrlKey) generatePrayer();
});
