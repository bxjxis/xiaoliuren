/**
 * 小六壬起课 — App 主逻辑
 * PWA 注册、UI 控制、动画、结果渲染
 */

'use strict';

// ── PWA Service Worker 注册 ─────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => { /* 注册成功 */ })
      .catch(() => { /* 离线模式退降 */ });
  });
}

// ── 宫位颜色映射（与 divination.js 中的 colorVar 对应） ─────────
const PALACE_COLORS = {
  1: '#2B6A42',  // 大安 - 木绿
  2: '#3A6A8A',  // 留连 - 水蓝
  3: '#C05020',  // 速喜 - 火橙
  4: '#9B2335',  // 赤口 - 金红
  5: '#7A5C18',  // 小吉 - 土金
  6: '#5A5A6A'   // 空亡 - 水灰
};

// Dark mode 使用更亮的颜色
const PALACE_COLORS_DARK = {
  1: '#52B788',
  2: '#5A9AC0',
  3: '#E8804A',
  4: '#E07088',
  5: '#C4A040',
  6: '#909098'
};

function getPalaceColor(palaceId) {
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return (dark ? PALACE_COLORS_DARK : PALACE_COLORS)[palaceId] || '#C4862A';
}

// ── 全局状态 ─────────────────────────────────────────────────────
const AppState = {
  mode: 'time',
  result: null,
  isAnimating: false
};

// ── DOM 辅助 ─────────────────────────────────────────────────────
const $  = id  => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

// ── 初始化 ───────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initModeSelector();
  initNumbersInputs();
  initDivineButton();
  startTimeUpdate();
});

// ── 时间自动刷新 ─────────────────────────────────────────────────
function startTimeUpdate() {
  updateTimeDisplay();
  setInterval(updateTimeDisplay, 10000);
}

function updateTimeDisplay() {
  const now    = new Date();
  const branch = XiaoLiuRen.getTimeBranch(now.getHours());

  const dateEl = $('current-date');
  const zhiEl  = $('current-zhi-char');
  const zhiTxtEl = $('current-zhi-text');

  if (dateEl)   dateEl.textContent   = XiaoLiuRen.formatDate(now);
  if (zhiEl)    zhiEl.textContent    = branch.name;
  if (zhiTxtEl) zhiTxtEl.textContent = branch.display;
}

// ── 模式选择 ─────────────────────────────────────────────────────
function initModeSelector() {
  $$('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
  });
}

function setMode(mode) {
  if (AppState.mode === mode) return;
  AppState.mode = mode;

  $$('.mode-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });
  $('time-panel').classList.toggle('hidden', mode !== 'time');
  $('numbers-panel').classList.toggle('hidden', mode !== 'numbers');

  hideResult();
}

// ── 数课输入 ─────────────────────────────────────────────────────
function initNumbersInputs() {
  const inputs = $$('.number-input');

  inputs.forEach((input, i) => {
    // 限制只能输入正整数
    input.addEventListener('input', () => {
      const val = parseInt(input.value);
      if (isNaN(val) || val < 1) input.value = '';
      else input.value = val;
    });

    // Enter 自动跳至下一输入框，最后一个则直接起卦
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (i < inputs.length - 1) inputs[i + 1].focus();
        else performDivination();
      }
    });
  });
}

// ── 起卦按钮 ─────────────────────────────────────────────────────
function initDivineButton() {
  const btn = $('divine-btn');
  if (btn) btn.addEventListener('click', performDivination);
}

// ── 起卦主流程 ───────────────────────────────────────────────────
async function performDivination() {
  if (AppState.isAnimating) return;

  let divinationResult;

  if (AppState.mode === 'time') {
    divinationResult = XiaoLiuRen.divineByTime(new Date());

  } else {
    const n1 = parseInt($('num-input-1').value);
    const n2 = parseInt($('num-input-2').value);
    const n3 = parseInt($('num-input-3').value);

    if (!n1 || !n2 || !n3) {
      showToast('请输入三个正整数');
      $('numbers-panel').classList.add('shake');
      setTimeout(() => $('numbers-panel').classList.remove('shake'), 500);
      return;
    }
    divinationResult = XiaoLiuRen.divineByNumbers(n1, n2, n3);
  }

  AppState.result = divinationResult;

  await runRitualAnimation(divinationResult.result.name);
  renderResult(divinationResult);
}

// ── 仪式动画 ─────────────────────────────────────────────────────
function runRitualAnimation(finalName) {
  return new Promise(resolve => {
    AppState.isAnimating = true;

    const overlay  = $('ritual-overlay');
    const spinner  = $('ritual-spinner');
    const names    = XiaoLiuRen.PALACES.map(p => p.name);
    const CYCLES   = 3;        // 循环几圈
    const INTERVAL = 110;      // ms 每帧
    const totalFrames = names.length * CYCLES + 1;

    let frame = 0;
    spinner.style.color = '';
    spinner.textContent = names[0];
    overlay.classList.add('active');

    const tick = setInterval(() => {
      frame++;
      if (frame < totalFrames) {
        spinner.textContent = names[frame % names.length];
      } else {
        clearInterval(tick);
        // 定格在最终结果
        spinner.textContent = finalName;
        spinner.style.color = 'var(--gold)';

        setTimeout(() => {
          overlay.classList.remove('active');
          setTimeout(() => {
            spinner.style.color = '';
            AppState.isAnimating = false;
            resolve();
          }, 300);
        }, 700);
      }
    }, INTERVAL);
  });
}

// ── 渲染结果 ─────────────────────────────────────────────────────
function renderResult(result) {
  renderSteps(result.steps);
  renderWheel(result);
  renderResultCard(result.result);
  renderInterpretation(result.result);

  const container = $('result-container');
  container.classList.add('visible');

  // 平滑滚动到结果
  setTimeout(() => {
    container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 100);
}

// 渲染三步路径卡片
function renderSteps(steps) {
  const el = $('result-steps');
  if (!el) return;

  el.innerHTML = steps.map((step, i) => {
    const color = getPalaceColor(step.palace.id);
    return `
      <div class="step-card" style="--step-color: ${color}">
        <div class="step-label">${step.label}</div>
        <div class="step-sublabel">${step.sublabel}</div>
        <div class="step-palace-name">${step.palace.name}</div>
      </div>
      ${i < steps.length - 1 ? '<div class="step-arrow">›</div>' : ''}
    `;
  }).join('');
}

// 渲染六宫转盘
function renderWheel(result) {
  const wheel = $('oracle-wheel');
  if (!wheel) return;

  const stepPalaceIds  = result.steps.map(s => s.palace.id);
  const resultPalaceId = result.result.id;

  // 步骤角色标签（月/日/时 或 初/中/末）
  const roleLabels = result.mode === 'time'
    ? ['月', '日', '时']
    : ['初', '中', '末'];

  // 渲染 6 个宫位节点
  let palacesHtml = XiaoLiuRen.PALACES.map(palace => {
    const pos  = palace.id;
    const stepIdx = stepPalaceIds.indexOf(pos);
    const isResult = (pos === resultPalaceId);
    const isStep   = stepIdx !== -1;
    const color = getPalaceColor(pos);

    let extraClass = '';
    if (isResult) extraClass = 'is-result';
    else if (isStep) extraClass = 'is-step';

    const roleHtml = isStep
      ? `<div class="wheel-palace-role">${isResult ? '结果' : roleLabels[stepIdx]}</div>`
      : '';

    return `
      <div class="wheel-palace p${pos} ${extraClass}"
           style="--step-color: ${color}">
        <div class="wheel-palace-name">${palace.name}</div>
        ${roleHtml}
      </div>
    `;
  }).join('');

  // SVG 连线：月宫 → 日宫 → 时宫
  const svgLines = buildWheelSvgLines(result.steps);

  wheel.innerHTML = `
    <div class="wheel-center-ring"></div>
    <svg class="wheel-svg" viewBox="0 0 260 260" xmlns="http://www.w3.org/2000/svg">
      ${svgLines}
    </svg>
    ${palacesHtml}
  `;
}

// 六宫在 260×260 画布中的中心坐标（与 CSS 位置对应）
const WHEEL_CENTERS = {
  1: [130,  30],   // 大安 - top
  2: [217,  80],   // 留连 - top-right
  3: [217, 180],   // 速喜 - bottom-right
  4: [130, 230],   // 赤口 - bottom
  5: [ 43, 180],   // 小吉 - bottom-left
  6: [ 43,  80]    // 空亡 - top-left
};

function buildWheelSvgLines(steps) {
  if (!steps || steps.length < 2) return '';
  const lines = [];

  for (let i = 0; i < steps.length - 1; i++) {
    const from = WHEEL_CENTERS[steps[i].palace.id];
    const to   = WHEEL_CENTERS[steps[i + 1].palace.id];
    if (!from || !to) continue;

    const color = getPalaceColor(steps[i + 1].palace.id);
    lines.push(`
      <line
        x1="${from[0]}" y1="${from[1]}"
        x2="${to[0]}"   y2="${to[1]}"
        stroke="${color}" stroke-width="1.5"
        stroke-dasharray="4 3"
        stroke-linecap="round"
        opacity="0.55"
      />
    `);
  }
  return lines.join('');
}

// 渲染结果大卡
function renderResultCard(palace) {
  const el = $('result-palace');
  if (!el) return;

  const color      = getPalaceColor(palace.id);
  const natureText = palace.nature === 'auspicious' ? '吉' : '凶';

  el.innerHTML = `
    <div class="result-card ${palace.nature}" style="--result-color: ${color}">
      <div class="result-nature-badge">${natureText}</div>
      <div class="result-big-char serif">${palace.character}</div>
      <div class="result-name serif">${palace.name}</div>
      <div class="result-brief">${palace.brief}</div>
    </div>
  `;
}

// 渲染解读面板
function renderInterpretation(palace) {
  const el = $('result-interpretation');
  if (!el) return;

  el.innerHTML = `
    <div class="interp-section">
      <h4>卦象解读</h4>
      <p>${palace.meaning}</p>
    </div>
    <div class="interp-section">
      <h4>行事建议</h4>
      <p>${palace.advice}</p>
    </div>
    <div class="interp-keywords">
      ${palace.keywords.map(k => `<span class="keyword-tag">${k}</span>`).join('')}
    </div>
  `;
}

// ── 隐藏结果 ─────────────────────────────────────────────────────
function hideResult() {
  const c = $('result-container');
  if (c) c.classList.remove('visible');
}

// ── Toast 提示 ───────────────────────────────────────────────────
function showToast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 2200);
  });
}
