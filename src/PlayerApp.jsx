import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import PlayerSnowCanvas, { notifyPlayerInteraction } from './components/PlayerSnowCanvas';
import { PixelUiIcon, PixelSparkle } from './components/PixelOrnamentArt';
import {
  getOrClaimPlayerCard,
  loadSavedMarks,
  saveMarksToLocal,
  getOrCreateOfflineBackupCard,
  loadOfflineSavedMarks,
  saveOfflineMarksToLocal,
  syncPlayerProgressToCloud,
  clearLocalPlayerCardAndMarks,
  saveLocalRoundId,
  saveLocalClearMarksId,
  subscribeGameControl,
  fetchLatestDrawnNumbersFromCloud,
  getCachedInitialDrawnNumbers,
  resetCachedInitialDrawnNumbers
} from './services/cardClaimService';
import { isFirebaseConfigured } from './config/firebaseConfig';
import { evaluateBingoLines } from './utils/bingoEngine';
import { soundEngine } from './utils/soundEngine';
import {
  resolveInitialPlayerAccess,
  isValidPlayerPassInput,
  grantLocalPlayerAccess,
  isOfflineBackupRoute
} from './config/accessGuard';

/**
 * 將連線索引轉換為 SVG 畫布 (0~100 百分比座標系) 的起點與終點
 * 5x5 格子的中心座標分別位於 10, 30, 50, 70, 90
 */
function getLineSvgCoords(indices) {
  const first = indices[0];
  const last = indices[indices.length - 1];
  const r1 = Math.floor(first / 5);
  const c1 = first % 5;
  const r2 = Math.floor(last / 5);
  const c2 = last % 5;

  return {
    x1: c1 * 20 + 10,
    y1: r1 * 20 + 10,
    x2: c2 * 20 + 10,
    y2: r2 * 20 + 10
  };
}

const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];
const WOOD_CARD_STYLE = {
  borderImageSource: "url('./assets/player_v2/wood_frame_9slice.png?v=2')"
};

const LOADING_CHECK_QUIPS = [
  (num) => `🦌 麋鹿快馬加鞭確認 ${num} 號中...`,
  () => '🎅 正在偷看聖誕老人的開獎名單...',
  (num) => `🛷 馴鹿雪橇塞車中，馬上幫您核對 ${num} 號...`,
  () => '✨ 號碼穿越暴風雪同步中...',
  (num) => `🎄 正在跟大螢幕確認 ${num} 號開了沒...`
];

const BLOCKED_QUIPS = [
  (num) => `🎅 聖誕老人還沒抽到 ${num} 號喔！別偷跑～`,
  (num) => `🦌 麋鹿回報：大螢幕還沒開出 ${num} 號，再等等！`,
  (num) => `❄️ ${num} 號還在雪地裡排隊，開出來就能點囉！`
];

/**
 * 獨立記憶化單顆賓果方塊（行動端零延遲觸控直通版）：
 * - 搭配穩定的 onSelect 回呼，點選號碼時僅重渲染變動的那 1 格（其餘 24 格零重算）
 * - 觸控採 PointerUp 零延遲直通（位移 <= 14px 確認非捲動後立即顯色，省去 25~40ms click 合成延遲）
 * - 星芒 DOM 常駐並以 CSS opacity 切換，點擊標記 0 DOM 增刪、0 Layout、0 合成層反覆拆建
 */
const BingoTile = React.memo(function BingoTile({
  idx,
  cellValue,
  isFree,
  isMarked,
  isWinning,
  isChecking,
  isShaking,
  onSelect
}) {
  const pointerStartRef = useRef(null);
  const lastTouchTapRef = useRef(0);

  const handlePointerDown = useCallback((e) => {
    notifyPlayerInteraction();
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      pointerStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      // 於手指按下瞬間預熱音訊，放開點選時 0ms 立即就緒
      soundEngine.ensureContext();
    }
  }, []);

  const handlePointerUp = useCallback(
    (e) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      const start = pointerStartRef.current;
      pointerStartRef.current = null;
      if (!start || start.id !== e.pointerId) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (dx * dx + dy * dy <= 196) {
        // 14px 內確認為點擊而非捲動，立刻於 pointerup 當幀觸發標記
        lastTouchTapRef.current = performance.now();
        notifyPlayerInteraction();
        onSelect(idx);
      }
    },
    [idx, onSelect]
  );

  const handlePointerCancel = useCallback(() => {
    pointerStartRef.current = null;
  }, []);

  const handleClick = useCallback(() => {
    // 若剛已由觸控 pointerup 搶先處理完畢，忽略瀏覽器延後補發的合成 click
    if (performance.now() - lastTouchTapRef.current < 450) {
      return;
    }
    notifyPlayerInteraction();
    onSelect(idx);
  }, [idx, onSelect]);

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onClick={handleClick}
      className={[
        'player-tile-btn',
        isFree ? 'is-free' : isMarked ? 'is-marked' : 'is-unmarked',
        isWinning ? 'is-winning-cell' : '',
        isChecking ? 'is-checking' : '',
        isShaking ? 'is-shaking' : ''
      ]
        .filter(Boolean)
        .join(' ')}
      aria-pressed={isMarked}
      aria-busy={isChecking || undefined}
    >
      {isChecking && <span className="tile-checking-ring" aria-hidden="true" />}
      <span className="tile-label">{isFree ? 'FREE' : cellValue}</span>
      <span className="tile-corner-star" aria-hidden="true" />
    </button>
  );
});

export default function PlayerApp() {
  const isOfflineMode = useMemo(() => isOfflineBackupRoute(), []);
  // 門禁檢查：緊急備援碼 (?offline=1) 免輸入 PIN 秒開本機卡；一般線上連結一律須驗證現場 4 碼 PIN
  const [hasEntryAccess, setHasEntryAccess] = useState(() => resolveInitialPlayerAccess());
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState('');

  const [card, setCard] = useState(() => (isOfflineMode ? getOrCreateOfflineBackupCard() : null));
  const [marked, setMarked] = useState(() => {
    if (isOfflineMode) {
      const backupCard = getOrCreateOfflineBackupCard();
      return loadOfflineSavedMarks(backupCard.cardNo);
    }
    const init = Array(25).fill(false);
    init[12] = true;
    return init;
  });
  const [loading, setLoading] = useState(() => hasEntryAccess && !isOfflineMode);
  const [errorMsg, setErrorMsg] = useState('');
  const [retryToken, setRetryToken] = useState(0);
  const [sfxOn, setSfxOn] = useState(true);

  // 完成連線慶祝特效彈窗狀態
  const [celebrationBanner, setCelebrationBanner] = useState(null);
  // 主持人控場溫馨提示（支援「重新開局換新卡」與「僅清空試點紅格、保留原卡號」兩種通知）
  const [hostNoticeToast, setHostNoticeToast] = useState('');
  // 禁止點擊未開出號碼＋同步慢半拍時之俏皮 Loading 補查與搖頭回饋狀態
  const [checkingTileIdx, setCheckingTileIdx] = useState(-1);
  const [shakingTileIdx, setShakingTileIdx] = useState(-1);
  const [tileFeedbackToast, setTileFeedbackToast] = useState(null);

  // 記錄上一次已完成的連線 ID 集合，用來偵測「新達成的連線」
  const prevLineIdsRef = useRef(new Set());
  const celebrationTimerRef = useRef(null);
  const resetToastTimerRef = useRef(null);
  const feedbackToastTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);
  const cloudSyncTimerRef = useRef(null);
  const localSaveTimerRef = useRef(null);
  const pendingLocalSaveRef = useRef(null);
  const confettiDelayTimerRef = useRef(null);
  const confettiSideTimerRef = useRef(null);
  const confettiCanvasRef = useRef(null);
  const confettiInstanceRef = useRef(null);
  const isInitialLoadRef = useRef(!isOfflineMode);
  const handlingRoundRef = useRef('');
  const handlingClearRef = useRef('');
  const currentCardNoRef = useRef(card?.cardNo || '');
  const cloudDrawnSetRef = useRef(new Set());
  const cloudDrawnReadyRef = useRef(false);
  const lastCloudSyncTsRef = useRef(0);
  const lastActiveProbeTsRef = useRef(0);
  const activeCheckSeqRef = useRef(0);
  const checkingTileMetaRef = useRef(null);
  const quipCounterRef = useRef(0);
  const markedRef = useRef(marked);
  const cardRef = useRef(card);
  markedRef.current = marked;
  cardRef.current = card;

  // 非同步寫入本機 localStorage，避免同步磁碟 I/O 阻塞手機點擊當幀繪製（離頁自動保底寫入）
  const flushPendingLocalSave = useCallback(() => {
    if (localSaveTimerRef.current) {
      clearTimeout(localSaveTimerRef.current);
      localSaveTimerRef.current = null;
    }
    const pending = pendingLocalSaveRef.current;
    if (pending) {
      pendingLocalSaveRef.current = null;
      if (isOfflineMode) {
        saveOfflineMarksToLocal(pending.cardNo, pending.marked);
      } else {
        saveMarksToLocal(pending.cardNo, pending.marked);
      }
    }
  }, [isOfflineMode]);

  const scheduleLocalMarksSave = useCallback(
    (cardNo, nextMarked) => {
      pendingLocalSaveRef.current = { cardNo, marked: nextMarked };
      if (localSaveTimerRef.current) {
        clearTimeout(localSaveTimerRef.current);
      }
      localSaveTimerRef.current = setTimeout(() => {
        localSaveTimerRef.current = null;
        const pending = pendingLocalSaveRef.current;
        if (pending) {
          pendingLocalSaveRef.current = null;
          if (isOfflineMode) {
            saveOfflineMarksToLocal(pending.cardNo, pending.marked);
          } else {
            saveMarksToLocal(pending.cardNo, pending.marked);
          }
        }
      }, 0);
    },
    [isOfflineMode]
  );

  // 首次觸碰螢幕即提前預熱 WebAudio Context，避免點第一顆號碼時才初始化音訊造成冷啟動卡頓；並於離頁補齊本機落盤
  useEffect(() => {
    const prewarmAudio = () => {
      soundEngine.ensureContext();
    };
    window.addEventListener('pointerdown', prewarmAudio, { once: true, passive: true });
    window.addEventListener('pagehide', flushPendingLocalSave);
    return () => {
      window.removeEventListener('pointerdown', prewarmAudio);
      window.removeEventListener('pagehide', flushPendingLocalSave);
      flushPendingLocalSave();
    };
  }, [flushPendingLocalSave]);

  // 防抖合併同步玩家進度至雲端（連續點格只寫入 1 次，大幅節省多人同場時的 Firebase 寫入額度）
  const scheduleCloudProgressSync = useCallback((cardNo, lineCount, markedArr, immediate = false) => {
    if (cloudSyncTimerRef.current) {
      clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }
    const delayMs = immediate ? 300 : 1500;
    cloudSyncTimerRef.current = setTimeout(() => {
      syncPlayerProgressToCloud(cardNo, lineCount, markedArr);
      cloudSyncTimerRef.current = null;
    }, delayMs);
  }, []);

  // 初始化自動領卡或還原已綁定卡片（離線備援模式 0 連線 Firebase；未通過門禁驗證前亦絕不佔用 800 卡池）
  useEffect(() => {
    if (isOfflineMode) {
      const initialEval = evaluateBingoLines(markedRef.current);
      prevLineIdsRef.current = new Set(initialEval.completedLines.map((l) => l.id));
      isInitialLoadRef.current = false;
      return () => {
        if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
        if (confettiDelayTimerRef.current) clearTimeout(confettiDelayTimerRef.current);
        if (confettiSideTimerRef.current) clearTimeout(confettiSideTimerRef.current);
      };
    }

    if (!hasEntryAccess) {
      setLoading(false);
      return;
    }
    let mounted = true;
    let unsubscribeRound = () => {};

    async function initCard() {
      try {
        setLoading(true);
        setErrorMsg('');
        const claimed = await getOrClaimPlayerCard();
        if (!mounted) return;
        // 預覽測試卡 (?card=xxxx) 一律由乾淨空盤開始，絕不讀取或汙染正式 localStorage 紅格進度
        const savedMarks =
          claimed.claimMode === 'url_preview'
            ? Array.from({ length: 25 }, (_, i) => i === 12)
            : loadSavedMarks(claimed.cardNo);
        const initialEval = evaluateBingoLines(savedMarks);
        prevLineIdsRef.current = new Set(initialEval.completedLines.map((l) => l.id));

        setCard(claimed);
        currentCardNoRef.current = claimed.cardNo || '';
        setMarked(savedMarks);
        // 優先帶入領卡當下順帶讀到的雲端開獎號碼，零等待即可對獎
        const initialCloudDrawn = getCachedInitialDrawnNumbers();
        if (Array.isArray(initialCloudDrawn)) {
          cloudDrawnSetRef.current = new Set(initialCloudDrawn);
          cloudDrawnReadyRef.current = true;
          lastCloudSyncTsRef.current = Date.now();
        }
        setLoading(false);

        // 僅在玩家已有實際標記進度（大於中央 FREE 1 格）時才補同步至雲端，全新領卡不重複寫入
        const markedCount = savedMarks.filter(Boolean).length;
        if (claimed.claimMode !== 'url_preview' && markedCount > 1) {
          scheduleCloudProgressSync(claimed.cardNo, initialEval.lineCount, savedMarks, false);
        }

        setTimeout(() => {
          isInitialLoadRef.current = false;
        }, 150);

        // 監聽主持人控場訊號（開新局 / 清紅格）與即時開獎號碼清單
        unsubscribeRound = subscribeGameControl({
          onDrawnNumbers: (drawnList) => {
            if (!mounted) return;
            const nextSet = new Set(Array.isArray(drawnList) ? drawnList : []);
            cloudDrawnSetRef.current = nextSet;
            cloudDrawnReadyRef.current = true;
            lastCloudSyncTsRef.current = Date.now();

            // 若當下有某格正在俏皮 Loading 補查中，且推播已搶先證實開出該號碼，立刻自動補紅收尾！
            const pendingCheck = checkingTileMetaRef.current;
            if (pendingCheck && nextSet.has(pendingCheck.num)) {
              checkingTileMetaRef.current = null;
              activeCheckSeqRef.current += 1;
              setCheckingTileIdx(-1);
              applyMarkToggleRef.current?.(pendingCheck.idx, true, `✨ 同步到位！${pendingCheck.num} 號已開出！`);
            }
          },
          onNewRound: async (newRoundId, cloudClearId) => {
            if (!mounted || handlingRoundRef.current === newRoundId) return;
            handlingRoundRef.current = newRoundId;
            if (cloudClearId) {
              handlingClearRef.current = cloudClearId;
              saveLocalClearMarksId(cloudClearId);
            }
            cloudDrawnSetRef.current = new Set();
            resetCachedInitialDrawnNumbers();
            checkingTileMetaRef.current = null;
            setCheckingTileIdx(-1);
            setTileFeedbackToast(null);
            if (cloudSyncTimerRef.current) {
              clearTimeout(cloudSyncTimerRef.current);
              cloudSyncTimerRef.current = null;
            }
            if (localSaveTimerRef.current) {
              clearTimeout(localSaveTimerRef.current);
              localSaveTimerRef.current = null;
            }
            pendingLocalSaveRef.current = null;
            saveLocalRoundId(newRoundId);
            clearLocalPlayerCardAndMarks();
            setCelebrationBanner(null);
            prevLineIdsRef.current = new Set();

            const freshMarks = Array(25).fill(false);
            freshMarks[12] = true;
            setMarked(freshMarks);
            setLoading(true);

            // 500 人大場平順錯峰：隨機分散於 0.1 ~ 3.5 秒間領取新卡，避免瞬間全體擠爆
            const jitterMs = 100 + Math.floor(Math.random() * 3400);
            await new Promise((r) => setTimeout(r, jitterMs));
            if (!mounted) return;

            try {
              const newClaimed = await getOrClaimPlayerCard();
              if (!mounted) return;
              setCard(newClaimed);
              currentCardNoRef.current = newClaimed.cardNo || '';
              setMarked(freshMarks);
              setLoading(false);
              soundEngine.playTreeChime();
              setHostNoticeToast(`★ 主持人已重新開局！已為您配發全新卡片 #${newClaimed.cardNo}`);
              if (resetToastTimerRef.current) clearTimeout(resetToastTimerRef.current);
              resetToastTimerRef.current = setTimeout(() => {
                setHostNoticeToast('');
              }, 4000);
            } catch (err) {
              if (!mounted) return;
              setErrorMsg(
                err.message === 'ALL_CARDS_CLAIMED'
                  ? '目前 800 張活動賓果卡已全數發放完畢，請洽現場福委工作人員協助！'
                  : '重新領取賓果卡時發生異常，請重新整理頁面。'
              );
              setLoading(false);
            }
          },
          onClearMarks: (newClearMarksId) => {
            if (!mounted || handlingClearRef.current === newClearMarksId) return;
            handlingClearRef.current = newClearMarksId;
            saveLocalClearMarksId(newClearMarksId);

            if (cloudSyncTimerRef.current) {
              clearTimeout(cloudSyncTimerRef.current);
              cloudSyncTimerRef.current = null;
            }
            if (localSaveTimerRef.current) {
              clearTimeout(localSaveTimerRef.current);
              localSaveTimerRef.current = null;
            }
            pendingLocalSaveRef.current = null;

            const freshMarks = Array(25).fill(false);
            freshMarks[12] = true;
            setMarked(freshMarks);
            prevLineIdsRef.current = new Set();
            setCelebrationBanner(null);

            const activeCardNo = currentCardNoRef.current;
            if (activeCardNo) {
              saveMarksToLocal(activeCardNo, freshMarks);
            }
            soundEngine.playTileUnmark();
            setHostNoticeToast(
              activeCardNo
                ? `🧹 活動即將開獎！已清空試點紅格，您的專屬卡號 #${activeCardNo} 維持不變`
                : '🧹 活動即將開獎！已為您清空試點紅格，專屬卡號維持不變'
            );
            if (resetToastTimerRef.current) clearTimeout(resetToastTimerRef.current);
            resetToastTimerRef.current = setTimeout(() => {
              setHostNoticeToast('');
            }, 4200);
          }
        });
      } catch (err) {
        if (!mounted) return;
        if (err.message === 'ALL_CARDS_CLAIMED') {
          setErrorMsg('目前 800 張活動賓果卡已全數發放完畢，請洽現場福委工作人員協助！');
        } else if (err.message === 'CLOUD_QUOTA_EXCEEDED') {
          setErrorMsg('目前同時領卡人數較多或雲端忙碌中，請稍候幾秒後點擊下方按鈕重新領取。');
        } else if (err.message === 'CLOUD_UNAVAILABLE') {
          setErrorMsg('目前網路訊號不穩，暫時無法連線領取專屬賓果卡；請確認手機連線後點擊下方按鈕重試。');
        } else {
          setErrorMsg('載入賓果卡時發生異常，請點擊下方按鈕重新連線領取。');
        }
        setLoading(false);
      }
    }
    initCard();
    return () => {
      mounted = false;
      unsubscribeRound();
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
      if (resetToastTimerRef.current) clearTimeout(resetToastTimerRef.current);
      if (feedbackToastTimerRef.current) clearTimeout(feedbackToastTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
      if (confettiDelayTimerRef.current) clearTimeout(confettiDelayTimerRef.current);
      if (confettiSideTimerRef.current) clearTimeout(confettiSideTimerRef.current);
    };
  }, [hasEntryAccess, isOfflineMode, retryToken, scheduleCloudProgressSync]);

  // 現場備援手輸通關密語驗證
  const handlePassSubmit = (e) => {
    e.preventDefault();
    soundEngine.ensureContext();
    if (isValidPlayerPassInput(passInput)) {
      grantLocalPlayerAccess();
      setPassError('');
      setHasEntryAccess(true);
      soundEngine.playTreeChime();
    } else {
      soundEngine.playTileUnmark();
      setPassError('入場 PIN 碼不正確，請向現場主持人或福委確認 4 碼活動 PIN 碼！');
    }
  };

  // 記憶化計算當前連線狀態（非棋盤狀態變更時零重算）
  const { lineCount, completedLines, winningCellIndices } = useMemo(
    () => evaluateBingoLines(marked),
    [marked]
  );

  // 發射完成連線的璀璨聖誕金星與彩帶煙火（使用常駐專屬畫布、零 DOM 插入 Layout、延遲 110ms 避開首幀繪製）
  const fireLineConfetti = useCallback((totalLines) => {
    if (confettiDelayTimerRef.current) clearTimeout(confettiDelayTimerRef.current);
    if (confettiSideTimerRef.current) clearTimeout(confettiSideTimerRef.current);

    const burstCount = Math.min(34 + totalLines * 10, 56);
    const sideCount = Math.round(burstCount * 0.5);

    confettiDelayTimerRef.current = setTimeout(() => {
      const canvas = confettiCanvasRef.current;
      if (!canvas) return;
      if (!confettiInstanceRef.current) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        confettiInstanceRef.current = confetti.create(canvas, {
          resize: false,
          useWorker: false
        });
      }
      const fire = confettiInstanceRef.current;
      fire({
        particleCount: burstCount,
        spread: 68,
        origin: { x: 0.5, y: 0.54 },
        colors: ['#f7cc7e', '#e04848', '#fff6d6', '#4dff88', '#ffffff'],
        scalar: 0.92,
        disableForReducedMotion: true
      });

      confettiSideTimerRef.current = setTimeout(() => {
        fire({
          particleCount: sideCount,
          angle: 60,
          spread: 52,
          origin: { x: 0.15, y: 0.62 },
          colors: ['#f7cc7e', '#ff5252', '#ffffff'],
          scalar: 0.85,
          disableForReducedMotion: true
        });
        fire({
          particleCount: sideCount,
          angle: 120,
          spread: 52,
          origin: { x: 0.85, y: 0.62 },
          colors: ['#f7cc7e', '#4dff88', '#ffffff'],
          scalar: 0.85,
          disableForReducedMotion: true
        });
      }, 170);
    }, 110);
  }, []);

  // 觸發完成連線慶祝特效橫幅
  const triggerLineCelebration = useCallback(
    (newLines, totalLines) => {
      soundEngine.playLineComplete(totalLines);
      fireLineConfetti(totalLines);

      const lineNames = newLines.map((l) => l.name).join('、');
      setCelebrationBanner({
        id: Date.now(),
        totalLines,
        lineNames,
        isMultiNew: newLines.length > 1
      });

      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = setTimeout(() => {
        setCelebrationBanner(null);
      }, 3000);
    },
    [fireLineConfetti]
  );

  // 顯示點格俏皮回饋膠囊（loading / blocked / synced / offline）
  const showTileToast = useCallback((type, title, sub = '', autoHideMs = 2400) => {
    if (feedbackToastTimerRef.current) {
      clearTimeout(feedbackToastTimerRef.current);
      feedbackToastTimerRef.current = null;
    }
    setTileFeedbackToast({ id: Date.now(), type, title, sub });
    if (autoHideMs > 0) {
      feedbackToastTimerRef.current = setTimeout(() => {
        setTileFeedbackToast(null);
        feedbackToastTimerRef.current = null;
      }, autoHideMs);
    }
  }, []);

  // 觸發未開出格子俏皮搖頭與幽默提示
  const triggerBlockedFeedback = useCallback(
    (idx, num) => {
      soundEngine.playTileUnmark();
      setShakingTileIdx(idx);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = setTimeout(() => {
        setShakingTileIdx(-1);
        shakeTimerRef.current = null;
      }, 420);

      const qIdx = quipCounterRef.current++ % BLOCKED_QUIPS.length;
      showTileToast('blocked', BLOCKED_QUIPS[qIdx](num), '僅能標記大螢幕已開出的號碼喔！', 2500);
    },
    [showTileToast]
  );

  // 實際切換紅格狀態、計算連線並排程本機與雲端存檔
  const applyMarkToggle = useCallback(
    (idx, targetState, syncedToastTitle = '') => {
      const currentCard = cardRef.current;
      const currentMarked = markedRef.current;
      const willBeMarked = typeof targetState === 'boolean' ? targetState : !currentMarked[idx];
      if (currentMarked[idx] === willBeMarked) return;

      const nextMarked = currentMarked.slice();
      nextMarked[idx] = willBeMarked;
      nextMarked[12] = true;
      markedRef.current = nextMarked;

      // 優先更新 UI 狀態，確保點擊紅格第一幀 0ms 零延遲顯色
      setMarked(nextMarked);

      const nextEval = evaluateBingoLines(nextMarked);
      const currentLineIds = new Set(nextEval.completedLines.map((l) => l.id));
      const newlyCompleted = nextEval.completedLines.filter(
        (l) => !prevLineIdsRef.current.has(l.id)
      );
      prevLineIdsRef.current = currentLineIds;

      if (currentCard && currentCard.claimMode !== 'url_preview') {
        scheduleLocalMarksSave(currentCard.cardNo, nextMarked);
        if (!isOfflineMode) {
          scheduleCloudProgressSync(
            currentCard.cardNo,
            nextEval.lineCount,
            nextMarked,
            newlyCompleted.length > 0
          );
        }
      }

      if (newlyCompleted.length > 0 && !isInitialLoadRef.current) {
        triggerLineCelebration(newlyCompleted, nextEval.lineCount);
      } else if (willBeMarked) {
        soundEngine.playTileMark();
        if (syncedToastTitle) {
          showTileToast('synced', syncedToastTitle, '已自動為您蓋上紅章！', 1800);
        }
      } else {
        soundEngine.playTileUnmark();
      }
    },
    [
      isOfflineMode,
      triggerLineCelebration,
      scheduleLocalMarksSave,
      scheduleCloudProgressSync,
      showTileToast
    ]
  );

  const applyMarkToggleRef = useRef(applyMarkToggle);
  applyMarkToggleRef.current = applyMarkToggle;

  // 點擊 5x5 賓果格子：已開出號碼 0ms 秒變紅；線上未在本地清單時顯示俏皮麋鹿 Loading 主動補查一次再判定
  const handleTileClick = useCallback(
    (idx) => {
      notifyPlayerInteraction();
      soundEngine.ensureContext();

      if (idx === 12) {
        soundEngine.playTreeChime();
        return;
      }

      const currentCard = cardRef.current;
      const currentMarked = markedRef.current;
      const willBeMarked = !currentMarked[idx];

      // 1. 離線緊急備援卡 (?offline=1)、未設 Firebase 或「取消已標記紅格」一律 0ms 即時切換
      if (isOfflineMode || !isFirebaseConfigured() || !willBeMarked) {
        applyMarkToggle(idx, willBeMarked);
        return;
      }

      const cellNum = Number(currentCard?.grid?.[idx]);
      if (!Number.isInteger(cellNum)) return;

      // 2. 快速路徑：本地已收到大螢幕開出這顆 → 0ms 秒變紅（零延遲！）
      if (cloudDrawnSetRef.current.has(cellNum)) {
        if (checkingTileMetaRef.current?.idx === idx) {
          checkingTileMetaRef.current = null;
          setCheckingTileIdx(-1);
        }
        applyMarkToggle(idx, true);
        return;
      }

      // 3. 尚未在本地清單中：若剛於 1.5 秒內剛補查過且已有雲端資料，直接幽默搖頭阻擋（省流量防刷爆）
      const now = Date.now();
      const recentlyChecked =
        cloudDrawnReadyRef.current &&
        (now - lastActiveProbeTsRef.current < 1500 || now - lastCloudSyncTsRef.current < 800);
      if (recentlyChecked) {
        triggerBlockedFeedback(idx, cellNum);
        return;
      }

      // 4. 網路可能慢半拍：先顯示格子金光環 ＋ 俏皮麋鹿 Loading，主動向雲端補查一次最新開獎名單（最多 2.5s 逾時）
      lastActiveProbeTsRef.current = now;
      const seq = ++activeCheckSeqRef.current;
      checkingTileMetaRef.current = { idx, num: cellNum, seq };
      setCheckingTileIdx(idx);
      const loadingQuip = LOADING_CHECK_QUIPS[quipCounterRef.current++ % LOADING_CHECK_QUIPS.length](cellNum);
      showTileToast('loading', loadingQuip, '正在同步大螢幕最新開獎紀錄...', 0);

      fetchLatestDrawnNumbersFromCloud(2500).then((res) => {
        if (activeCheckSeqRef.current !== seq) return;
        checkingTileMetaRef.current = null;
        setCheckingTileIdx(-1);

        if (res && res.ok && Array.isArray(res.drawnNumbers)) {
          const freshSet = new Set(res.drawnNumbers);
          cloudDrawnSetRef.current = freshSet;
          cloudDrawnReadyRef.current = true;
          lastCloudSyncTsRef.current = Date.now();

          if (freshSet.has(cellNum)) {
            applyMarkToggle(idx, true, `✨ 同步到位！${cellNum} 號已開出！`);
          } else {
            triggerBlockedFeedback(idx, cellNum);
          }
        } else {
          soundEngine.playTileUnmark();
          showTileToast(
            'offline',
            '📡 會場訊號有點塞車中...',
            '請稍等兩秒再點一次，或確認手機網路連線',
            2600
          );
        }
      });
    },
    [isOfflineMode, applyMarkToggle, triggerBlockedFeedback, showTileToast]
  );

  // 點擊下方狀態欄：若已有連線，可隨時重播慶祝特效展示給工作人員看
  const handleBannerClick = () => {
    soundEngine.ensureContext();
    if (lineCount > 0) {
      triggerLineCelebration(completedLines, lineCount);
    } else {
      soundEngine.playClick();
    }
  };

  // 切換音效開關
  const toggleSfx = (e) => {
    e.stopPropagation();
    soundEngine.ensureContext();
    const next = !sfxOn;
    setSfxOn(next);
    soundEngine.setSfxEnabled(next);
    if (next) soundEngine.playClick();
  };

  const isGateMode = !hasEntryAccess;

  return (
    <div className={`player-page ${isGateMode ? 'is-gate-mode' : 'is-game-mode'}`}>
      {/* 全視窗背景漸層層（上方寶藍紫星夜 + 下方沉穩深靛藍無縫融合） */}
      <div className="player-bg-sky-layer" aria-hidden="true" />
      {/* Antigravity 風格超輕量細塵微光飄雪 */}
      <PlayerSnowCanvas lineCount={lineCount} />
      {/* 常駐連線慶祝紙花畫布（避免發射時向 body 插拔 DOM 觸發全頁 Layout） */}
      <canvas ref={confettiCanvasRef} className="player-confetti-canvas" aria-hidden="true" />

      <div className="player-shell">
        {/* 頂部共用導覽列：左 AVer | 2026、右 音效開關 */}
        <header className="player-header">
          <div className="player-topbar">
            <div className="player-brand-lockup">
              <img
                src="./assets/blessing/aver_logo_white.svg"
                alt="AVer"
                className="player-aver-logo"
                draggable={false}
              />
              <span className="player-brand-sep" aria-hidden="true" />
              <span className="player-brand-year">2026</span>
            </div>

            <button
              type="button"
              className={`player-sfx-btn ${!sfxOn ? 'is-muted' : ''}`}
              onClick={toggleSfx}
              title="切換點選與連線音效"
            >
              <span className="player-sfx-glyph" aria-hidden="true">
                {sfxOn ? '♪' : '✕'}
              </span>
              <span>{sfxOn ? '音效' : '靜音'}</span>
            </button>
          </div>

          <h1 className="player-hero-title">聖誕幸運賓果</h1>
        </header>

        {/* 主卡片區（後方緊貼像素雪夜小松樹與暖光小木屋） */}
        <main className="player-main-stage">
          <div className="player-card-anchor">
            {/* 雪地小松樹與覆雪暖光小木屋（緊貼木框頂緣正後方） */}
            <div className="player-village-wrap" aria-hidden="true">
              <img
                src="./assets/player_v2/sky_village.png?v=2"
                alt=""
                className="player-village-img"
                draggable={false}
              />
            </div>

            {/* 16-bit 暖木外框 + 深靛藍面板（門禁驗證／賓果對獎雙態共用） */}
            <section className="player-wood-card" style={WOOD_CARD_STYLE}>
              {/* 木框頂端像素飾品：左冬青、中雙金鈴鐺、右星芒 */}
              <img
                src="./assets/player_v2/frame_top_ornaments.png?v=3"
                alt=""
                className="player-frame-ornaments"
                draggable={false}
              />

              {/* 面板內部極淡四角落窗花微霜 */}
              <div className="panel-inner-frost" aria-hidden="true">
                <img
                  src="./assets/player_v2/frost_corner_tr.png?v=2"
                  alt=""
                  className="frost-corner frost-tr"
                  draggable={false}
                />
                <img
                  src="./assets/player_v2/frost_corner_bl.png?v=2"
                  alt=""
                  className="frost-corner frost-bl"
                  draggable={false}
                />
              </div>

              <div className="player-wood-inner">
                {isGateMode ? (
                  /* 狀態 A：活動專屬入場驗證（1:1 還原定案左圖） */
                  <form className="gate-form" onSubmit={handlePassSubmit}>
                    <div className="gate-accent-dots" aria-hidden="true">
                      <span style={{ background: '#d95353' }} />
                      <span style={{ background: '#e8954a' }} />
                      <span style={{ background: '#f7cc7e' }} />
                      <span style={{ background: '#cf7fb8' }} />
                      <span style={{ background: '#6d8be0' }} />
                    </div>

                    <h2 className="gate-title">活動專屬入場驗證</h2>
                    <p className="gate-desc">請輸入現場公布的 4 碼活動 PIN 碼，領取專屬賓果卡。</p>

                    <label className="gate-field-label" htmlFor="player-pass-input">
                      現場入場 PIN 碼
                    </label>

                    {/* 附帶 Antigravity 同款右上／左下窗花結霜羽紋的輸入欄 */}
                    <div className="frost-field-box gate-input-box">
                      <img
                        src="./assets/player_v2/frost_corner_tr.png?v=2"
                        alt=""
                        className="frost-corner frost-tr"
                        aria-hidden="true"
                        draggable={false}
                      />
                      <img
                        src="./assets/player_v2/frost_corner_bl.png?v=2"
                        alt=""
                        className="frost-corner frost-bl"
                        aria-hidden="true"
                        draggable={false}
                      />
                      <input
                        id="player-pass-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        autoComplete="off"
                        placeholder="請輸入 4 碼入場 PIN 碼"
                        value={passInput}
                        onChange={(e) => {
                          setPassInput(e.target.value);
                          if (passError) setPassError('');
                        }}
                        className="gate-input"
                      />
                    </div>

                    {passError && <div className="gate-error">{passError}</div>}

                    <button type="submit" className="gate-submit-btn">
                      驗證領取專屬賓果卡
                    </button>
                  </form>
                ) : loading ? (
                  /* 載入領卡中狀態 */
                  <div className="player-state-panel">
                    <div className="loading-spinner">
                      <PixelUiIcon name="tree" className="player-loading-tree-svg" />
                    </div>
                    <div className="state-title">正在為您發放專屬賓果卡...</div>
                    <div className="state-sub">請稍候片刻，卡片將自動綁定於本裝置</div>
                  </div>
                ) : errorMsg ? (
                  /* 異常或滿額提示（附一鍵重新連線領取按鈕，絕不靜默改發未登記假卡） */
                  <div className="player-state-panel is-error">
                    <div className="state-title">無法領取賓果卡</div>
                    <div className="state-sub">{errorMsg}</div>
                    <button
                      type="button"
                      className="gate-submit-btn"
                      style={{ marginTop: '16px' }}
                      onClick={() => {
                        soundEngine.playClick();
                        setRetryToken((n) => n + 1);
                      }}
                    >
                      🔄 重新連線領取賓果卡
                    </button>
                  </div>
                ) : (
                  /* 狀態 B：正式賓果對獎介面（1:1 還原定案右圖） */
                  card && (
                    <div className="bingo-panel">
                      <div className="bingo-panel-head">
                        <div className="bingo-card-meta">
                          <h2 className="bingo-card-title">我的賓果卡</h2>
                          <div className="bingo-card-no">
                            <span>卡片編號 {card.cardNo}</span>
                            {(isOfflineMode || card.isBackupCard) && (
                              <span className="bingo-backup-badge">備援卡</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* B I N G O 表頭 */}
                      <div className="bingo-col-headers" aria-hidden="true">
                        {BINGO_LETTERS.map((ch) => (
                          <span key={ch} className="bingo-col-letter">
                            {ch}
                          </span>
                        ))}
                      </div>

                      {/* 5x5 現代深靛藍／復古紅／松綠圓角方塊棋盤 ＋ 常駐底層奶油金連線橋 */}
                      <div className="bingo-board-wrap">
                        <svg
                          className="player-lines-svg"
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          {completedLines.map((line) => {
                            const coords = getLineSvgCoords(line.indices);
                            return (
                              <g key={line.id} className="completed-line-group">
                                <line
                                  x1={coords.x1}
                                  y1={coords.y1}
                                  x2={coords.x2}
                                  y2={coords.y2}
                                  className="line-beam-glow"
                                />
                                <line
                                  x1={coords.x1}
                                  y1={coords.y1}
                                  x2={coords.x2}
                                  y2={coords.y2}
                                  className="line-beam-core"
                                />
                              </g>
                            );
                          })}
                        </svg>

                        <div className="player-tiles-grid">
                          {card.grid.map((cellValue, idx) => {
                            const isFree = idx === 12 || cellValue === 'FREE';
                            const isMarked = isFree ? true : Boolean(marked[idx]);
                            const isWinning = winningCellIndices.has(idx);

                            return (
                              <BingoTile
                                key={idx}
                                idx={idx}
                                cellValue={cellValue}
                                isFree={isFree}
                                isMarked={isMarked}
                                isWinning={isWinning}
                                isChecking={checkingTileIdx === idx}
                                isShaking={shakingTileIdx === idx}
                                onSelect={handleTileClick}
                              />
                            );
                          })}
                        </div>
                      </div>

                      {/* 面板內底部連線狀態欄（附帶 Antigravity 同款右上／左下窗花結霜羽紋） */}
                      <button
                        type="button"
                        className={`frost-field-box status-bar-btn ${lineCount > 0 ? 'has-lines' : ''}`}
                        onClick={handleBannerClick}
                        title={
                          lineCount > 0
                            ? '點擊再次施放連線慶祝特效！'
                            : '連成 5 格直線、橫線或斜線即可完成連線'
                        }
                      >
                        <img
                          src="./assets/player_v2/frost_corner_tr.png?v=2"
                          alt=""
                          className="frost-corner frost-tr"
                          aria-hidden="true"
                          draggable={false}
                        />
                        <img
                          src="./assets/player_v2/frost_corner_bl.png?v=2"
                          alt=""
                          className="frost-corner frost-bl"
                          aria-hidden="true"
                          draggable={false}
                        />
                        <span className="status-bar-content">
                          <span className="status-star-icon" aria-hidden="true">✦</span>
                          <span>已完成</span>
                          <strong className="status-line-num">{lineCount}</strong>
                          <span>條連線</span>
                        </span>
                      </button>
                    </div>
                  )
                )}
              </div>
            </section>
          </div>
        </main>

        {/* 木框下方簡短對獎指引 */}
        <footer className="player-footer-note">
          {isGateMode
            ? '僅限 2026 AVer 耶誕活動現場同仁'
            : isOfflineMode
            ? '緊急備援卡請依大螢幕已開出號碼點擊標記，中獎以大螢幕紀錄為準'
            : '僅能標記大螢幕已開出號碼，中獎以大螢幕紀錄為準'}
        </footer>
      </div>

      {/* 點格俏皮 Loading 補查 ／ 禁止點擊未開出號碼提示膠囊 */}
      {tileFeedbackToast && (
        <div
          key={tileFeedbackToast.id}
          className={`player-tile-toast is-${tileFeedbackToast.type}`}
          onClick={() => {
            if (tileFeedbackToast.type !== 'loading') {
              setTileFeedbackToast(null);
            }
          }}
          role="status"
          aria-live="polite"
        >
          {tileFeedbackToast.type === 'loading' && (
            <span className="tile-toast-spinner" aria-hidden="true" />
          )}
          <div className="tile-toast-body">
            <div className="tile-toast-title">{tileFeedbackToast.title}</div>
            {tileFeedbackToast.sub && (
              <div className="tile-toast-sub">{tileFeedbackToast.sub}</div>
            )}
          </div>
        </div>
      )}

      {/* 完成連線慶祝特效彈出徽章（點擊或 3 秒後自動消散） */}
      {celebrationBanner && (
        <div
          className="line-celebration-overlay"
          key={celebrationBanner.id}
          onClick={() => setCelebrationBanner(null)}
        >
          <div className="line-celebration-badge">
            <div className="celebration-rays" />
            <div className="celebration-stars-row">
              <PixelSparkle className="celebration-pixel-star" />
              <PixelUiIcon name="party" className="celebration-pixel-party" />
              <PixelSparkle className="celebration-pixel-star" />
            </div>
            <div className="celebration-main-title">
              達成 {celebrationBanner.totalLines} 條連線！
            </div>
            <div className="celebration-sub-desc">
              成功連成【{celebrationBanner.lineNames}】
            </div>
            <div className="celebration-hint">✦ 點擊任意處繼續對獎 ✦</div>
          </div>
        </div>
      )}

      {/* 主持人控場溫馨提示（重新開局換新卡 / 清空試點紅格保留原卡號） */}
      {hostNoticeToast && (
        <div
          className="player-round-reset-toast"
          onClick={() => setHostNoticeToast('')}
        >
          {hostNoticeToast}
        </div>
      )}
    </div>
  );
}
