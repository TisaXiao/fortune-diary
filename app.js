// ==================== 核心配置区 ====================
const API_KEY = '620575fc-366b-4d27-bbbf-4fd6d96c31cb';
const API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
// ====================================================

// ==================== DOM元素 ====================
const voiceBtn = document.getElementById('voiceBtn');
const inputText = document.getElementById('inputText');
const zodiacSelect = document.getElementById('zodiacSelect');
const submitBtn = document.getElementById('submitBtn');
const outputArea = document.getElementById('outputArea');
const tarotContent = document.getElementById('tarotContent');
const horoscopeContent = document.getElementById('horoscopeContent');
const analysisContent = document.getElementById('analysisContent');
const comfortContent = document.getElementById('comfortContent');
const historyList = document.getElementById('historyList');
const historyModal = document.getElementById('historyModal');
const modalContent = document.getElementById('modalContent');
const closeModal = document.getElementById('closeModal');
const saveCardBtn = document.getElementById('saveCardBtn');

// ==================== 语音输入 ====================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'zh-CN';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onresult = (e) => inputText.value = e.results[0][0].transcript;
  recognition.onerror = (e) => alert('语音出错：' + e.error);
  recognition.onend = () => voiceBtn.textContent = '🎤 语音输入';
} else {
  voiceBtn.disabled = true;
  voiceBtn.textContent = '🎤 不支持语音';
}
voiceBtn.addEventListener('click', () => {
  if (recognition) {
    recognition.start();
    voiceBtn.textContent = '🎤 正在聆听...';
  }
});

// ==================== AI调用 ====================
async function callAI(userInput, userZodiac) {
  const systemPrompt = `你是融合塔罗神秘学、占星学历史、现代心理咨询的专业AI助手。
必须严格返回JSON格式，不要任何多余内容。
1. 塔罗解读：包含历史背景+1张韦特塔罗解读
2. 星座解读：包含古巴比伦+托勒密历史背景
3. 情绪标签：positive/neutral/negative
4. 新增：luckyColor幸运色、luckyItem幸运物、luckyNumber幸运数字

返回格式：
{
  "tarot": "内容",
  "horoscope": "内容",
  "analysis": "内容",
  "comfort": "内容",
  "emotion": "positive/neutral/negative",
  "luckyColor": "颜色",
  "luckyItem": "物品",
  "luckyNumber": 数字
}`;

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: "ep-m-20260404000332-lmb98",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `星座：${userZodiac}，经历：${userInput}` }
        ],
        temperature: 0.8,
        stream: false
      })
    });
    const text = await res.text();
    if (!res.ok) throw new Error('API请求失败');
    const data = JSON.parse(text.replace(/```json|```/g, ''));
    return JSON.parse(data.choices[0].message.content);
  } catch (err) {
    console.error(err);
    throw err;
  }
}

// ==================== 幸运三件套 ====================
function renderLuckyInfo(data) {
  const dom = document.getElementById('luckyInfo');
  if (!dom) return;
  dom.innerHTML = `
    <div class="lucky-item">🎨 幸运色：${data.luckyColor}</div>
    <div class="lucky-item">🎁 幸运物：${data.luckyItem}</div>
    <div class="lucky-item">🔢 幸运数字：${data.luckyNumber}</div>
  `;
}

// ==================== 塔罗翻牌动画 ====================
function playTarotAnimation(content) {
  const card = document.getElementById('tarotCard');
  const contentDom = document.getElementById('tarotCardContent');
  if (!card || !contentDom) return;
  card.classList.remove('flip');
  setTimeout(() => {
    contentDom.innerText = content;
    card.classList.add('flip');
  }, 500);
}

// ==================== 一键保存卡片 ====================
saveCardBtn.addEventListener('click', () => {
  const output = document.getElementById('outputArea');
  if (!output || output.classList.contains('hidden')) {
    alert('请先生成运势内容！');
    return;
  }
  html2canvas(output, { backgroundColor: '#1a1a2e', scale: 2 }).then(canvas => {
    const a = document.createElement('a');
    a.download = '今日运势.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    alert('✅ 保存成功！');
  });
});

// ==================== 历史记录 ====================
function saveToHistory(input, output, emotion) {
  const history = JSON.parse(localStorage.getItem('moodHistory')) || [];
  history.unshift({ id: Date.now(), date: new Date().toLocaleString('zh-CN'), input, output, emotion });
  localStorage.setItem('moodHistory', JSON.stringify(history));
  renderHistoryList();
  renderEmotionChart();
}

function renderHistoryList() {
  const history = JSON.parse(localStorage.getItem('moodHistory')) || [];
  if (history.length === 0) {
    historyList.innerHTML = '<p class="text-center text-gray-400 py-8">暂无记录</p>';
    return;
  }
  historyList.innerHTML = history.map(item => {
    const tag = item.emotion === 'positive' ? 'emotion-positive' : item.emotion === 'negative' ? 'emotion-negative' : 'emotion-neutral';
    const text = item.emotion === 'positive' ? '积极' : item.emotion === 'negative' ? '消极' : '中性';
    return `
      <div class="history-item" data-id="${item.id}">
        <div class="flex justify-between items-center">
          <span class="text-sm text-gray-400">${item.date}</span>
          <span class="emotion-tag ${tag}">${text}</span>
        </div>
        <p class="text-sm mt-1 line-clamp-2">${item.input}</p>
      </div>
    `;
  }).join('');
  document.querySelectorAll('.history-item').forEach(i => {
    i.addEventListener('click', () => showDetail(Number(i.dataset.id)));
  });
}

function showDetail(id) {
  const item = JSON.parse(localStorage.getItem('moodHistory')).find(i => i.id === id);
  if (!item) return;
  modalContent.innerHTML = `
    <div><h3 class="font-semibold">我的记录</h3><p class="mt-1">${item.input}</p></div>
    <div class="mt-4"><h3 class="font-semibold">塔罗解读</h3><p class="mt-1">${item.output.tarot}</p></div>
    <div class="mt-4"><h3 class="font-semibold">星座运势</h3><p class="mt-1">${item.output.horoscope}</p></div>
    <div class="mt-4"><h3 class="font-semibold">分析建议</h3><p class="mt-1">${item.output.analysis}</p></div>
    <div class="mt-4"><h3 class="font-semibold">情绪安慰</h3><p class="mt-1">${item.output.comfort}</p></div>
  `;
  historyModal.classList.remove('hidden');
}

closeModal.onclick = () => historyModal.classList.add('hidden');
historyModal.onclick = (e) => e.target === historyModal && historyModal.classList.add('hidden');
window.onkeydown = (e) => e.key === 'Escape' && historyModal.classList.add('hidden');

// ==================== 情绪图表 ====================
let myChart;
function renderEmotionChart() {
  if (typeof Chart === 'undefined') return;
  const history = JSON.parse(localStorage.getItem('moodHistory')) || [];
  if (history.length === 0) return;
  if (myChart) myChart.destroy();
  const ctx = document.getElementById('emotionChart').getContext('2d');
  myChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: history.map(i => i.date.split(' ')[0]).reverse(),
      datasets: [{
        data: history.map(i => i.emotion === 'positive' ? 1 : i.emotion === 'negative' ? -1 : 0).reverse(),
        borderColor: '#a855f7',
        backgroundColor: 'rgba(168,85,247,0.1)',
        fill: true, tension: 0.4, pointRadius: 5
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { y: { min: -1.2, max: 1.2 } },
      plugins: { legend: { display: false } }
    }
  });
}

// ==================== 提交按钮 ====================
submitBtn.addEventListener('click', async () => {
  const text = inputText.value.trim();
  const zodiac = zodiacSelect.value;
  if (!text) { alert('请输入内容'); return; }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="loading-spinner"></span> 生成中...';
  outputArea.classList.add('hidden');

  try {
    const result = await callAI(text, zodiac);
    tarotContent.textContent = result.tarot;
    horoscopeContent.textContent = result.horoscope;
    analysisContent.textContent = result.analysis;
    comfortContent.textContent = result.comfort;
    
    // 新功能
    playTarotAnimation(result.tarot);
    renderLuckyInfo(result);
    
    outputArea.classList.remove('hidden');
    outputArea.scrollIntoView({ behavior: 'smooth' });
    saveToHistory(text, result, result.emotion);
    inputText.value = '';
  } catch (err) {
    alert('生成失败：' + err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '✨ 生成我的运势与分析';
  }
});

// 初始化
window.addEventListener('DOMContentLoaded', () => {
  renderHistoryList();
  renderEmotionChart();
  inputText.focus();
});