// ==================== 配置区（请替换为你的 API Key） ====================
const API_KEY = '620575fc-366b-4d27-bbbf-4fd6d96c31cb'; // 替换为你申请的豆包 API Key
const API_URL = 'http://localhost:8090'; // 以实际 API 地址为准

// ==================== 元素获取 ====================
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
const emotionChart = document.getElementById('emotionChart');
const historyModal = document.getElementById('historyModal');
const modalContent = document.getElementById('modalContent');
const closeModal = document.getElementById('closeModal');

// ==================== 语音输入功能 ====================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'zh-CN';
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    inputText.value = transcript;
  };

  recognition.onerror = (event) => {
    alert('语音识别出错：' + event.error);
  };
} else {
  voiceBtn.disabled = true;
  voiceBtn.textContent = '🎤 浏览器不支持语音输入';
}

voiceBtn.addEventListener('click', () => {
  if (recognition) {
    recognition.start();
    voiceBtn.textContent = '🎤 正在听...';
  }
});

recognition?.addEventListener('end', () => {
  voiceBtn.textContent = '🎤 语音输入';
});

// ==================== AI API 调用 ====================
async function callAI(userInput, userZodiac) {
  const systemPrompt = `你是一位融合了塔罗牌神秘学、占星学历史与现代心理咨询的专业AI助手。请严格按照以下要求工作：

### 1. 塔罗牌解读要求
- **历史背景**：先简要介绍塔罗牌的起源（15世纪意大利宫廷游戏，18世纪法国神秘学家将其与卡巴拉哲学结合，韦特塔罗1910年出版成为现代标准）。
- **抽牌过程**：模拟随机抽取1张韦特塔罗牌，说明牌名（如“愚者 The Fool”）和正逆位。
- **专业解读**：结合牌面象征元素（如愚者的玫瑰、小狗、悬崖），从传统神秘学角度解读其核心含义，再联系用户今日经历进行个性化分析。

### 2. 星座运势要求
- **历史背景**：先简要介绍占星学起源（古巴比伦人公元前2000年划分黄道十二宫，古希腊托勒密《四书》奠定理论基础，现代占星学融合心理学）。
- **今日星象**：模拟一个合理的今日星象（如“月亮进入金牛座，与水星形成三分相”），无需精确天文数据。
- **运势分析**：结合用户星座的守护星（如白羊座守护星火星）、元素属性（火象/土象/风象/水象），联系今日星象分析事业、感情、财运。

### 3. 情绪分析与咨询
- 深度共情用户今日经历的情绪，避免空洞安慰。
- 结合心理学（如积极心理学、认知行为疗法）给出1-2个可操作的小建议。

### 4. 输出格式（必须返回JSON）
\`\`\`json
{
  "tarot": "塔罗牌解读内容（包含历史背景、抽牌、解读）",
  "horoscope": "星座运势内容（包含历史背景、星象、运势）",
  "analysis": "深度分析与建议",
  "comfort": "情绪安慰",
  "emotion": "情绪标签（仅填：positive/neutral/negative）"
}
\`\`\``;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: 'doubao-seed-1-8-251228', // 替换为你使用的模型
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `我的星座是${userZodiac}，今天发生的事：${userInput}` }
      ],
      temperature: 0.8
    })
  });

  if (!response.ok) throw new Error('API 请求失败');
  const data = await response.json();
  const aiMessage = data.choices[0].message.content;
  
  // 解析 JSON（处理可能的 markdown 包裹）
  const jsonStr = aiMessage.replace(/```json|```/g, '').trim();
  return JSON.parse(jsonStr);
}

// ==================== 历史记录管理 ====================
function saveToHistory(input, output, emotion) {
  const history = JSON.parse(localStorage.getItem('moodHistory')) || [];
  history.unshift({
    id: Date.now(),
    date: new Date().toLocaleString('zh-CN'),
    input,
    output,
    emotion
  });
  localStorage.setItem('moodHistory', JSON.stringify(history));
  renderHistoryList();
  renderEmotionChart();
}

function renderHistoryList() {
  const history = JSON.parse(localStorage.getItem('moodHistory')) || [];
  historyList.innerHTML = history.map(item => {
    // 情绪标签类名映射
    const emotionClass = item.emotion === 'positive' ? 'emotion-positive' : 
                         item.emotion === 'negative' ? 'emotion-negative' : 'emotion-neutral';
    const emotionText = item.emotion === 'positive' ? '😊 积极' : 
                        item.emotion === 'negative' ? '😢 消极' : '😐 中性';
    
    return `
      <div class="history-item" data-id="${item.id}">
        <div class="flex justify-between items-center mb-2">
          <span class="text-sm text-gray-400">${item.date}</span>
          <span class="emotion-tag ${emotionClass}">
            ${emotionText}
          </span>
        </div>
        <p class="text-gray-300 text-sm line-clamp-2">${item.input}</p>
      </div>
    `;
  }).join('');

  // 绑定点击事件
  document.querySelectorAll('.history-item').forEach(item => {
    item.addEventListener('click', () => showHistoryDetail(Number(item.dataset.id)));
  });
}

function showHistoryDetail(id) {
  const history = JSON.parse(localStorage.getItem('moodHistory')) || [];
  const item = history.find(h => h.id === id);
  if (!item) return;

  modalContent.innerHTML = `
    <div class="mb-4">
      <h3 class="text-lg font-semibold mb-2">📝 我的记录</h3>
      <p class="text-white/80">${item.input}</p>
    </div>
    <div class="space-y-4">
      <div>
        <h3 class="text-lg font-semibold mb-2">🔮 塔罗牌解读</h3>
        <p class="text-white/80">${item.output.tarot}</p>
      </div>
      <div>
        <h3 class="text-lg font-semibold mb-2">✨ 星座运势</h3>
        <p class="text-white/80">${item.output.horoscope}</p>
      </div>
      <div>
        <h3 class="text-lg font-semibold mb-2">💡 分析与建议</h3>
        <p class="text-white/80">${item.output.analysis}</p>
      </div>
      <div>
        <h3 class="text-lg font-semibold mb-2">🤗 情绪安慰</h3>
        <p class="text-white/80">${item.output.comfort}</p>
      </div>
    </div>
  `;
  historyModal.classList.remove('hidden');
}

closeModal.addEventListener('click', () => {
  historyModal.classList.add('hidden');
});
historyModal.addEventListener('click', (e) => {
  if (e.target === historyModal) historyModal.classList.add('hidden');
});

// ==================== 情绪趋势图 ====================
// ==================== 情绪趋势图（加了容错） ====================
let myChart;
function renderEmotionChart() {
  // 核心容错：如果Chart没加载，直接退出，不报错
  if (typeof Chart === 'undefined') {
    console.warn('Chart.js 未加载，跳过图表渲染');
    return;
  }

  const history = JSON.parse(localStorage.getItem('moodHistory')) || [];
  if (history.length === 0) return;

  // 处理数据
  const dateList = history.map(item => item.date.split(' ')[0]).reverse();
  const emotionValueList = history.map(item => {
    if (item.emotion === 'positive') return 1;
    if (item.emotion === 'negative') return -1;
    return 0;
  }).reverse();

  // 销毁旧图表，避免重复渲染报错
  if (myChart) myChart.destroy();

  // 渲染新图表
  const canvas = document.getElementById('emotionChart');
  if (!canvas) return;

  myChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: dateList,
      datasets: [{
        label: '情绪指数',
        data: emotionValueList,
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 6,
        pointBackgroundColor: emotionValueList.map(value => {
          if (value === 1) return '#10b981';
          if (value === -1) return '#ef4444';
          return '#94a3b8';
        })
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          min: -1.2,
          max: 1.2,
          ticks: {
            stepSize: 1,
            callback: (value) => {
              if (value === 1) return '😊 积极';
              if (value === -1) return '😢 消极';
              return '😐 中性';
            }
          }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

// ==================== 提交事件 ====================
submitBtn.addEventListener('click', async () => {
  const inputContent = inputText.value.trim();
  const userZodiac = zodiacSelect.value;

  if (!inputContent) {
    alert('请先输入今天发生的事情~');
    return;
  }

  // 加载状态
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="loading-spinner mr-2"></span> 正在生成中...';
  outputArea.classList.add('hidden');

  try {
    const result = await callAI(inputContent, userZodiac);
    // 渲染结果
    tarotContent.textContent = result.tarot;
    horoscopeContent.textContent = result.horoscope;
    analysisContent.textContent = result.analysis;
    comfortContent.textContent = result.comfort;
    outputArea.classList.remove('hidden');
    // 保存历史
    saveToHistory(inputContent, result, result.emotion);
    // 清空输入框
    inputText.value = '';
  } catch (error) {
    console.error('生成失败', error);
    alert(`生成失败：${error.message}`);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '✨ 生成我的运势与分析';
  }
});

// ==================== 初始化 ====================
renderHistoryList();
renderEmotionChart();