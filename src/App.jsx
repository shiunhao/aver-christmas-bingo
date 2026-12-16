import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import LivingSceneCanvas from './components/LivingSceneCanvas';
import HistoryModal from './components/HistoryModal';
import BingoCelebrationModal from './components/BingoCelebrationModal';
import QrCodeModal from './components/QrCodeModal';
import TopLineOrnament from './components/TopLineOrnament';
import { PixelSparkle, PixelUiIcon } from './components/PixelOrnamentArt';
import { soundEngine } from './utils/soundEngine';
import { getBingoLetter, getNumberPhrase } from './utils/christmasPhrases';
import {
  resetAllGameAndCardsToNewRound,
  clearAllPlayersMarksOnly,
  syncDrawnNumbersToCloud
} from './services/cardClaimService';
import { isFirebaseConfigured } from './config/firebaseConfig';
import {
  isAdminPinUnlocked,
  verifyAndUnlockAdminPin,
  lockAdminPin
} from './config/accessGuard';

const STORAGE_KEY = 'aver_xmas_bingo_drawn_v1';
const BINGO_FRESH_RESET_KEY = 'aver_xmas_bingo_reset_tag';
const BINGO_FRESH_RESET_VAL = '20261216_1140';
const TOTAL_NUMBERS = 75;
const BOARD_PAGE_SIZE = 50;

const CHAR_GREETINGS = {
  0: [
    '☕ 喝杯熱可可，下一個號碼一定中！',
    '🎄 祝 AVer 夥伴們聖誕快樂、年終滿滿！',
    '✨ 聽說微笑的人特別容易連成賓果喔！'
  ],
  1: [
    '🎅 嘿嘿！我的聖誕帽有沒有帶來好運？',
    '🔥 坐壁爐旁邊超暖的，大獎快開出來吧！',
    '🥁 準備好喊 BINGO 了嗎？全場聽牌中！'
  ],
  2: [
    '🎄 祝大家聖誕快樂，今年平安順心、好運滿滿！',
    '✨ 願這份溫暖的聖誕祝福，為你帶來連連好運！',
    '❄️ 聖誕佳節愉快！祝大家幸福美滿、驚喜抽不完！'
  ]
};

export default function App() {
  // 已開出的號碼陣列 (依開出先後順序儲存；開演前一次性歸零清除預演殘留，後續重整 100% 保留正式進度)
  const [drawnNumbers, setDrawnNumbers] = useState(() => {
    try {
      if (localStorage.getItem(BINGO_FRESH_RESET_KEY) !== BINGO_FRESH_RESET_VAL) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.setItem(BINGO_FRESH_RESET_KEY, BINGO_FRESH_RESET_VAL);
        return [];
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every((n) => Number.isInteger(n) && n >= 1 && n <= 75)) {
          return parsed;
        }
      }
    } catch {
      // 忽略讀取錯誤
    }
    return [];
  });

  // 當前黑板顯示的數字 (滾動時為跳動數字，平時為最新開出號碼)
  const [displayNumber, setDisplayNumber] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [justRevealed, setJustRevealed] = useState(false);

  // 音訊與全螢幕控制狀態 (語音報號一律關閉)
  const [musicOn, setMusicOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 彈窗與右上角「已開號碼」翻頁狀態
  const [boardPage, setBoardPage] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [inspectCardNo, setInspectCardNo] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetPhonesToo, setResetPhonesToo] = useState(true);
  const [isResettingCloud, setIsResettingCloud] = useState(false);
  const [isClearingMarksOnly, setIsClearingMarksOnly] = useState(false);
  const [clearMarksFeedback, setClearMarksFeedback] = useState('');
  const [adminUnlocked, setAdminUnlocked] = useState(() => isAdminPinUnlocked());
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState('');
  const [showBingoModal, setShowBingoModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // 場景互動彩蛋狀態
  const [fireBoost, setFireBoost] = useState(0);
  const [treeBoost, setTreeBoost] = useState(0);
  const [customEmote, setCustomEmote] = useState(null);
  const [showPhraseToast, setShowPhraseToast] = useState(true);

  const rollTimerRef = useRef(null);
  const skipNextLocalSaveRef = useRef(false);
  const initialSyncedRef = useRef(false);

  // 同步儲存至本機 localStorage，自動翻至最新生長頁，並同步已開出號碼至 Firestore 供手機嚴格把關未開號碼
  useEffect(() => {
    if (skipNextLocalSaveRef.current) {
      skipNextLocalSaveRef.current = false;
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(drawnNumbers));
      } catch {
        // 忽略寫入錯誤
      }
      if (initialSyncedRef.current || drawnNumbers.length > 0) {
        syncDrawnNumbersToCloud(drawnNumbers);
      }
    }
    initialSyncedRef.current = true;
    const latestPage =
      drawnNumbers.length > 0 ? Math.floor((drawnNumbers.length - 1) / BOARD_PAGE_SIZE) : 0;
    setBoardPage(latestPage);
  }, [drawnNumbers]);

  // 監聽同瀏覽器其他主網分頁的 storage 變更，雙向即時同步開獎紀錄，防止多開視窗互相覆寫
  useEffect(() => {
    const onStorage = (ev) => {
      if (ev.key !== STORAGE_KEY) return;
      try {
        const parsed = ev.newValue ? JSON.parse(ev.newValue) : [];
        if (
          Array.isArray(parsed) &&
          parsed.every((n) => Number.isInteger(n) && n >= 1 && n <= 75)
        ) {
          skipNextLocalSaveRef.current = true;
          setDrawnNumbers(parsed);
          setDisplayNumber(parsed.length > 0 ? parsed[parsed.length - 1] : null);
        }
      } catch {
        // 忽略解析錯誤
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // 監聽全螢幕狀態變化（嵌入導播時同步外層導播的全螢幕狀態，避免雙重 iframe 劫持）
  const isEmbeddedInDirector = typeof window !== 'undefined' && window.self !== window.top;
  const directorActiveRef = useRef(!isEmbeddedInDirector);

  useEffect(() => {
    const handleFsChange = () => {
      if (!isEmbeddedInDirector) {
        setIsFullscreen(Boolean(document.fullscreenElement));
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, [isEmbeddedInDirector]);

  // 監聽來自雙螢幕導播系統 (DirectorApp) 之音控與全螢幕同步指令：切進賓果頁自動開啟音樂，切離開立刻靜止背景音樂（進度 100% 保留）
  useEffect(() => {
    const onDirectorMsg = (e) => {
      const data = e.data;
      if (!data) return;
      if (data.type === 'DIRECTOR_FS_STATE') {
        setIsFullscreen(Boolean(data.isFullscreen));
        return;
      }
      if (data.type !== 'DIRECTOR_BINGO_CMD') return;
      if (typeof data.volume === 'number') {
        soundEngine.setVolume(data.volume);
      }
      if (data.cmd === 'enter') {
        directorActiveRef.current = true;
        setMusicOn(true);
        setSfxOn(true);
        soundEngine.ensureContext();
        soundEngine.setSfxEnabled(true);
        soundEngine.setMusicEnabled(true);
      } else if (data.cmd === 'leave') {
        directorActiveRef.current = false;
        soundEngine.suspendForLeave();
      } else if (data.cmd === 'set-muted') {
        const enabled = !data.muted && directorActiveRef.current;
        setMusicOn(enabled);
        if (enabled) {
          soundEngine.ensureContext();
          soundEngine.setMusicEnabled(true);
        } else {
          soundEngine.stopMusic();
        }
      } else if (data.cmd === 'set-volume') {
        if (typeof data.volume === 'number') {
          soundEngine.setVolume(data.volume);
        }
      } else if (data.cmd === 'toggle-qr') {
        soundEngine.playClick();
        setShowQrModal((prev) => !prev);
      } else if (data.cmd === 'open-qr') {
        soundEngine.playClick();
        setShowQrModal(true);
      } else if (data.cmd === 'close-qr') {
        setShowQrModal(false);
      }
    };
    window.addEventListener('message', onDirectorMsg);
    return () => window.removeEventListener('message', onDirectorMsg);
  }, []);

  // 將 QR Code 彈窗開關狀態雙向即時回報外層導播系統，讓筆電後台遙控鈕即時顯示「呼叫／關閉」狀態
  useEffect(() => {
    if (!isEmbeddedInDirector) return;
    try {
      window.parent?.postMessage({ type: 'BINGO_QR_STATE', open: showQrModal }, '*');
    } catch {
      // 忽略跨窗傳訊錯誤
    }
  }, [isEmbeddedInDirector, showQrModal]);

  // 首次使用者互動時自動喚醒 Web Audio 背景音樂（嵌入導播且非本頁時鎖定不發聲）
  const unlockAudio = useCallback(() => {
    if (!directorActiveRef.current) return;
    soundEngine.ensureContext();
    if (musicOn && !soundEngine.isPlayingMusic) {
      soundEngine.startMusic();
    }
  }, [musicOn]);

  // 亂數抽取下一號 (1 ~ 75 不重複)
  const handleDrawNext = useCallback(() => {
    unlockAudio();
    if (isRolling) return;

    const drawnSet = new Set(drawnNumbers);
    const remaining = [];
    for (let i = 1; i <= TOTAL_NUMBERS; i++) {
      if (!drawnSet.has(i)) remaining.push(i);
    }

    if (remaining.length === 0) {
      setShowHistory(true);
      return;
    }

    // 使用加密級或高品質亂數選出中獎號碼
    const randomIndex = Math.floor(Math.random() * remaining.length);
    const targetNumber = remaining[randomIndex];

    setIsRolling(true);
    setJustRevealed(false);

    // 設計由快轉慢的滾輪跳動步數 (共 16 步，總長約 1.15 秒)
    const totalSteps = 16;
    let step = 0;

    const runStep = () => {
      step += 1;
      const progress = step / totalSteps;

      if (step < totalSteps) {
        // 隨機顯示尚未開出的號碼 (若只剩 1 號則在 1~75 間跳動營造視覺感)
        const pool = remaining.length > 1 ? remaining : Array.from({ length: 75 }, (_, idx) => idx + 1);
        const tempNum = pool[Math.floor(Math.random() * pool.length)];
        setDisplayNumber(tempNum);
        soundEngine.playTick(progress);

        // Easing 減速間隔：從 42ms 漸增到 145ms
        const nextDelay = Math.round(42 + Math.pow(progress, 2.1) * 110);
        rollTimerRef.current = setTimeout(runStep, nextDelay);
      } else {
        // 定格開出最終號碼，同步寫入雲端 games/current.drawnNumbers 供全場手機把關未開號碼
        setDisplayNumber(targetNumber);
        const nextDrawnList = [...drawnNumbers, targetNumber];
        setDrawnNumbers(nextDrawnList);
        setIsRolling(false);
        setJustRevealed(true);
        soundEngine.playDrawReveal();

        // 輕量星塵紙花從黑板中央噴發
        confetti({
          particleCount: 28,
          spread: 62,
          origin: { x: 0.5, y: 0.48 },
          colors: ['#ffd700', '#ff4d4d', '#ffffff', '#7dff8b'],
          scalar: 0.85
        });
      }
    };

    runStep();
  }, [drawnNumbers, isRolling, unlockAudio]);

  // 清除定時器
  useEffect(() => {
    return () => {
      if (rollTimerRef.current) clearTimeout(rollTimerRef.current);
    };
  }, []);

  // 鍵盤快捷鍵支援 (空白鍵抽號、H 開啟歷史盤面、B 慶祝煙火、ESC 關閉視窗；嵌入導播時同步轉發切景與全螢幕熱鍵)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // ESC 一律優先允許關閉彈窗（即使游標停在驗獎卡號或 PIN 輸入框中也能秒關）
      if (e.key === 'Escape') {
        setShowHistory(false);
        if (!isResettingCloud && !isClearingMarksOnly) {
          setShowResetConfirm(false);
          setClearMarksFeedback('');
        }
        setShowBingoModal(false);
        setShowQrModal(false);
        return;
      }

      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      const hasOpenModal = showHistory || showResetConfirm || showBingoModal || showQrModal;
      if (
        isEmbeddedInDirector &&
        !hasOpenModal &&
        (/^[0-9=\\-]$/.test(e.key) || e.key === 'm' || e.key === 'M' || e.key === 'f' || e.key === 'F')
      ) {
        e.preventDefault();
        try {
          window.parent?.postMessage({ type: 'DIRECTOR_HOTKEY', key: e.key }, '*');
        } catch {
          // 忽略跨窗傳訊錯誤
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!hasOpenModal) {
          handleDrawNext();
        }
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        soundEngine.playClick();
        setShowHistory((prev) => !prev);
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        soundEngine.playClick();
        setShowQrModal((prev) => !prev);
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        soundEngine.playBingoFanfare();
        setShowBingoModal(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEmbeddedInDirector, handleDrawNext, showHistory, showResetConfirm, showBingoModal, showQrModal, isResettingCloud, isClearingMarksOnly]);

  // 一鍵同步切換背景音樂與互動音效
  const audioOn = musicOn || sfxOn;
  const toggleAllAudio = () => {
    soundEngine.ensureContext();
    const next = !(musicOn || sfxOn);
    setMusicOn(next);
    setSfxOn(next);
    soundEngine.setMusicEnabled(next);
    soundEngine.setSfxEnabled(next);
    if (next) soundEngine.playClick();
  };

  // 切換全螢幕（嵌入導播時委派外層導播大螢幕統一進出全螢幕，杜絕 iframe 單獨全螢幕蓋住導播選單與轉場）
  const toggleFullscreen = () => {
    unlockAudio();
    soundEngine.playClick();
    if (isEmbeddedInDirector) {
      try {
        window.parent?.postMessage({ type: 'DIRECTOR_TOGGLE_FULLSCREEN' }, '*');
      } catch {
        // 忽略跨窗錯誤
      }
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // 驗證福委管理 PIN 碼（本機驗證一次即記住，防止外人或同事誤觸全場雲端重置）
  const handleUnlockAdminPin = (e) => {
    if (e) e.preventDefault();
    soundEngine.playClick();
    if (verifyAndUnlockAdminPin(adminPinInput)) {
      setAdminUnlocked(true);
      setAdminPinInput('');
      setAdminPinError('');
    } else {
      setAdminPinError('❌ 福委管理密碼錯誤，無法執行全場手機雲端操作');
    }
  };

  // 方案 B：一鍵清空全場手機誤點紅格，但 100% 保留所有同仁提早領好的卡號（不影響主畫面開獎紀錄）
  const handleClearAllPhonesMarksOnly = async () => {
    if (isClearingMarksOnly || isResettingCloud) return;
    if (!adminUnlocked) {
      setAdminPinError('🔒 請先輸入福委管理密碼解鎖後，再操作全場手機清空');
      return;
    }
    soundEngine.playClick();
    setIsClearingMarksOnly(true);
    setClearMarksFeedback('');
    try {
      const res = await clearAllPlayersMarksOnly();
      if (res && res.ok) {
        setShowResetConfirm(false);
        setClearMarksFeedback('');
        setCustomEmote({
          char: 1,
          text: `🧹 已清空全場手機紅格（共 ${res.clearedCards} 張已領卡）！原卡號全部保留！`,
          id: Date.now()
        });
      } else {
        setClearMarksFeedback('目前未連網或雲端逾時，無法遠端同步；請口頭提醒同仁直接點擊手機上誤點的格子取消即可（大螢幕戰況不受亂點影響）');
      }
    } finally {
      setIsClearingMarksOnly(false);
    }
  };

  // 確認重新開始（同時支援一鍵重置所有手機端賓果卡與雲端卡池）
  const confirmReset = async () => {
    if (isResettingCloud || isClearingMarksOnly) return;
    if (resetPhonesToo && isFirebaseConfigured() && !adminUnlocked) {
      setAdminPinError('🔒 勾選「同步重置全場手機」須先輸入福委管理密碼解鎖（或取消勾選僅重置本機畫面）');
      return;
    }
    if (rollTimerRef.current) clearTimeout(rollTimerRef.current);
    soundEngine.playClick();

    let cloudResetOk = false;
    if (resetPhonesToo && isFirebaseConfigured()) {
      setIsResettingCloud(true);
      setClearMarksFeedback('');
      try {
        await resetAllGameAndCardsToNewRound();
        cloudResetOk = true;
      } catch (err) {
        console.warn('雲端與手機卡片重置失敗或逾時：', err);
        setClearMarksFeedback(
          '⚠️ 雲端重置逾時或目前無網路，尚未同步重置全場手機！請檢查網路後重試，或取消勾選「同步重置」僅清空本機開獎紀錄。'
        );
        return;
      } finally {
        setIsResettingCloud(false);
      }
    }

    setIsRolling(false);
    setJustRevealed(false);
    setDrawnNumbers([]);
    setDisplayNumber(null);
    setShowResetConfirm(false);
    setCustomEmote({
      char: 1,
      text: cloudResetOk
        ? '🔄 全場已開局！所有手機卡片皆已同步重置！'
        : '🔄 新的一局開始囉！祝大家好運！',
      id: Date.now()
    });
  };

  // 觸發角色彩蛋對話
  const handleCharacterClick = (charIndex) => {
    unlockAudio();
    soundEngine.playClick();
    const list = CHAR_GREETINGS[charIndex] || CHAR_GREETINGS[0];
    const msg = list[Math.floor(Math.random() * list.length)];
    setCustomEmote({ char: charIndex, text: msg, id: Date.now() });
  };

  // 點擊壁爐柴火彩蛋
  const handleFireplaceClick = () => {
    unlockAudio();
    soundEngine.playClick();
    setFireBoost(Date.now());
    setCustomEmote({ char: 0, text: '🔥 爐火旺起來了！大獎要出爐囉！', id: Date.now() });
  };

  // 點擊聖誕樹彩蛋
  const handleTreeClick = () => {
    unlockAudio();
    soundEngine.playTreeChime();
    setTreeBoost(Date.now());
    setCustomEmote({ char: 2, text: '🌟 聖誕樹星光閃耀！好運連連！', id: Date.now() });
  };

  const latestNumber = drawnNumbers.length > 0 ? drawnNumbers[drawnNumbers.length - 1] : null;
  const activeNumber = isRolling ? displayNumber : latestNumber;
  const drawCount = drawnNumbers.length;
  const isAllDrawn = drawCount >= TOTAL_NUMBERS && !isRolling;

  // 左側「已開號碼」動態生長板（5 欄 × 最多 10 排 = 單頁 50 顆，按開出順序一格格往下長，滿 50 顆再換頁）
  const totalBoardPages = Math.max(1, Math.ceil(drawnNumbers.length / BOARD_PAGE_SIZE));
  const safeBoardPage = Math.min(boardPage, totalBoardPages - 1);
  const currentBoardNumbers = drawnNumbers.slice(
    safeBoardPage * BOARD_PAGE_SIZE,
    safeBoardPage * BOARD_PAGE_SIZE + BOARD_PAGE_SIZE
  );

  return (
    <div className="app-viewport" onClick={unlockAudio}>
      {/* 16:9 像素級鎖定比例舞台容器 (1024 x 576 座標空間) */}
      <div className="stage-container">
        {/* 底層：無字乾淨背景圖 (v6：全中軸 X=510 對齊、男生周邊木牆修復、完整窗框與斜角積雪) */}
        <img
          src="./assets/scene_clean.png?v=6"
          alt="AVer 聖誕幸運賓果場景"
          className="scene-layer base-scene-img"
          draggable={false}
        />

        {/* 中層：動態像素粒子與角色自然微動作引擎 */}
        <LivingSceneCanvas
          isRolling={isRolling}
          justRevealed={justRevealed}
          fireBoost={fireBoost}
          treeBoost={treeBoost}
          customEmote={customEmote}
        />

        {/* ====================================================================
            頂層：左側 5 欄動態向下生長「已開號碼」板（50 顆再換頁）＋ 右側戰況板在上、三鈕在下遠離頂部 Hover Menu
        ==================================================================== */}

        {/* 左上角：動態逐排向下生長「已開號碼」板（每滿 5 顆長 1 排，單頁最多 50 顆再換頁） */}
        <div
          className="top-left-drawn-board"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playClick();
            setShowHistory(true);
          }}
          title="點擊展開 1~75 號完整對獎大盤面 (快捷鍵 H)"
        >
          <div className="drawn-board-header">
            <span className="drawn-board-title">已開號碼</span>
            {drawCount > BOARD_PAGE_SIZE && (
              <div className="drawn-board-pager" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="drawn-pager-btn"
                  disabled={safeBoardPage <= 0}
                  onClick={() => {
                    soundEngine.playClick();
                    setBoardPage((p) => Math.max(0, p - 1));
                  }}
                  aria-label="上一頁（第 1～50 顆）"
                >
                  ◀
                </button>
                <span className="drawn-pager-text">
                  {safeBoardPage + 1}/{totalBoardPages}
                </span>
                <button
                  type="button"
                  className="drawn-pager-btn"
                  disabled={safeBoardPage >= totalBoardPages - 1}
                  onClick={() => {
                    soundEngine.playClick();
                    setBoardPage((p) => Math.min(totalBoardPages - 1, p + 1));
                  }}
                  aria-label="下一頁（第 51 顆之後）"
                >
                  ▶
                </button>
              </div>
            )}
          </div>

          <div className="drawn-board-body">
            {drawCount === 0 ? (
              <div className="drawn-board-empty">
                <PixelSparkle className="drawn-empty-star" />
                <div className="drawn-empty-title">等待開獎中</div>
                <div className="drawn-empty-sub">抽出號碼將即時顯示於此</div>
              </div>
            ) : (
              <div className="drawn-board-grid">
                {currentBoardNumbers.map((num) => {
                  const isLatest = num === latestNumber;
                  return (
                    <div
                      key={num}
                      className={`drawn-num-cell ${isLatest ? 'is-latest' : ''}`}
                    >
                      {String(num).padStart(2, '0')}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 右上角第 1 排：聖誕金鈴鐺・馴鹿・聖誕老人最高連線數動態掛飾 */}
        <TopLineOrnament
          drawnNumbers={drawnNumbers}
          isRolling={isRolling}
          onInspectCard={(cardNo) => {
            setInspectCardNo(cardNo);
            setShowHistory(true);
          }}
        />

        {/* 右上角第 2 排（戰況板正下方，徹底遠離頂部 Hover Dock 熱區）：掃碼領卡 (Q) ／ 聲音開關 ／ 全螢幕 */}
        <div className="host-top-right-controls" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="quick-pill qr-pill"
            onClick={() => {
              soundEngine.playClick();
              setShowQrModal(true);
            }}
            title="展開大螢幕 QR Code 讓全場掃描領取專屬賓果卡 (快捷鍵 Q)"
          >
            <PixelUiIcon name="phone" className="quick-pill-icon" />
            <span>掃碼領卡 (Q)</span>
          </button>
          <button
            type="button"
            className={`media-pill ${!audioOn ? 'is-off' : ''}`}
            onClick={() => toggleAllAudio()}
            title="一鍵開關背景音樂與互動音效"
          >
            <PixelUiIcon name={audioOn ? 'soundOn' : 'mute'} className="media-pill-icon" />
            <span>{audioOn ? '聲音 開' : '聲音 關'}</span>
          </button>
          <button
            type="button"
            className={`media-pill ${isFullscreen ? 'is-active' : ''}`}
            onClick={() => toggleFullscreen()}
            title="切換全螢幕投影模式 (F11)"
          >
            <PixelUiIcon name={isFullscreen ? 'exitFs' : 'fullscreen'} className="media-pill-icon" />
            <span>{isFullscreen ? '退出全螢幕' : '全螢幕'}</span>
          </button>
        </div>

        {/* 2. 中央黑板顯示區 (座標 x=384..617, y=199..362) */}
        <div
          className={`chalkboard-zone ${isRolling ? 'rolling' : ''} ${
            justRevealed ? 'revealed' : ''
          }`}
          onClick={(e) => {
            e.stopPropagation();
            setShowPhraseToast((prev) => !prev);
          }}
          title="點擊可切換顯示聖誕吉祥話提示"
        >
          <div className="chalk-header">
            <PixelSparkle className="chalk-star" />
            <span className="chalk-title-text">
              {isRolling ? '幸運開獎中' : activeNumber !== null ? '最新開出' : '準備開獎'}
            </span>
            <PixelSparkle className="chalk-star" />
          </div>

          <div className="chalk-number-wrap">
            {activeNumber !== null ? (
              <span className="chalk-big-number" key={isRolling ? `r-${activeNumber}` : `f-${activeNumber}`}>
                {activeNumber}
              </span>
            ) : (
              <span className="chalk-ready-number">1~75</span>
            )}
          </div>

          <div className="chalk-footer">
            {isRolling ? (
              <span>— 正在抽出第 {drawCount + 1} 個號碼 —</span>
            ) : drawCount > 0 ? (
              <span>
                — 第 {drawCount} 次開獎（{getBingoLetter(activeNumber)}區）—
              </span>
            ) : (
              <span>— 點擊下方按鈕開始抽號 —</span>
            )}
          </div>

          {/* 吉祥話小橫幅 (開出號碼後浮現，幫助主持人串場) */}
          {!isRolling && activeNumber !== null && showPhraseToast && (
            <div className="chalk-phrase-badge">
              {getNumberPhrase(activeNumber)}
            </div>
          )}
        </div>

        {/* 3. 中央下方主抽號按鈕「抽下一號 ▶」與「空白鍵也能抽號」 */}
        <div className="draw-action-zone" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`pixel-draw-button ${isRolling ? 'is-rolling' : ''} ${
              isAllDrawn ? 'is-finished' : ''
            }`}
            onClick={handleDrawNext}
            disabled={isRolling}
          >
            <img
              src="./assets/btn_draw_blank.png?v=3"
              alt=""
              className="draw-btn-bg"
              draggable={false}
            />
            <span className="draw-btn-label">
              {isRolling ? (
                <>
                  <span>開獎中...</span>
                  <PixelSparkle className="draw-rolling-sparkle" />
                </>
              ) : isAllDrawn ? (
                <>
                  <PixelUiIcon name="gift" className="draw-done-icon" />
                  <span>已全數開出</span>
                </>
              ) : (
                <>
                  <span>抽下一號</span>
                  <span className="draw-arrow">
                    <PixelUiIcon name="playArrow" className="draw-arrow-svg" />
                  </span>
                </>
              )}
            </span>
          </button>

          <div className="spacebar-hint">
            {isAllDrawn ? '點擊按鈕檢視全部 75 號紀錄' : '空白鍵也能抽號'}
          </div>
        </div>

        {/* 4. 左下角「↻ 重新開始」按鈕 (座標 x=20..154, y=514..556) */}
        <button
          type="button"
          className="bottom-left-restart-btn"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playClick();
            setShowResetConfirm(true);
          }}
          title="清空已開出號碼，並可同步重置所有手機卡片開啟新一局"
        />

        {/* 5. 右下角「禮物盒 + 已開號碼 X / 75 ▶」木牌 (座標 x=806..996, y=476..558) */}
        <button
          type="button"
          className="bottom-right-history-btn"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playClick();
            setShowHistory(true);
          }}
          title="點擊展開 1~75 號完整對獎大盤面與開獎順序 (快捷鍵 H)"
        >
          <div className="parchment-text-area">
            <span className="parchment-title">已開號碼</span>
            <span className="parchment-count">
              {drawCount} / {TOTAL_NUMBERS}
            </span>
          </div>
        </button>

        {/* 6. 場景互動彩蛋熱區 (壁爐、聖誕樹、三位角色) */}
        <div
          className="hotspot hotspot-fireplace"
          onClick={(e) => {
            e.stopPropagation();
            handleFireplaceClick();
          }}
          title="🔥 點擊添柴火，讓火勢更旺！"
        />
        <div
          className="hotspot hotspot-girl"
          onClick={(e) => {
            e.stopPropagation();
            handleCharacterClick(0);
          }}
          title="💬 點擊與左方夥伴打招呼"
        />
        <div
          className="hotspot hotspot-boy-mid"
          onClick={(e) => {
            e.stopPropagation();
            handleCharacterClick(1);
          }}
          title="💬 點擊與戴聖誕帽的夥伴打招呼"
        />
        <div
          className="hotspot hotspot-boy-right"
          onClick={(e) => {
            e.stopPropagation();
            handleCharacterClick(2);
          }}
          title="💬 點擊與窗邊夥伴打招呼"
        />
        <div
          className="hotspot hotspot-tree"
          onClick={(e) => {
            e.stopPropagation();
            handleTreeClick();
          }}
          title="🎄 點擊點亮聖誕樹星芒！"
        />
      </div>

      {/* ====================================================================
          彈出視窗：1~75 號對獎大盤面 & 歷史紀錄
      ==================================================================== */}
      <HistoryModal
        isOpen={showHistory}
        onClose={() => {
          setShowHistory(false);
          setInspectCardNo('');
        }}
        drawnNumbers={drawnNumbers}
        initialCardNo={inspectCardNo}
        onTriggerBingo={() => {
          soundEngine.playBingoFanfare();
          setShowBingoModal(true);
        }}
      />

      {/* ====================================================================
          彈出視窗：重新開始／清空全場紅格防誤觸確認視窗
      ==================================================================== */}
      {showResetConfirm && (
        <div
          className="pixel-modal-backdrop"
          onClick={() => {
            if (!isResettingCloud && !isClearingMarksOnly) {
              setShowResetConfirm(false);
              setClearMarksFeedback('');
            }
          }}
        >
          <div className="pixel-modal-card confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pixel-modal-header">
              <div className="pixel-modal-title">
                <PixelUiIcon name="warn" className="modal-title-pixel-icon" />
                <span>局次控制與手機清場確認</span>
              </div>
            </div>

            {/* 福委 PIN 碼管理鎖：未解鎖前禁止觸發任何廣播影響 300 支手機的雲端操作 */}
            {isFirebaseConfigured() && (
              <div className={`admin-pin-guard-bar ${adminUnlocked ? 'is-unlocked' : ''}`}>
                {adminUnlocked ? (
                  <div className="admin-pin-unlocked-row">
                    <span>🔓 已通過福委管理驗證（本機全程記住）</span>
                    <button
                      type="button"
                      className="admin-relock-btn"
                      onClick={() => {
                        lockAdminPin();
                        setAdminUnlocked(false);
                        setAdminPinError('');
                      }}
                    >
                      🔒 重新上鎖
                    </button>
                  </div>
                ) : (
                  <form className="admin-pin-form" onSubmit={handleUnlockAdminPin}>
                    <div className="admin-pin-label">🔐 雲端控場防護：請先輸入福委管理 PIN 碼</div>
                    <div className="admin-pin-input-row">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={8}
                        placeholder="預設活動日期 4 碼"
                        value={adminPinInput}
                        onChange={(e) => {
                          setAdminPinInput(e.target.value);
                          if (adminPinError) setAdminPinError('');
                        }}
                        className="admin-pin-input"
                      />
                      <button type="submit" className="admin-pin-unlock-btn">
                        🔓 解鎖
                      </button>
                    </div>
                    {adminPinError && <div className="admin-pin-error">{adminPinError}</div>}
                  </form>
                )}
              </div>
            )}

            {/* 方案 B 快捷區：提早張貼 QR Code 時，開抽前僅清空所有手機誤點紅格、保留已領卡號 */}
            {isFirebaseConfigured() && (
              <div className="clear-marks-only-panel">
                <div className="clear-marks-only-title">
                  🧹 開獎前清場推薦：僅清空全場手機紅格（保留原卡號）
                </div>
                <p className="clear-marks-only-desc">
                  若有同仁提早掃碼試點，按此鈕可一次清空大家誤點的紅格，<strong>不換卡號、不重抽卡池</strong>；就算離線也不影響遊玩。
                </p>
                <button
                  type="button"
                  className="pixel-clear-marks-btn"
                  disabled={isClearingMarksOnly || isResettingCloud || !adminUnlocked}
                  onClick={handleClearAllPhonesMarksOnly}
                >
                  {isClearingMarksOnly
                    ? '正在同步清空全場手機紅格...'
                    : !adminUnlocked
                    ? '🔒 請先於上方輸入福委 PIN 碼解鎖'
                    : '🧹 一鍵清空全場手機紅格（保留原卡號）'}
                </button>
                {clearMarksFeedback && (
                  <div className="clear-marks-feedback">{clearMarksFeedback}</div>
                )}
              </div>
            )}

            <p className="confirm-modal-desc">
              {drawCount > 0 ? (
                <>
                  目前已開出 <strong>{drawCount}</strong> 個號碼（最新號碼：
                  <strong>{latestNumber}</strong>）。
                  <br />
                  確定「重新開始」將會清空所有已開出紀錄，回到第 0 抽狀態。
                </>
              ) : (
                <>目前主畫面尚未抽號（第 0 抽狀態）。若要重發新一局卡片可點下方重新開始。</>
              )}
            </p>
            {isFirebaseConfigured() && (
              <label className="reset-phones-checkbox">
                <input
                  type="checkbox"
                  checked={resetPhonesToo}
                  onChange={(e) => setResetPhonesToo(e.target.checked)}
                  disabled={isResettingCloud || isClearingMarksOnly}
                />
                <PixelUiIcon name="phone" className="modal-inline-pixel-icon" />
                <span>同步重置所有玩家手機卡片與紅格進度（會換發全新卡號）</span>
              </label>
            )}
            <div className="confirm-modal-actions">
              <button
                type="button"
                className="pixel-secondary-btn"
                disabled={isResettingCloud || isClearingMarksOnly}
                onClick={() => {
                  soundEngine.playClick();
                  setShowResetConfirm(false);
                  setClearMarksFeedback('');
                }}
              >
                取消返回
              </button>
              <button
                type="button"
                className="pixel-danger-btn"
                disabled={isResettingCloud || isClearingMarksOnly}
                onClick={confirmReset}
              >
                {isResettingCloud ? '正在重置全場手機與雲端...' : '確定重新開始'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          彈出視窗：BINGO! 全場煙火慶祝畫面
      ==================================================================== */}
      <BingoCelebrationModal
        isOpen={showBingoModal}
        onClose={() => setShowBingoModal(false)}
        drawnCount={drawCount}
        latestNum={latestNumber}
      />

      {/* ====================================================================
          彈出視窗：玩家手機端掃碼領卡 QR Code
      ==================================================================== */}
      <QrCodeModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />
    </div>
  );
}
