import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import BlessingSceneCanvas from './components/BlessingSceneCanvas';
import BlessingRosterModal from './components/BlessingRosterModal';
import BlessingHistoryModal from './components/BlessingHistoryModal';
import { PixelUiIcon, PixelSparkle } from './components/PixelOrnamentArt';
import { soundEngine } from './utils/soundEngine';
import {
  DEMO_BLESSING_CARDS,
  STORAGE_ROSTER_KEY,
  STORAGE_HISTORY_KEY,
  STORAGE_SETTINGS_KEY,
  secureRandomInt
} from './utils/blessingData';

const SANTA_QUIPS = [
  '🎅 Ho Ho Ho~ 每張卡片都是滿滿的心意！',
  '🎁 聖誕祝福袋已經裝滿大家的溫暖囉！',
  '✨ 猜猜看下一張會翻開誰的祝福卡？'
];

const REINDEER_QUIPS = [
  '🦌 我的紅鼻子感應到好運就在附近！',
  '🎄 祝 AVer 全體夥伴聖誕快樂、平安健康！',
  '❤️ 收到大家手寫的卡片真的超溫暖～'
];

const CAMERA_QUIPS = [
  '📸 喀擦！AVer PTZ 鏡頭幫幸運兒留念！',
  '🎥 全場焦點鎖定！準備迎接下一位得主！',
  '✨ 畫質超清晰，祝福心意也 100% 清晰！'
];

const CABIN_QUIPS = [
  '🏠 溫暖的原木小木屋亮燈囉，祝大家平安夜快樂！',
  '❄️ 森林裡雪花飄飄，今晚是最溫馨的聖誕派對！'
];

// 洗牌翻動中的 5 張復古像素聖誕祝福卡背款式（完全不曝光員工名單！）
const SHUFFLE_DECK_CARDS = [
  { id: 'c1', theme: 'deck-red', badge: '★', label: 'MERRY' },
  { id: 'c2', theme: 'deck-green', badge: '❄', label: 'XMAS' },
  { id: 'c3', theme: 'deck-gold', badge: '?', label: 'WISH' },
  { id: 'c4', theme: 'deck-cream', badge: '♥', label: 'AVer' },
  { id: 'c5', theme: 'deck-red', badge: '✦', label: '2026' }
];

function getMessageSizeClass(message = '') {
  const lines = message.split('\n');
  const len = message.replace(/\s+/g, '').length;
  const maxLineLen = lines.reduce((m, l) => Math.max(m, l.length), 0);

  if (len <= 32 && lines.length <= 5 && maxLineLen <= 12) return 'msg-size-lg';
  if (len <= 64 && lines.length <= 8 && maxLineLen <= 14) return 'msg-size-md';
  if (len <= 100 && lines.length <= 10) return 'msg-size-sm';
  return 'msg-size-xs';
}

function getNameSizeClass(name = '') {
  const len = name.trim().length;
  if (len <= 3) return 'name-size-lg';
  if (len <= 5) return 'name-size-md';
  return 'name-size-sm';
}

function formatNowTime() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function getPreviewModeFromUrl() {
  if (typeof window === 'undefined') return '';
  try {
    return new URLSearchParams(window.location.search).get('preview') || '';
  } catch {
    return '';
  }
}

export default function BlessingApp() {
  const previewMode = useMemo(() => getPreviewModeFromUrl(), []);

  // 1. 員工祝福卡片總名單
  const [cards, setCards] = useState(() => {
    if (previewMode) return DEMO_BLESSING_CARDS;
    try {
      const saved = localStorage.getItem(STORAGE_ROSTER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // 忽略讀取錯誤
    }
    return DEMO_BLESSING_CARDS;
  });

  // 2. 已抽出幸運同仁紀錄
  const [winners, setWinners] = useState(() => {
    if (previewMode === 'idle' || previewMode === 'shuffling') return [];
    if (previewMode === 'revealed' || previewMode === 'roster_import' || previewMode === 'roster_list' || previewMode === 'history') {
      return [{ ...DEMO_BLESSING_CARDS[0], drawnAt: '14:30:00' }];
    }
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // 忽略讀取錯誤
    }
    return [];
  });

  // 3. 系統設定
  const [settings, setSettings] = useState(() => {
    if (previewMode) return { isDemoMode: true, allowRepeat: false };
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          isDemoMode: typeof parsed.isDemoMode === 'boolean' ? parsed.isDemoMode : true,
          allowRepeat: typeof parsed.allowRepeat === 'boolean' ? parsed.allowRepeat : false
        };
      }
    } catch {
      // 忽略讀取錯誤
    }
    return { isDemoMode: true, allowRepeat: false };
  });

  // 當前顯示中的歷史索引（null 表示還沒抽卡前的「聖誕祝福卡」待機狀態）
  const [viewingIndex, setViewingIndex] = useState(() => {
    if (previewMode === 'idle' || previewMode === 'shuffling') return null;
    return winners.length > 0 ? winners.length - 1 : null;
  });

  // 三段式抽卡動畫狀態：'idle' | 'shuffling' (多張卡片洗牌翻飛) | 'flipping' (金光幸運卡放大翻面)
  const [drawPhase, setDrawPhase] = useState(() =>
    previewMode === 'shuffling' ? 'shuffling' : 'idle'
  );
  const [shuffleTick, setShuffleTick] = useState(() => (previewMode === 'shuffling' ? 2 : 0));
  const [justRevealed, setJustRevealed] = useState(() => previewMode === 'revealed');
  const [revealSeq, setRevealSeq] = useState(0);

  // 聲音（音樂＋音效整合）、全螢幕與彈窗狀態
  const [soundOn, setSoundOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showRosterModal, setShowRosterModal] = useState(
    () => previewMode === 'roster_import' || previewMode === 'roster_list'
  );
  const [showHistoryModal, setShowHistoryModal] = useState(() => previewMode === 'history');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // 場景互動防撞對話泡泡
  const [customEmote, setCustomEmote] = useState(() =>
    previewMode === 'revealed'
      ? {
          anchor: 'reindeer',
          text: `🎉 恭喜 ${DEMO_BLESSING_CARDS[0].department} ${DEMO_BLESSING_CARDS[0].name}！`,
          id: 1
        }
      : null
  );

  const timersRef = useRef([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  // 持久化名單、紀錄與設定（預覽模式不寫入，避免覆蓋真實活動資料）
  useEffect(() => {
    if (previewMode) return;
    try {
      localStorage.setItem(STORAGE_ROSTER_KEY, JSON.stringify(cards));
    } catch {
      // 忽略錯誤
    }
  }, [cards, previewMode]);

  useEffect(() => {
    if (previewMode) return;
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(winners));
    } catch {
      // 忽略錯誤
    }
  }, [winners, previewMode]);

  useEffect(() => {
    if (previewMode) return;
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // 忽略錯誤
    }
  }, [settings, previewMode]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const drawnIdSet = useMemo(() => new Set(winners.map((w) => w.id)), [winners]);
  const remainingCards = useMemo(() => {
    if (settings.allowRepeat) return cards;
    return cards.filter((c) => !drawnIdSet.has(c.id));
  }, [cards, drawnIdSet, settings.allowRepeat]);

  const isRolling = drawPhase !== 'idle';
  const isAllDrawn =
    cards.length > 0 && !settings.allowRepeat && remainingCards.length === 0 && !isRolling;
  const activeWinner =
    viewingIndex !== null && winners[viewingIndex] ? winners[viewingIndex] : null;
  const isIdleBeforeDraw = !isRolling && activeWinner === null;

  const unlockAudio = useCallback(() => {
    soundEngine.ensureContext();
    if (soundOn && !soundEngine.isPlayingMusic) {
      soundEngine.startMusic();
    }
  }, [soundOn]);

  // 核心抽卡：完全不輪播員工名單！改為「多張聖誕卡片洗牌翻動 → 金光幸運卡 3D 翻面揭曉」
  const handleDrawNext = useCallback(() => {
    unlockAudio();
    if (drawPhase !== 'idle') return;

    if (cards.length === 0) {
      soundEngine.playClick();
      setShowRosterModal(true);
      return;
    }

    if (remainingCards.length === 0) {
      soundEngine.playClick();
      setShowHistoryModal(true);
      return;
    }

    clearAllTimers();
    const picked = remainingCards[secureRandomInt(remainingCards.length)];

    setDrawPhase('shuffling');
    setShuffleTick(0);
    setJustRevealed(false);

    // 階段一（0 ~ 1.15s）：多張卡片快速洗牌翻飛（12 次由快轉慢清脆翻牌聲與切換脈衝）
    const totalFlips = 12;
    let elapsed = 0;
    for (let step = 0; step < totalFlips; step++) {
      const progress = step / totalFlips;
      const delay = Math.round(58 + Math.pow(progress, 1.9) * 85);
      elapsed += delay;
      const tId = setTimeout(() => {
        setShuffleTick((v) => v + 1);
        soundEngine.playTick(progress);
      }, elapsed);
      timersRef.current.push(tId);
    }

    // 階段二（約 1.15s ~ 1.56s）：鎖定一張發光金色聖誕祝福卡放大並 3D 翻面蓄力
    const flipStartAt = elapsed + 60;
    const tFlip = setTimeout(() => {
      setDrawPhase('flipping');
      soundEngine.playTreeChime();
    }, flipStartAt);
    timersRef.current.push(tFlip);

    // 階段三（約 1.56s）：3D 翻開正面定格揭曉真正的中獎同仁與祝福卡片！
    const revealAt = flipStartAt + 420;
    const tReveal = setTimeout(() => {
      const winnerRecord = {
        ...picked,
        drawnAt: formatNowTime()
      };
      setWinners((prev) => {
        const next = [...prev, winnerRecord];
        setViewingIndex(next.length - 1);
        return next;
      });
      setDrawPhase('idle');
      setJustRevealed(true);
      setRevealSeq((s) => s + 1);
      soundEngine.playDrawReveal();

      // 開獎定格後才於防撞安全位置跳出麋鹿祝賀泡泡（100% 不遮擋任何按鈕或文字）
      setCustomEmote({
        anchor: 'reindeer',
        text: `🎉 恭喜 ${picked.department} ${picked.name}！`,
        id: Date.now()
      });

      // 聖誕金紅白綠星塵彩紙從左側祝福卡片位置噴發
      confetti({
        particleCount: 52,
        spread: 76,
        origin: { x: 0.27, y: 0.48 },
        colors: ['#ffd700', '#ff4d4d', '#ffffff', '#63e27a', '#9bc5ff'],
        scalar: 0.94
      });
      const tSpark = setTimeout(() => {
        confetti({
          particleCount: 26,
          spread: 60,
          origin: { x: 0.25, y: 0.34 },
          colors: ['#ffe86b', '#ff6b6b', '#ffffff'],
          scalar: 0.82
        });
      }, 220);
      timersRef.current.push(tSpark);
    }, revealAt);
    timersRef.current.push(tReveal);
  }, [cards.length, clearAllTimers, drawPhase, remainingCards, unlockAudio]);

  // 鍵盤快捷鍵（Space 抽獎、I 名單、H 紀錄、←/→ 回看、M 音樂、Esc 關閉）
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      const hasModalOpen = showRosterModal || showHistoryModal || showResetConfirm;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!hasModalOpen) handleDrawNext();
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        soundEngine.playClick();
        setShowHistoryModal(false);
        setShowResetConfirm(false);
        setShowRosterModal((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        soundEngine.playClick();
        setShowRosterModal(false);
        setShowResetConfirm(false);
        setShowHistoryModal((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        soundEngine.ensureContext();
        setSoundOn((prev) => {
          const next = !prev;
          soundEngine.setMusicEnabled(next);
          soundEngine.setSfxEnabled(next);
          if (next) soundEngine.playClick();
          return next;
        });
      } else if (e.key === 'ArrowLeft' && !hasModalOpen && !isRolling && winners.length > 0) {
        e.preventDefault();
        soundEngine.playClick();
        setViewingIndex((prev) => (prev === null ? winners.length - 1 : Math.max(0, prev - 1)));
      } else if (e.key === 'ArrowRight' && !hasModalOpen && !isRolling && winners.length > 0) {
        e.preventDefault();
        soundEngine.playClick();
        setViewingIndex((prev) => (prev === null ? 0 : Math.min(winners.length - 1, prev + 1)));
      } else if (e.key === 'Escape') {
        setShowRosterModal(false);
        setShowHistoryModal(false);
        setShowResetConfirm(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDrawNext, isRolling, showHistoryModal, showResetConfirm, showRosterModal, winners.length]);

  const toggleSound = () => {
    soundEngine.ensureContext();
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setMusicEnabled(next);
    soundEngine.setSfxEnabled(next);
    if (next) soundEngine.playClick();
  };

  const toggleFullscreen = () => {
    unlockAudio();
    soundEngine.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // 名單管理操作
  const handleReplaceCards = (importedCards) => {
    clearAllTimers();
    setDrawPhase('idle');
    setJustRevealed(false);
    setCards(importedCards);
    setWinners([]);
    setViewingIndex(null);
    setSettings((prev) => ({ ...prev, isDemoMode: false }));
  };

  const handleAppendCards = (importedCards) => {
    setCards((prev) => [...prev, ...importedCards]);
    setSettings((prev) => ({ ...prev, isDemoMode: false }));
  };

  const handleAddSingleCard = (card) => {
    setCards((prev) => [card, ...prev]);
    setSettings((prev) => ({ ...prev, isDemoMode: false }));
  };

  const handleUpdateCard = (id, patch) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    setWinners((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  const handleDeleteCard = (id) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleResetToDemo = () => {
    clearAllTimers();
    setDrawPhase('idle');
    setJustRevealed(false);
    setCards(DEMO_BLESSING_CARDS);
    setWinners([]);
    setViewingIndex(null);
    setSettings((prev) => ({ ...prev, isDemoMode: true }));
  };

  const confirmResetDraw = () => {
    clearAllTimers();
    soundEngine.playClick();
    setDrawPhase('idle');
    setJustRevealed(false);
    setWinners([]);
    setViewingIndex(null);
    setShowResetConfirm(false);
    setCustomEmote({
      anchor: 'santa',
      text: '🔄 已回到待機畫面，準備重新開抽囉！',
      id: Date.now()
    });
  };

  const handlePutBackWinner = (indexToRemove) => {
    setWinners((prev) => {
      const next = prev.filter((_, idx) => idx !== indexToRemove);
      setViewingIndex((cur) => {
        if (next.length === 0) return null;
        if (cur === null) return null;
        if (cur === indexToRemove) return Math.min(indexToRemove, next.length - 1);
        if (cur > indexToRemove) return cur - 1;
        return cur;
      });
      return next;
    });
  };

  const triggerQuip = (anchor, list, chime = false) => {
    unlockAudio();
    if (isRolling) return;
    if (chime) {
      soundEngine.playTreeChime();
    } else {
      soundEngine.playClick();
    }
    const text = list[Math.floor(Math.random() * list.length)];
    setCustomEmote({ anchor, text, id: Date.now() });
  };

  // 右側紅色立體點陣按鈕文案（完全移除按鈕下方副標文字！）
  let drawBtnText = '開始抽獎';
  if (isRolling) {
    drawBtnText = '抽卡中...';
  } else if (isAllDrawn) {
    drawBtnText = '已全數抽出';
  } else if (winners.length > 0) {
    drawBtnText = '抽下一位';
  }

  return (
    <div className="blessing-viewport" onClick={unlockAudio}>
      {/* 16:9 像素級鎖定比例舞台容器 (1024 x 576 座標系統) */}
      <div className="blessing-stage">
        {/* 底層：V5 平滑柔和夢幻藍紫夜空 + 16-bit 像素雙木屋森林 + 第 0 代清晰左卡 + 完整雙角點陣麋鹿攝影機 */}
        <img
          src="./assets/blessing/scene_clean.png?v=7"
          alt="AVer 2026 聖誕祝福抽獎場景"
          className="blessing-layer base-scene-img"
          draggable={false}
        />

        {/* 獨立高解析圖層：原廠企業標準平滑向量 AVer Logo（絕不點陣化！）與清晰微點陣 MERRY CHRISTMAS */}
        <img
          src="./assets/blessing/aver_logo.svg?v=5"
          alt="AVer"
          className="vector-overlay aver-plaque-vector"
          draggable={false}
        />
        <img
          src="./assets/blessing/merry_christmas.png?v=5"
          alt="MERRY CHRISTMAS"
          className="merry-crisp-overlay"
          draggable={false}
        />
        <img
          src="./assets/blessing/aver_logo_white.svg?v=5"
          alt=""
          className="vector-overlay aver-camera-vector"
          draggable={false}
        />

        {/* 中層：V3 像素動態場景引擎 */}
        <BlessingSceneCanvas
          isRolling={isRolling}
          justRevealed={justRevealed}
          revealSeq={revealSeq}
          customEmote={customEmote}
        />

        {/* ====================================================================
            頂部右上角精巧雪夜像素控制列（位於開闊的像素星空上方）
        ==================================================================== */}
        <div className="blessing-top-bar" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="snow-pill-btn is-roster"
            onClick={() => {
              soundEngine.playClick();
              setShowRosterModal(true);
            }}
            title="匯入員工手寫祝福卡片檔案 (CSV/Excel貼上) 或檢視名單 (快捷鍵 I)"
          >
            <PixelUiIcon name="gift" className="pill-px-icon" />
            <span>名單 ({cards.length})</span>
          </button>

          <button
            type="button"
            className="snow-pill-btn is-history"
            onClick={() => {
              soundEngine.playClick();
              setShowHistoryModal(true);
            }}
            title="檢視已中獎同仁清單、投影回看或匯出中獎名單 (快捷鍵 H)"
          >
            <PixelUiIcon name="party" className="pill-px-icon" />
            <span>紀錄 ({winners.length})</span>
          </button>

          {winners.length > 0 && (
            <button
              type="button"
              className="snow-pill-btn is-reset"
              onClick={() => {
                soundEngine.playClick();
                setShowResetConfirm(true);
              }}
              title="清空已抽獎紀錄並回到待機畫面（保留匯入的員工名單）"
            >
              <span>↻ 重抽</span>
            </button>
          )}

          <button
            type="button"
            className={`snow-pill-btn ${!soundOn ? 'is-muted' : ''}`}
            onClick={toggleSound}
            title={soundOn ? '關閉音樂與音效 (M)' : '開啟音樂與音效 (M)'}
          >
            <PixelUiIcon name={soundOn ? 'music' : 'mute'} className="pill-px-icon" />
            <span>{soundOn ? '聲音' : '靜音'}</span>
          </button>

          <button
            type="button"
            className="snow-pill-btn icon-only"
            onClick={toggleFullscreen}
            title={isFullscreen ? '退出全螢幕' : '切換全螢幕大螢幕投影'}
          >
            <PixelUiIcon name={isFullscreen ? 'exitFs' : 'tree'} className="pill-px-icon" />
            <span className="pill-fs-text">{isFullscreen ? '退出' : '全螢幕'}</span>
          </button>
        </div>

        {/* ====================================================================
            左側：大型像素聖誕祝福卡片內容區
        ==================================================================== */}
        <div
          className={`blessing-card-zone ${isRolling ? 'is-rolling' : ''} ${
            justRevealed ? 'is-revealed' : ''
          }`}
        >
          {/* 狀態 A：還沒抽卡前 — 100% 還原核准的 V3「聖誕祝福卡」俐落待機狀態 */}
          {isIdleBeforeDraw && (
            <div className="card-idle-layout">
              <div className="card-red-heading">聖誕祝福卡</div>

              <div className="card-envelope-stage is-centered-solo">
                <div className="envelope-golden-halo" aria-hidden="true" />
                <img
                  src="./assets/blessing/mystery_envelope.png?v=2"
                  alt="神秘聖誕祝福信封"
                  className="mystery-envelope-img is-solo-hero"
                  draggable={false}
                />
              </div>

              <div className="card-bottom-caption">按空白鍵也能抽獎</div>
            </div>
          )}

          {/* 狀態 B：抽獎進行中 — 多張聖誕祝福卡洗牌翻飛 → 金光幸運卡 3D 翻面（0% 劇透員工姓名！） */}
          {isRolling && (
            <div className="card-shuffle-layout">
              <div className="card-red-heading is-pulsing">
                {drawPhase === 'flipping' ? '幸運卡翻開！' : '挑選幸運卡...'}
              </div>

              <div className={`card-shuffle-arena phase-${drawPhase}`}>
                {/* 階段一：5 張像素聖誕卡交錯洗牌與 3D 翻動 */}
                {drawPhase === 'shuffling' && (
                  <div className="shuffle-deck-stage">
                    {SHUFFLE_DECK_CARDS.map((item, idx) => {
                      // 依 shuffleTick 動態變換每張卡片的前後順序，創造連續翻頁洗牌的實體卡片感！
                      const slot = (idx + shuffleTick) % SHUFFLE_DECK_CARDS.length;
                      return (
                        <div
                          key={item.id}
                          className={`pixel-mini-card ${item.theme} slot-${slot}`}
                        >
                          <div className="mini-card-inner-frame">
                            <span className="mini-card-corner tl">✦</span>
                            <span className="mini-card-corner br">✦</span>
                            <span className="mini-card-emblem">{item.badge}</span>
                            <span className="mini-card-tag">{item.label}</span>
                          </div>
                        </div>
                      );
                    })}
                    <PixelSparkle className="shuffle-spark sp-1" />
                    <PixelSparkle className="shuffle-spark sp-2" />
                    <PixelSparkle className="shuffle-spark sp-3" />
                  </div>
                )}

                {/* 階段二：抽出一張發光金色神秘祝福卡放大並 3D 翻面揭曉 */}
                {drawPhase === 'flipping' && (
                  <div className="chosen-card-flip-stage">
                    <div className="chosen-card-burst" aria-hidden="true" />
                    <div className="chosen-gold-card">
                      <img
                        src="./assets/blessing/mystery_envelope.png?v=2"
                        alt=""
                        className="chosen-envelope-icon"
                        draggable={false}
                      />
                    </div>
                  </div>
                )}

                <div className="shuffle-status-dots">
                  <span className="dot d1" />
                  <span className="dot d2" />
                  <span className="dot d3" />
                </div>
              </div>

              <div className="card-bottom-caption">
                {settings.isDemoMode ? '示範資料' : `共 ${cards.length} 份聖誕祝福`}
              </div>
            </div>
          )}

          {/* 狀態 C：3D 翻開正面定格揭曉中獎同仁的祝福卡片 */}
          {!isRolling && activeWinner && (
            <div
              className="card-revealed-layout"
              key={`${activeWinner.id}-${revealSeq}-${viewingIndex}`}
            >
              <div className="card-red-heading">恭喜中獎！</div>

              <div className="card-winner-identity">
                <div className={`card-winner-name ${getNameSizeClass(activeWinner.name)}`}>
                  {activeWinner.name}
                </div>
                <div className="card-winner-dept">{activeWinner.department}</div>
              </div>

              <div className="card-dotted-divider" aria-hidden="true" />

              <div className="card-blessing-section">
                <div className="card-blessing-subtitle">聖誕祝福</div>
                <div
                  className={`card-blessing-message ${getMessageSizeClass(activeWinner.message)}`}
                >
                  {activeWinner.message}
                </div>
              </div>

              <div className="card-bottom-caption">
                {settings.isDemoMode ? '示範資料' : '\u00A0'}
              </div>
            </div>
          )}
        </div>

        {/* ====================================================================
            右側：V3 下沉中軸對齊之 16-bit 點陣紅色立體抽獎按鈕（已移除下方副標文字！）
        ==================================================================== */}
        <div className="blessing-action-zone" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`blessing-draw-btn ${isRolling ? 'is-rolling' : ''} ${
              isAllDrawn ? 'is-finished' : ''
            }`}
            onClick={handleDrawNext}
            disabled={isRolling}
          >
            <img
              src="./assets/blessing/btn_draw_blank.png?v=3"
              alt=""
              className="blessing-draw-btn-bg"
              draggable={false}
            />
            <span className="blessing-draw-btn-label">{drawBtnText}</span>
          </button>
        </div>

        {/* ====================================================================
            V3 場景互動彩蛋熱區（聖誕老人、麋鹿、AVer 攝影機、左右雙原木小木屋）
        ==================================================================== */}
        <div
          className="blessing-hotspot hotspot-santa"
          onClick={(e) => {
            e.stopPropagation();
            triggerQuip('santa', SANTA_QUIPS);
          }}
          title="🎅 點擊跟聖誕老人打招呼！"
        />
        <div
          className="blessing-hotspot hotspot-reindeer"
          onClick={(e) => {
            e.stopPropagation();
            triggerQuip('reindeer', REINDEER_QUIPS);
          }}
          title="🦌 點擊摸摸紅鼻子麋鹿！"
        />
        <div
          className="blessing-hotspot hotspot-camera"
          onClick={(e) => {
            e.stopPropagation();
            if (!isRolling) {
              setJustRevealed(true);
              setRevealSeq((s) => s + 1);
              triggerQuip('camera', CAMERA_QUIPS);
            }
          }}
          title="📸 點擊讓 AVer 攝影機喀擦閃光！"
        />
        <div
          className="blessing-hotspot hotspot-cabin-left"
          onClick={(e) => {
            e.stopPropagation();
            triggerQuip('cabin', CABIN_QUIPS, true);
          }}
          title="🏠 點擊左側森林小木屋聽聖誕風鈴！"
        />
        <div
          className="blessing-hotspot hotspot-cabin-right"
          onClick={(e) => {
            e.stopPropagation();
            triggerQuip('camera', CABIN_QUIPS, true);
          }}
          title="🏠 點擊右側原木小木屋聽聖誕風鈴！"
        />
      </div>

      {/* ====================================================================
          彈出視窗：員工卡片名單管理 & CSV / Excel 匯入
      ==================================================================== */}
      <BlessingRosterModal
        isOpen={showRosterModal}
        initialTab={previewMode === 'roster_list' ? 'list' : 'import'}
        onClose={() => setShowRosterModal(false)}
        cards={cards}
        drawnIds={winners.map((w) => w.id)}
        isDemoMode={settings.isDemoMode}
        allowRepeat={settings.allowRepeat}
        onReplaceCards={handleReplaceCards}
        onAppendCards={handleAppendCards}
        onUpdateCard={handleUpdateCard}
        onDeleteCard={handleDeleteCard}
        onAddSingleCard={handleAddSingleCard}
        onResetToDemo={handleResetToDemo}
      />

      {/* ====================================================================
          彈出視窗：已中獎同仁紀錄 & 大螢幕投影回看
      ==================================================================== */}
      <BlessingHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        winners={winners}
        totalCards={cards.length}
        activeHistoryIndex={viewingIndex}
        onSelectWinnerToDisplay={(idx) => {
          setViewingIndex(idx);
          setJustRevealed(true);
          setRevealSeq((s) => s + 1);
        }}
        onPutBackWinner={handlePutBackWinner}
      />

      {/* ====================================================================
          彈出視窗：重新開始抽獎防誤觸確認
      ==================================================================== */}
      {showResetConfirm && (
        <div className="blessing-modal-backdrop" onClick={() => setShowResetConfirm(false)}>
          <div
            className="blessing-modal-card confirm-blessing-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="blessing-modal-header">
              <div className="blessing-modal-title">
                <PixelUiIcon name="warn" className="blessing-modal-icon" />
                <span>確定要重新開始抽獎嗎？</span>
              </div>
            </div>
            <p className="confirm-blessing-desc">
              目前已抽出 <strong>{winners.length}</strong> 位幸運同仁。
              <br />
              重新開始會清空本次已中獎紀錄並回到「聖誕祝福卡」待機畫面，
              <br />
              <strong>已匯入的 {cards.length} 份員工祝福卡片名單會完整保留</strong>。
            </p>
            <div className="confirm-blessing-actions">
              <button
                type="button"
                className="snow-btn"
                onClick={() => {
                  soundEngine.playClick();
                  setShowResetConfirm(false);
                }}
              >
                取消返回
              </button>
              <button type="button" className="snow-btn is-danger" onClick={confirmResetDraw}>
                確定重抽
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
