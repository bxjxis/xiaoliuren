/**
 * 小六壬起课 — 核心占卜逻辑
 * Xiao Liu Ren — Core Divination Engine
 *
 * 六宫顺序：大安 → 留连 → 速喜 → 赤口 → 小吉 → 空亡
 * 起课规则：从大安起，顺数所给之数，所止之宫即为本宫。
 *           月宫起数日数得日宫，日宫起数时数得时宫（结果）。
 */

'use strict';

const XiaoLiuRen = (() => {

  // ── 六宫数据 ───────────────────────────────────────────────
  const PALACES = Object.freeze([
    {
      id: 1,
      name: '大安',
      character: '安',
      nature: 'auspicious',
      element: '木',
      direction: '东',
      colorVar: '--palace-daan',
      keywords: ['安稳', '平和', '守静', '无忧'],
      brief: '平稳安康，宜静守',
      meaning: '大安者，安然无虞也。主事平稳顺利，身心安宁。此宫最吉，凡所问事皆可安心。宜守不宜动，静则安，动则失。逢此宫问财，财源稳固；问病，病势渐缓；问行人，在家安好。',
      advice: '守静待时，不宜轻举妄动。保持现状，顺其自然，静中自有安然。'
    },
    {
      id: 2,
      name: '留连',
      character: '连',
      nature: 'inauspicious',
      element: '水',
      direction: '北',
      colorVar: '--palace-liulian',
      keywords: ['迟滞', '反复', '等待', '拖延'],
      brief: '迁延反复，事多拖延',
      meaning: '留连者，流连忘返，缠绵不断也。主事迟滞，来回反复，难以决断。求事不顺，宜耐心等待。问出行，宜延期；问感情，藕断丝连；问财，财来迟缓。',
      advice: '耐心等待，切忌急躁。事情尚未成熟，需要时间。强求则失，顺时则得。'
    },
    {
      id: 3,
      name: '速喜',
      character: '喜',
      nature: 'auspicious',
      element: '火',
      direction: '南',
      colorVar: '--palace-suxi',
      keywords: ['快速', '喜悦', '好消息', '顺遂'],
      brief: '喜讯将来，事成速',
      meaning: '速喜者，喜事速来也。主事快速成功，喜讯将至。有贵人相助，事情顺利推进。问财，财运亨通；问病，病情好转；问行人，即将归来。',
      advice: '把握时机，积极行动。好事将至，可放心前行，莫错失良机。'
    },
    {
      id: 4,
      name: '赤口',
      character: '口',
      nature: 'inauspicious',
      element: '金',
      direction: '西',
      colorVar: '--palace-chikou',
      keywords: ['口舌', '是非', '争执', '官司'],
      brief: '口舌是非，防争执',
      meaning: '赤口者，口舌争讼也。主口舌是非，易起争端纠纷。言多必失，慎防小人。问官司，不利；问合作，防欺骗；问健康，注意口腔及肺部。',
      advice: '谨言慎行，避免争执。此时不宜谈判、签约，防范口舌是非，低调行事为宜。'
    },
    {
      id: 5,
      name: '小吉',
      character: '吉',
      nature: 'auspicious',
      element: '土',
      direction: '中',
      colorVar: '--palace-xiaoji',
      keywords: ['小吉', '顺利', '如意', '小成'],
      brief: '诸事顺遂，小有成就',
      meaning: '小吉者，小有吉利也。虽非大吉大利，然诸事顺遂，所求可得。稳步前进，渐入佳境。问财，小有进项；问感情，关系融洽；问事业，稳步推进。',
      advice: '稳步推进，可有所为。虽非最佳时机，但也无大碍，可循序渐进，积少成多。'
    },
    {
      id: 6,
      name: '空亡',
      character: '亡',
      nature: 'inauspicious',
      element: '水',
      direction: '北',
      colorVar: '--palace-kongwang',
      keywords: ['落空', '无结果', '虚耗', '空虚'],
      brief: '落空无果，宜收心',
      meaning: '空亡者，诸事落空，劳而无功也。所求之事难以实现，宜放下执念。此时静心养性，等待时机。问财，破财耗散；问病，病情反复；问行人，消息全无。',
      advice: '收心养性，暂放此事。此事难成，不宜强求，等待时机成熟，蓄势待发再行。'
    }
  ]);

  // ── 十二时辰 ───────────────────────────────────────────────
  const TIME_BRANCHES = Object.freeze([
    { index: 1,  name: '子', hours: [23, 0],  display: '子时 (23—01时)' },
    { index: 2,  name: '丑', hours: [1,  2],  display: '丑时 (01—03时)' },
    { index: 3,  name: '寅', hours: [3,  4],  display: '寅时 (03—05时)' },
    { index: 4,  name: '卯', hours: [5,  6],  display: '卯时 (05—07时)' },
    { index: 5,  name: '辰', hours: [7,  8],  display: '辰时 (07—09时)' },
    { index: 6,  name: '巳', hours: [9,  10], display: '巳时 (09—11时)' },
    { index: 7,  name: '午', hours: [11, 12], display: '午时 (11—13时)' },
    { index: 8,  name: '未', hours: [13, 14], display: '未时 (13—15时)' },
    { index: 9,  name: '申', hours: [15, 16], display: '申时 (15—17时)' },
    { index: 10, name: '酉', hours: [17, 18], display: '酉时 (17—19时)' },
    { index: 11, name: '戌', hours: [19, 20], display: '戌时 (19—21时)' },
    { index: 12, name: '亥', hours: [21, 22], display: '亥时 (21—23时)' }
  ]);

  // ── 核心计算 ───────────────────────────────────────────────

  /**
   * 获取当前时辰序号 (1-12)
   * 子时特殊处理：23:00 起算
   */
  function getTimeBranchIndex(hour) {
    if (hour === 23) return 1;
    return Math.floor(hour / 2) + 1;
  }

  /** 获取时辰对象 */
  function getTimeBranch(hour) {
    return TIME_BRANCHES[getTimeBranchIndex(hour) - 1];
  }

  /**
   * 宫位推算核心函数
   * 从 start 宫起，顺数 count 步，返回落宫序号 (1-6)
   */
  function calcPalace(start, count) {
    return ((start - 1 + ((count - 1) % 6)) % 6) + 1;
  }

  /** 按序号取宫位对象 */
  function getPalace(index) {
    return PALACES[((index - 1 + 6) % 6)];
  }

  // ── 时课 ───────────────────────────────────────────────────

  /**
   * 时课：依当前公历月/日/时辰自动起课
   * @param {Date} [date] - 日期，默认取当前时间
   * @returns {DivinationResult}
   */
  function divineByTime(date) {
    date = date || new Date();

    const month     = date.getMonth() + 1;          // 1-12
    const day       = date.getDate();               // 1-31
    const hour      = date.getHours();              // 0-23
    const timeBranch = getTimeBranch(hour);
    const timeIndex  = timeBranch.index;            // 1-12

    // 从大安起数月数 → 月宫
    const monthIdx = ((month - 1) % 6) + 1;
    // 从月宫起数日数 → 日宫
    const dayIdx   = calcPalace(monthIdx, day);
    // 从日宫起数时数 → 时宫（占卦结果）
    const hourIdx  = calcPalace(dayIdx, timeIndex);

    return {
      mode: 'time',
      inputs: { month, day, hour, timeZhi: timeBranch.name, timeZhiDisplay: timeBranch.display, timeIndex },
      steps: [
        { label: '月宫', sublabel: `${month}月`, number: month,     palaceIndex: monthIdx, palace: getPalace(monthIdx) },
        { label: '日宫', sublabel: `${day}日`,   number: day,       palaceIndex: dayIdx,   palace: getPalace(dayIdx)   },
        { label: '时宫', sublabel: timeBranch.name + '时', number: timeIndex, palaceIndex: hourIdx, palace: getPalace(hourIdx) }
      ],
      result: getPalace(hourIdx),
      timestamp: date.toISOString()
    };
  }

  // ── 数课 ───────────────────────────────────────────────────

  /**
   * 数课：由用户输入三个数字起课
   * @param {number} n1 - 第一数
   * @param {number} n2 - 第二数
   * @param {number} n3 - 第三数
   * @returns {DivinationResult}
   */
  function divineByNumbers(n1, n2, n3) {
    n1 = Math.max(1, Math.abs(parseInt(n1) || 1));
    n2 = Math.max(1, Math.abs(parseInt(n2) || 1));
    n3 = Math.max(1, Math.abs(parseInt(n3) || 1));

    const idx1 = ((n1 - 1) % 6) + 1;
    const idx2 = calcPalace(idx1, n2);
    const idx3 = calcPalace(idx2, n3);

    return {
      mode: 'numbers',
      inputs: { n1, n2, n3 },
      steps: [
        { label: '初宫', sublabel: `数${n1}`, number: n1, palaceIndex: idx1, palace: getPalace(idx1) },
        { label: '中宫', sublabel: `数${n2}`, number: n2, palaceIndex: idx2, palace: getPalace(idx2) },
        { label: '末宫', sublabel: `数${n3}`, number: n3, palaceIndex: idx3, palace: getPalace(idx3) }
      ],
      result: getPalace(idx3),
      timestamp: new Date().toISOString()
    };
  }

  // ── 辅助函数 ───────────────────────────────────────────────

  /** 格式化日期显示 */
  function formatDate(date) {
    date = date || new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}年${pad(date.getMonth()+1)}月${pad(date.getDate())}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  /** 获取公历干支年份（近似） */
  function getStemBranch(year) {
    const stems   = ['庚','辛','壬','癸','甲','乙','丙','丁','戊','己'];
    const branches= ['申','酉','戌','亥','子','丑','寅','卯','辰','巳','午','未'];
    return stems[year % 10] + branches[year % 12];
  }

  // ── 公开 API ───────────────────────────────────────────────
  return {
    PALACES,
    TIME_BRANCHES,
    getPalace,
    getTimeBranch,
    getTimeBranchIndex,
    calcPalace,
    divineByTime,
    divineByNumbers,
    formatDate,
    getStemBranch
  };

})();
