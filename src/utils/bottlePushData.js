/**
 * 《推吧！水瓶君》賽事資料引擎、即時 TOP 3 同分排名演算法、localStorage 持久化與 Web Audio 綜藝音效
 */

export const BOTTLE_STORAGE_KEY = 'aver_2026_bottle_push_state_v1';

/**
 * 依官方活動海報預設 12 支參賽隊伍：
 * 開放 10 隊報名 ＋ 主管隊 1 隊 ＋ 福委隊 1 隊（開局示範），每隊 3 人
 */
export function createDefaultBottleTeams() {
  return [
    {
      id: 'fw-demo',
      code: '福委隊',
      name: '福委示範隊',
      roleLabel: '開局示範',
      category: 'demo',
      ranked: false,
      members: ['Ken', 'Candy', '小安'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'exec-team',
      code: '主管隊',
      name: '主管聯隊',
      roleLabel: '特別陣容',
      category: 'exec',
      ranked: true,
      members: ['主管 A', '主管 B', '主管 C'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-01',
      code: '第 01 隊',
      name: '星光閃耀組',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-02',
      code: '第 02 隊',
      name: '聖誕快車手',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-03',
      code: '第 03 隊',
      name: '水瓶推進器',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-04',
      code: '第 04 隊',
      name: '紅鼻子馴鹿',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-05',
      code: '第 05 隊',
      name: '精準神射手',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-06',
      code: '第 06 隊',
      name: '薑餅人聯盟',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-07',
      code: '第 07 隊',
      name: '暖冬暴風雪',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-08',
      code: '第 08 隊',
      name: '平安夜必勝',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-09',
      code: '第 09 隊',
      name: '雪橇衝刺隊',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
    {
      id: 'team-10',
      code: '第 10 隊',
      name: '壓軸大黑馬',
      roleLabel: '一般報名隊伍',
      category: 'regular',
      ranked: true,
      members: ['隊員 1', '隊員 2', '隊員 3'],
      rolls: [null, null, null],
      manualTotal: null,
      finished: false,
    },
  ];
}

export function createInitialBottleState() {
  return {
    teams: createDefaultBottleTeams(),
    activeTeamId: 'fw-demo',
    activeRollIdx: 0,
    scoreMode: 'rolls', // 'rolls' (3棒自動加總) | 'manual' (單格總分直輸)
    panelOpen: false,
    panelTab: 'score', // 'score' | 'announce' | 'podium'
    podiumRevealed: { r3: false, r2: false, r1: false },
    rankingView: 'podium', // 'podium' (TOP 3 流光建築階梯頒獎台) | 'all' (全體 12 隊完整分數排行)
    rosterOverlayOpen: false, // 推水瓶主舞台（鍵 8）不排序參賽隊伍即時戰況表浮層開關
    sfxEnabled: true,
    lastPushEvent: null, // { id, score, teamName, memberName } 供主舞台連動即時推瓶重播！
  };
}

/**
 * 取得單一隊伍當下總分與是否已登記任何成績
 */
export function getTeamScoreInfo(team, scoreMode = 'rolls') {
  if (!team) return { total: 0, hasScore: false, filledCount: 0, bestRoll: -1 };
  const rolls = Array.isArray(team.rolls) ? team.rolls : [null, null, null];
  const validRolls = rolls.filter((v) => v !== null && v !== '' && Number.isFinite(Number(v)));
  const rollSum = validRolls.reduce((acc, v) => acc + Number(v), 0);
  const bestRoll = validRolls.length > 0 ? Math.max(...validRolls.map(Number)) : -1;

  if (scoreMode === 'manual' && team.manualTotal !== null && team.manualTotal !== '' && Number.isFinite(Number(team.manualTotal))) {
    return {
      total: Number(team.manualTotal),
      hasScore: true,
      filledCount: validRolls.length,
      bestRoll,
    };
  }

  // 若切換回 rolls 模式但使用者曾填入 manualTotal 而沒有單棒成績，仍尊重顯示 manualTotal
  if (validRolls.length === 0 && team.manualTotal !== null && team.manualTotal !== '' && Number.isFinite(Number(team.manualTotal))) {
    return {
      total: Number(team.manualTotal),
      hasScore: true,
      filledCount: 0,
      bestRoll: -1,
    };
  }

  return {
    total: Math.round(rollSum * 100) / 100,
    hasScore: validRolls.length > 0,
    filledCount: validRolls.length,
    bestRoll,
  };
}

/**
 * 即時計算排行榜與前三名（支援同分並列名次標示，福委示範隊預設不計排但可即時切換）
 */
export function computeBottleRankings(teams, scoreMode = 'rolls') {
  const scored = (teams || [])
    .map((team, origIdx) => {
      const info = getTeamScoreInfo(team, scoreMode);
      return {
        team,
        origIdx,
        ...info,
      };
    })
    .filter((item) => item.team.ranked && item.hasScore);

  // 排序：總分高優先 → 單棒最高分高優先 → 原報名順序
  scored.sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.bestRoll !== a.bestRoll) return b.bestRoll - a.bestRoll;
    return a.origIdx - b.origIdx;
  });

  // 計算標準並列名次（總分完全相同視為並列名次）
  const rankMap = new Map();
  let lastScore = null;
  let currentRank = 0;

  const rankedList = scored.map((item, idx) => {
    if (lastScore === null || item.total !== lastScore) {
      currentRank = idx + 1;
      lastScore = item.total;
    }
    const entry = { ...item, rank: currentRank };
    rankMap.set(item.team.id, currentRank);
    return entry;
  });

  // 檢查同分狀態，方便標示「並列」
  const scoreFreq = new Map();
  rankedList.forEach((r) => {
    scoreFreq.set(r.total, (scoreFreq.get(r.total) || 0) + 1);
  });

  const enriched = rankedList.map((r) => ({
    ...r,
    isTied: (scoreFreq.get(r.total) || 0) > 1,
  }));

  return {
    rankedList: enriched,
    top3: enriched.slice(0, 3),
    rankMap,
  };
}

export function loadBottleState() {
  const fallback = createInitialBottleState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(BOTTLE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.teams) || parsed.teams.length === 0) return fallback;
    return {
      ...fallback,
      ...parsed,
      podiumRevealed: {
        ...fallback.podiumRevealed,
        ...(parsed.podiumRevealed || {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveBottleState(state) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOTTLE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 忽略隱私模式或空間上限錯誤
  }
}

/* =====================================================================
   輕量級 Web Audio API 綜藝音效引擎（零外部音檔依賴、絕不搶主持麥克風！）
   ===================================================================== */
let sharedAudioCtx = null;

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(ctx, freq, startOffset, duration, type = 'triangle', peakGain = 0.16, slideTo = null) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * 登分即時綜藝音效：0 分滑稽掉落、1~9 清脆升調叮咚、10 分滿分華麗和弦！
 */
export function playScoreSfx(score, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const num = Number(score);
  if (!Number.isFinite(num)) return;

  if (num <= 0) {
    // 俏皮掉落滑音
    playTone(ctx, 420, 0, 0.22, 'sawtooth', 0.09, 175);
    playTone(ctx, 220, 0.18, 0.24, 'triangle', 0.11, 110);
  } else if (num >= 10) {
    // 10 分滿分大慶祝和弦
    playTone(ctx, 523.25, 0.0, 0.18, 'triangle', 0.15);
    playTone(ctx, 659.25, 0.07, 0.18, 'triangle', 0.15);
    playTone(ctx, 783.99, 0.14, 0.22, 'triangle', 0.16);
    playTone(ctx, 1046.5, 0.22, 0.42, 'sine', 0.18);
    playTone(ctx, 1318.5, 0.25, 0.40, 'triangle', 0.11);
  } else {
    // 依分數高低變化清脆叮咚音高
    const baseFreq = 440 + Math.min(9, num) * 38;
    playTone(ctx, baseFreq, 0, 0.14, 'triangle', 0.14);
    playTone(ctx, baseFreq * 1.25, 0.08, 0.22, 'sine', 0.15);
  }
}

/**
 * 宣告隊伍上場短促進場鼓號
 */
export function playAnnounceSfx(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  playTone(ctx, 392.0, 0.0, 0.12, 'triangle', 0.14);
  playTone(ctx, 523.25, 0.11, 0.12, 'triangle', 0.15);
  playTone(ctx, 659.25, 0.22, 0.28, 'triangle', 0.17);
}

/**
 * 前三名逐名揭曉華麗頒獎短號角（rank = 3 | 2 | 1）
 */
export function playPodiumSfx(rank = 1, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  if (rank === 3) {
    playTone(ctx, 440.0, 0.0, 0.15, 'triangle', 0.15);
    playTone(ctx, 554.37, 0.13, 0.15, 'triangle', 0.15);
    playTone(ctx, 659.25, 0.26, 0.36, 'triangle', 0.17);
  } else if (rank === 2) {
    playTone(ctx, 493.88, 0.0, 0.14, 'triangle', 0.15);
    playTone(ctx, 622.25, 0.12, 0.14, 'triangle', 0.16);
    playTone(ctx, 739.99, 0.24, 0.38, 'triangle', 0.18);
  } else {
    // 冠軍雙重華麗號角
    playTone(ctx, 523.25, 0.0, 0.13, 'triangle', 0.16);
    playTone(ctx, 659.25, 0.10, 0.13, 'triangle', 0.16);
    playTone(ctx, 783.99, 0.20, 0.14, 'triangle', 0.17);
    playTone(ctx, 1046.5, 0.32, 0.55, 'triangle', 0.20);
    playTone(ctx, 1318.5, 0.36, 0.52, 'sine', 0.14);
    playTone(ctx, 1567.98, 0.40, 0.55, 'sine', 0.11);
  }
}
