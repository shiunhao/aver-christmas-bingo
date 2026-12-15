/**
 * AVer 聖誕幸運賓果 — 自動發卡與本機狀態保存服務
 * 支援：
 * 1. 本機 localStorage 永久綁定（重新整理、誤關分頁、離線皆不換卡、不掉進度）
 * 2. Firebase Cloud Firestore 隨機槽位原子交易 (Transaction) 搶卡（零撞卡）
 * 3. 本地 100 張預製卡池備援模式（尚未設定 Firebase 時自動啟用，立即可玩）
 */

import { firebaseConfig, isFirebaseConfigured } from '../config/firebaseConfig';

const STORAGE_CARD_KEY = 'aver_xmas_bingo_player_card_v1';
const STORAGE_MARKS_KEY = 'aver_xmas_bingo_player_marks_v1';
const STORAGE_OFFLINE_CARD_KEY = 'aver_xmas_bingo_offline_card_v1';
const STORAGE_OFFLINE_MARKS_KEY = 'aver_xmas_bingo_offline_marks_v1';
const STORAGE_DEVICE_KEY = 'aver_xmas_bingo_device_id_v1';
const STORAGE_ROUND_KEY = 'aver_xmas_bingo_round_id_v1';
const STORAGE_CLEAR_MARKS_KEY = 'aver_xmas_bingo_clear_marks_id_v1';
const DEFAULT_ROUND_ID = 'round_1';

let cachedPool = null;
let firestoreInstance = null;
let cachedInitialDrawnNumbers = null;

function sanitizeDrawnNumbers(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 75);
}

/**
 * 取得進頁領卡時已順帶讀取到的雲端開獎清單（若尚未讀取回傳 null）
 */
export function getCachedInitialDrawnNumbers() {
  return Array.isArray(cachedInitialDrawnNumbers) ? [...cachedInitialDrawnNumbers] : null;
}

/**
 * 重置本機快取的開獎清單（新開局時呼叫）
 */
export function resetCachedInitialDrawnNumbers() {
  cachedInitialDrawnNumbers = [];
}

/**
 * 透過加密級亂數（拒絕採樣消除模數偏差）取得 [0, max) 均勻分布整數
 */
function secureRandomInt(max) {
  if (max <= 1) return 0;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const range = 0x100000000;
    const limit = range - (range % max);
    const buf = new Uint32Array(1);
    let val = 0;
    do {
      crypto.getRandomValues(buf);
      val = buf[0];
    } while (val >= limit);
    return val % max;
  }
  return Math.floor(Math.random() * max);
}

/**
 * 依標準 B-I-N-G-O 賓果規則於手機本機即時生成不重複 5×5 盤面（正中央第 12 格為 FREE）
 * B: 1~15 / I: 16~30 / N: 31~45 / G: 46~60 / O: 61~75，總組合數約 5.52 × 10^26 種
 */
export function generateOfflineBingoGrid() {
  const ranges = [
    [1, 15],
    [16, 30],
    [31, 45],
    [46, 60],
    [61, 75],
  ];
  const columns = ranges.map(([min, max], colIdx) => {
    const nums = [];
    for (let n = min; n <= max; n++) nums.push(n);
    for (let i = nums.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    const picked = nums.slice(0, colIdx === 2 ? 4 : 5);
    if (colIdx === 2) {
      picked.splice(2, 0, 'FREE');
    }
    return picked;
  });

  const grid = Array(25);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      grid[r * 5 + c] = columns[c][r];
    }
  }
  return grid;
}

/**
 * 本機緊急離線備援卡（?offline=1 專用）：完全不連線 Firebase、0ms 秒發 B-XXXX 並鎖存獨立 localStorage
 */
export function getOrCreateOfflineBackupCard() {
  try {
    const raw = localStorage.getItem(STORAGE_OFFLINE_CARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.cardNo === 'string' &&
        parsed.cardNo.startsWith('B-') &&
        Array.isArray(parsed.grid) &&
        parsed.grid.length === 25
      ) {
        return { ...parsed, claimMode: 'offline_backup', isBackupCard: true };
      }
    }
  } catch {
    // 忽略本機讀取錯誤，重新產卡
  }

  const cardNo = `B-${1000 + secureRandomInt(9000)}`;
  const backupCard = {
    cardId: cardNo,
    cardNo,
    grid: generateOfflineBingoGrid(),
    claimMode: 'offline_backup',
    isBackupCard: true,
    savedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_OFFLINE_CARD_KEY, JSON.stringify(backupCard));
  } catch {
    // 忽略無痕模式儲存限制
  }
  return backupCard;
}

export function getSavedLocalRoundId() {
  try {
    return localStorage.getItem(STORAGE_ROUND_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLocalRoundId(roundId) {
  try {
    if (roundId) {
      localStorage.setItem(STORAGE_ROUND_KEY, String(roundId));
    }
  } catch {
    // 忽略寫入限制
  }
}

export function getSavedLocalClearMarksId() {
  try {
    return localStorage.getItem(STORAGE_CLEAR_MARKS_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLocalClearMarksId(clearMarksId) {
  try {
    if (clearMarksId) {
      localStorage.setItem(STORAGE_CLEAR_MARKS_KEY, String(clearMarksId));
    }
  } catch {
    // 忽略寫入限制
  }
}

export function clearLocalPlayerMarksOnly() {
  try {
    localStorage.removeItem(STORAGE_MARKS_KEY);
  } catch {
    // 忽略移除錯誤
  }
}

export function clearLocalPlayerCardAndMarks() {
  try {
    localStorage.removeItem(STORAGE_CARD_KEY);
    localStorage.removeItem(STORAGE_MARKS_KEY);
  } catch {
    // 忽略移除錯誤
  }
}

/**
 * 取得或建立本機唯一裝置識別碼 (Device UUID)
 */
export function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem(STORAGE_DEVICE_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(STORAGE_DEVICE_KEY, id);
    }
    return id;
  } catch {
    return `dev_fallback_${Date.now()}`;
  }
}

const CLOUD_OP_TIMEOUT_MS = 12000;

/**
 * 雲端操作逾時防護：避免斷網時 Firestore SDK 無限等待造成畫面鎖死
 */
function withTimeout(promise, ms = CLOUD_OP_TIMEOUT_MS, code = 'CLOUD_TIMEOUT') {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(code);
      err.code = code;
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId) clearTimeout(timerId);
  });
}

/**
 * 判斷是否為 Firestore 高併發搶卡競爭錯誤（僅限真正搶卡競爭；排除配額耗盡與一般連線異常，避免誤重試卡住）
 */
function isTransactionContentionError(err) {
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();
  return (
    err?.message === 'SLOT_ALREADY_CLAIMED' ||
    code.includes('aborted') ||
    code.includes('failed-precondition') ||
    msg.includes('aborted') ||
    msg.includes('contention')
  );
}

/**
 * 嘗試以 Firestore 原子交易搶下指定槽位卡片（成功回傳卡片物件；若已被他人搶走拋出 SLOT_ALREADY_CLAIMED）
 */
async function tryClaimSlotTransaction(db, candidate, deviceId, { doc, runTransaction, serverTimestamp }) {
  const slotRef = doc(db, 'cards', candidate.cardNo);
  return withTimeout(
    runTransaction(db, async (transaction) => {
      const snap = await transaction.get(slotRef);

      // 若雲端尚未初始化該槽位，直接以預製卡結構寫入並領取（同時初始化進度欄位，省下後續多餘寫入）
      if (!snap.exists()) {
        const newDoc = {
          cardId: candidate.cardId,
          cardNo: candidate.cardNo,
          grid: candidate.grid,
          signature: candidate.signature,
          claimed: true,
          claimedBy: deviceId,
          claimedAt: serverTimestamp(),
          reportedLines: 0,
          reportedMarkedCount: 1,
          reportedMarked: null,
          reportedAt: serverTimestamp()
        };
        transaction.set(slotRef, newDoc);
        return candidate;
      }

      const data = snap.data();
      if (data.claimed) {
        throw new Error('SLOT_ALREADY_CLAIMED');
      }

      transaction.update(slotRef, {
        claimed: true,
        claimedBy: deviceId,
        claimedAt: serverTimestamp(),
        reportedLines: 0,
        reportedMarkedCount: 1
      });

      return {
        cardId: data.cardId || candidate.cardId,
        cardNo: data.cardNo || candidate.cardNo,
        grid: data.grid || candidate.grid,
        signature: data.signature || candidate.signature
      };
    }),
    CLOUD_OP_TIMEOUT_MS,
    'CLOUD_TIMEOUT'
  );
}

/**
 * 領卡階段 2「省額度＋零誤判」混合候選槽位解析器：
 * 1. 優先查詢 claimed == false, limit(30)（預鋪 800 卡狀態下單次即命中，不浪費讀取額度）
 * 2. 若查無任何 claimed == false 文件（例如尚未預鋪或僅零星存在已領文件），改查所有 claimed == true 卡號，
 *    並從本地 800 張卡池反向扣除作為終極保底，徹底根除空庫／半空庫誤判 ALL_CARDS_CLAIMED！
 */
export async function resolveFreeCandidatesHybrid({
  shuffledCards,
  cardsByNo,
  triedSlotNos = new Set(),
  fetchUnclaimedSlots,
  fetchClaimedSlots,
}) {
  const unclaimedIds = await fetchUnclaimedSlots();
  const directCandidates = [];
  if (Array.isArray(unclaimedIds)) {
    for (const slotNo of unclaimedIds) {
      const matched = cardsByNo.get(slotNo);
      if (matched) directCandidates.push(matched);
    }
  }
  if (directCandidates.length > 0) {
    return directCandidates;
  }

  const claimedIds = await fetchClaimedSlots();
  const claimedSet = new Set(Array.isArray(claimedIds) ? claimedIds : []);
  const untriedFallback = shuffledCards.filter(
    (c) => !claimedSet.has(c.cardNo) && !triedSlotNos.has(c.cardNo)
  );
  if (untriedFallback.length > 0) {
    return untriedFallback;
  }
  return shuffledCards.filter((c) => !claimedSet.has(c.cardNo));
}

/**
 * 載入靜態 800 張預製卡池 (public/data/cards_pool.json?v=800，附版號破除瀏覽器舊卡池快取)
 */
export async function loadCardsPool() {
  if (cachedPool) return cachedPool;
  const res = await fetch('./data/cards_pool.json?v=800');
  if (!res.ok) {
    throw new Error('無法載入賓果卡題庫 (cards_pool.json)');
  }
  const data = await res.json();
  cachedPool = data;
  return data;
}

/**
 * 動態載入並初始化 Firestore (僅在設定啟用時載入)
 */
async function getDb() {
  if (!isFirebaseConfigured()) return null;
  if (firestoreInstance) return firestoreInstance;

  const { initializeApp, getApps } = await import('firebase/app');
  const { initializeFirestore, getFirestore } = await import('firebase/firestore');

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  try {
    // 啟用自動長輪詢偵測，大幅提升企業防火牆／Proxy 網路下的即時同步穩定度
    firestoreInstance = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true
    });
  } catch {
    firestoreInstance = getFirestore(app);
  }
  return firestoreInstance;
}

/**
 * 洗牌陣列 (Fisher-Yates)
 */
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 儲存卡片與預設標記至 localStorage
 */
function saveCardToLocal(cardData, mode = 'local_pool') {
  const payload = {
    ...cardData,
    claimMode: mode,
    savedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(STORAGE_CARD_KEY, JSON.stringify(payload));
  } catch {
    // 忽略無痕模式寫入限制
  }
  return payload;
}

/**
 * 共用讀寫本機 25 格標記狀態工具（線上卡／離線備援卡以獨立鍵隔離保存）
 */
function readMarksFromKey(storageKey, cardNo) {
  const defaultMarks = Array(25).fill(false);
  defaultMarks[12] = true; // 正中央 FREE 格預設永遠點亮

  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaultMarks;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.cardNo === cardNo &&
      Array.isArray(parsed.marked) &&
      parsed.marked.length === 25
    ) {
      return parsed.marked.map((v, idx) => (idx === 12 ? true : Boolean(v)));
    }
  } catch {
    // 忽略讀取錯誤
  }
  return defaultMarks;
}

function writeMarksToKey(storageKey, cardNo, markedArray) {
  try {
    const normalized = markedArray.map((v, idx) => (idx === 12 ? true : Boolean(v)));
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        cardNo,
        marked: normalized,
        updatedAt: Date.now()
      })
    );
  } catch {
    // 忽略寫入錯誤
  }
}

/**
 * 讀取玩家目前已保存的 25 格標記狀態（中間第 12 格 FREE 永遠為 true）
 */
export function loadSavedMarks(cardNo) {
  return readMarksFromKey(STORAGE_MARKS_KEY, cardNo);
}

/**
 * 儲存玩家的 25 格標記狀態至 localStorage
 */
export function saveMarksToLocal(cardNo, markedArray) {
  writeMarksToKey(STORAGE_MARKS_KEY, cardNo, markedArray);
}

/**
 * 讀取離線備援卡目前已保存的 25 格標記狀態
 */
export function loadOfflineSavedMarks(cardNo) {
  return readMarksFromKey(STORAGE_OFFLINE_MARKS_KEY, cardNo);
}

/**
 * 儲存離線備援卡的 25 格標記狀態至獨立 localStorage 鍵
 */
export function saveOfflineMarksToLocal(cardNo, markedArray) {
  writeMarksToKey(STORAGE_OFFLINE_MARKS_KEY, cardNo, markedArray);
}

/**
 * 核心功能：取得或自動分配一張專屬賓果卡
 * 流程：
 * 1. 若網址帶有 ?card=0005 測試參數，可強制預覽指定編號卡片（方便福委測試）
 * 2. 優先檢查 localStorage 是否已有綁定卡片，若有則直接還原
 * 3. 若已設定 Firebase，透過隨機槽位 Transaction 原子搶卡
 * 4. 若尚未設定 Firebase，從內建 100 張預製卡池隨機抽取一張並綁定至 localStorage
 */
export async function getOrClaimPlayerCard() {
  const poolData = await loadCardsPool();
  const cards = poolData.cards || [];

  // 1. 若已設定 Firebase，先同步取得目前雲端局次版本 (roundId) 與清空紅格版本 (clearMarksId)
  // （確保即使使用 ?card=xxxx 測試預覽參數，也不會因本機尚未記錄最新 roundId 而一進頁就誤觸發重新開局！）
  let cloudRoundId = DEFAULT_ROUND_ID;
  let cloudClearMarksId = '';
  if (isFirebaseConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        const { doc, getDoc } = await import('firebase/firestore');
        const roundSnap = await getDoc(doc(db, 'games', 'current'));
        if (roundSnap.exists()) {
          const gData = roundSnap.data() || {};
          if (gData.roundId) cloudRoundId = String(gData.roundId);
          if (gData.clearMarksId) cloudClearMarksId = String(gData.clearMarksId);
          cachedInitialDrawnNumbers = sanitizeDrawnNumbers(gData.drawnNumbers);
        } else {
          cachedInitialDrawnNumbers = [];
        }
      }
    } catch {
      // 無法取得雲端局次時沿用預設值（離線容錯，絕不卡死玩家領卡）
    }
  }

  const savedRoundId = getSavedLocalRoundId();
  const savedClearMarksId = getSavedLocalClearMarksId();
  // 若雲端已經開啟新一局 (與本機記錄的局次不一致)，強制清除上一局的舊卡片與紅星標記
  if (cloudRoundId !== DEFAULT_ROUND_ID && savedRoundId !== cloudRoundId) {
    clearLocalPlayerCardAndMarks();
  } else if (cloudClearMarksId && savedClearMarksId !== cloudClearMarksId) {
    // 若主持人執行過「僅清空全場紅格（保留原卡號）」，清除提早試點的紅格但完整保留原卡號！
    clearLocalPlayerMarksOnly();
  }
  saveLocalRoundId(cloudRoundId);
  if (cloudClearMarksId) {
    saveLocalClearMarksId(cloudClearMarksId);
  }

  // 2. 檢查 URL 是否指定預覽卡號 (例如 ?card=0001)：預覽卡絕不寫入正式 localStorage，避免汙染正式入場卡號與紅格！
  const urlParams = new URLSearchParams(window.location.search);
  const forcedCardNo = urlParams.get('card');
  if (forcedCardNo) {
    const padded = forcedCardNo.padStart(4, '0');
    const found = cards.find((c) => c.cardNo === padded || c.cardId === forcedCardNo);
    if (found) {
      return { ...found, claimMode: 'url_preview' };
    }
  }

  // 2. 檢查 localStorage 是否已有領取過的正式卡片（若先前曾被舊版預覽卡 url_preview 汙染，立即清除並重新領取全新正式卡）
  let localCandidate = null;
  try {
    const existingRaw = localStorage.getItem(STORAGE_CARD_KEY);
    if (existingRaw) {
      const existing = JSON.parse(existingRaw);
      if (existing && existing.claimMode === 'url_preview') {
        clearLocalPlayerCardAndMarks();
      } else if (
        existing &&
        existing.cardNo &&
        Array.isArray(existing.grid) &&
        existing.grid.length === 25
      ) {
        const matchedInPool = cards.find((c) => c.cardNo === existing.cardNo);
        if (matchedInPool) {
          // 若是 Firebase 已設定，先驗證這張本機舊卡是否在雲端已真正綁定到自己
          if (!isFirebaseConfigured()) {
            return { ...matchedInPool, claimMode: existing.claimMode || 'restored' };
          }
          localCandidate = {
            ...matchedInPool,
            claimMode: existing.claimMode || 'restored'
          };
        }
      }
    }
  } catch {
    // 忽略讀取錯誤
  }

  // 3. 若已設定 Firebase：優先驗證本機舊卡雲端歸屬，否則執行隨機槽位原子搶卡
  if (isFirebaseConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        const {
          doc,
          getDoc,
          runTransaction,
          serverTimestamp,
          collection,
          query,
          where,
          limit,
          getDocs
        } = await import('firebase/firestore');
        const deviceId = getOrCreateDeviceId();
        const txHelpers = { doc, runTransaction, serverTimestamp };
        const cardsByNo = new Map(cards.map((c) => [c.cardNo, c]));

        // 若手機先前在 localStorage 有舊卡（含早期未連雲端的 local_pool 卡），確保它已在雲端綁定自己
        if (localCandidate) {
          const existingRef = doc(db, 'cards', localCandidate.cardNo);
          try {
            const snap = await withTimeout(getDoc(existingRef), 8000, 'CLOUD_TIMEOUT');
            const cloudData = snap.exists() ? snap.data() : null;
            if (cloudData && cloudData.claimed && cloudData.claimedBy === deviceId) {
              return saveCardToLocal(localCandidate, 'firebase_transaction');
            }
            if (!cloudData || !cloudData.claimed) {
              const bound = await runTransaction(db, async (tx) => {
                const s = await tx.get(existingRef);
                if (!s.exists() || !s.data().claimed) {
                  tx.set(
                    existingRef,
                    {
                      cardId: localCandidate.cardId,
                      cardNo: localCandidate.cardNo,
                      grid: localCandidate.grid,
                      signature: localCandidate.signature,
                      claimed: true,
                      claimedBy: deviceId,
                      claimedAt: serverTimestamp(),
                      reportedLines: 0,
                      reportedMarkedCount: 1
                    },
                    { merge: true }
                  );
                  return true;
                }
                return s.data().claimedBy === deviceId;
              });
              if (bound) {
                return saveCardToLocal(localCandidate, 'firebase_transaction');
              }
            }
            // 若原本的卡片已被他人搶走，繼續往下分配全新專屬卡
          } catch (verifyErr) {
            // 離線或暫時無網路時仍先恢復本機卡，確保已領卡同仁活動不中斷
            console.warn('雲端驗證本機卡片失敗，先使用本機快取：', verifyErr);
            return localCandidate;
          }
        }

        // ====================================================================
        // 兩段式 500 人高併發防撞發卡引擎（省讀取＋零誤判混合版）：
        // 階段 1：先隨機挑選 6 個槽位快速原子搶卡（前段玩家 0 查詢、單次命中！）
        // 階段 2：先查 claimed == false, limit(30)；若無預鋪空位則查已領卡集合並從 800 卡池反向扣除，
        //         徹底杜絕空庫或半空庫誤判 ALL_CARDS_CLAIMED，且預鋪狀態下不浪費額外讀取！
        // ====================================================================
        const triedSlotNos = new Set();
        const shuffledCards = shuffleArray(cards);
        let networkFatal = false;
        let lastFatalErr = null;

        // 階段 1：快速隨機探測最多 6 次
        const FAST_PROBE_LIMIT = Math.min(6, shuffledCards.length);
        for (let i = 0; i < FAST_PROBE_LIMIT; i++) {
          const candidate = shuffledCards[i];
          triedSlotNos.add(candidate.cardNo);
          try {
            const claimedCard = await tryClaimSlotTransaction(db, candidate, deviceId, txHelpers);
            if (claimedCard) {
              return saveCardToLocal(claimedCard, 'firebase_transaction');
            }
          } catch (txErr) {
            if (isTransactionContentionError(txErr)) {
              continue;
            }
            console.warn('Firestore 快速搶卡連線異常：', txErr);
            networkFatal = true;
            lastFatalErr = txErr;
            break;
          }
        }

        // 階段 2：省讀取查詢空位 ＋ 空庫／半空庫反向扣除終極保底
        if (!networkFatal) {
          const cardsCol = collection(db, 'cards');
          const MAX_QUERY_ROUNDS = 8;

          for (let round = 0; round < MAX_QUERY_ROUNDS; round++) {
            let freeCandidates = [];
            try {
              freeCandidates = await resolveFreeCandidatesHybrid({
                shuffledCards,
                cardsByNo,
                triedSlotNos,
                fetchUnclaimedSlots: async () => {
                  const freeSnap = await withTimeout(
                    getDocs(query(cardsCol, where('claimed', '==', false), limit(30))),
                    CLOUD_OP_TIMEOUT_MS,
                    'CLOUD_TIMEOUT'
                  );
                  const list = [];
                  freeSnap.forEach((d) => {
                    list.push(d.data()?.cardNo || d.id);
                  });
                  return list;
                },
                fetchClaimedSlots: async () => {
                  const claimedSnap = await withTimeout(
                    getDocs(query(cardsCol, where('claimed', '==', true))),
                    CLOUD_OP_TIMEOUT_MS,
                    'CLOUD_TIMEOUT'
                  );
                  const list = [];
                  claimedSnap.forEach((d) => {
                    list.push(d.data()?.cardNo || d.id);
                  });
                  return list;
                },
              });
            } catch (qErr) {
              console.warn('查詢空位異常：', qErr);
              networkFatal = true;
              lastFatalErr = qErr;
              break;
            }

            if (freeCandidates.length === 0) {
              // 800 張卡片確已 100% 全數被領滿！
              throw new Error('ALL_CARDS_CLAIMED');
            }

            // 隨機洗牌這批空位，分散同毫秒搶最後幾張卡的併發衝突
            const randomizedFree = shuffleArray(freeCandidates);
            const triesThisRound = Math.min(6, randomizedFree.length);

            for (let t = 0; t < triesThisRound; t++) {
              const candidate = randomizedFree[t];
              triedSlotNos.add(candidate.cardNo);
              try {
                const claimedCard = await tryClaimSlotTransaction(
                  db,
                  candidate,
                  deviceId,
                  txHelpers
                );
                if (claimedCard) {
                  return saveCardToLocal(claimedCard, 'firebase_transaction');
                }
              } catch (txErr) {
                if (isTransactionContentionError(txErr)) {
                  continue;
                }
                console.warn('Firestore 空位搶卡連線異常：', txErr);
                networkFatal = true;
                lastFatalErr = txErr;
                break;
              }
            }

            if (networkFatal) break;

            // 輕微隨機退避 (60~220ms) 再查最新空位，徹底消滅熱點鎖競爭
            await new Promise((r) => setTimeout(r, 60 + Math.floor(Math.random() * 160)));
          }

          if (!networkFatal) {
            throw new Error('ALL_CARDS_CLAIMED');
          }
        }

        if (networkFatal) {
          throw lastFatalErr || new Error('CLOUD_UNAVAILABLE');
        }
      } else {
        throw new Error('CLOUD_UNAVAILABLE');
      }
    } catch (err) {
      if (err?.message === 'ALL_CARDS_CLAIMED') {
        throw err;
      }
      const errCode = String(err?.code || '').toLowerCase();
      console.warn('Firebase 領卡連線異常（正式環境拒絕靜默發放未登記隨機卡以防撞卡）：', err);
      if (errCode.includes('resource-exhausted') || err?.message === 'CLOUD_QUOTA_EXCEEDED') {
        throw new Error('CLOUD_QUOTA_EXCEEDED');
      }
      throw new Error('CLOUD_UNAVAILABLE');
    }
  }

  // 4. 純單機本地預製卡池模式（僅於尚未設定 Firebase 的離線開發環境使用）
  const randomIdx = Math.floor(Math.random() * cards.length);
  const chosen = cards[randomIdx];
  return saveCardToLocal(chosen, 'local_pool');
}

/**
 * 供管理員 / 福委在測試時「更換另一張測試卡」（正式活動不會顯示給一般玩家，僅在測試工具觸發）
 */
export async function debugSwitchRandomCard() {
  try {
    localStorage.removeItem(STORAGE_CARD_KEY);
    localStorage.removeItem(STORAGE_MARKS_KEY);
  } catch {
    // 忽略
  }
  return getOrClaimPlayerCard();
}

/**
 * 管理員工具：將所有預製賓果卡（目前 800 張）自動分批匯入/重置至 Firebase Firestore
 * （每批最多 400 筆，安全低於 Firestore 單批 500 筆上限，800 張僅需 2 批即完成）
 */
export async function seedCardsPoolToFirestore() {
  if (!isFirebaseConfigured()) {
    throw new Error('尚未填入 Firebase 設定，請先於 src/config/firebaseConfig.js 填入專案設定。');
  }
  const db = await getDb();
  const { writeBatch, doc } = await import('firebase/firestore');
  const poolData = await loadCardsPool();
  const cards = poolData.cards || [];

  const BATCH_LIMIT = 400;
  for (let i = 0; i < cards.length; i += BATCH_LIMIT) {
    const chunk = cards.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const card of chunk) {
      const ref = doc(db, 'cards', card.cardNo);
      batch.set(ref, {
        cardId: card.cardId,
        cardNo: card.cardNo,
        grid: card.grid,
        signature: card.signature,
        claimed: false,
        claimedBy: null,
        claimedAt: null,
        reportedLines: 0,
        reportedMarkedCount: 1,
        reportedMarked: null,
        reportedAt: null
      });
    }
    await withTimeout(batch.commit(), CLOUD_OP_TIMEOUT_MS, 'CLOUD_TIMEOUT');
  }
  return cards.length;
}

/**
 * 主持人端專用：一鍵開啟全新一局（先重置雲端 800 張卡池，再廣播全新 roundId 通知所有手機自動清空並重領新卡）
 */
export async function resetAllGameAndCardsToNewRound() {
  if (!isFirebaseConfigured()) {
    return null;
  }
  await seedCardsPoolToFirestore();
  const db = await getDb();
  const { doc, setDoc, serverTimestamp } = await import('firebase/firestore');
  const newRoundId = `round_${Date.now()}`;
  await withTimeout(
    setDoc(
      doc(db, 'games', 'current'),
      {
        roundId: newRoundId,
        drawnNumbers: [],
        resetAt: serverTimestamp()
      },
      { merge: true }
    ),
    CLOUD_OP_TIMEOUT_MS,
    'CLOUD_TIMEOUT'
  );
  return newRoundId;
}

/**
 * 主持人端專用：即時將主網實際開出的號碼清單同步至 games/current.drawnNumbers
 * 供所有手機玩家端把關「僅允許標記已開出號碼，點未開出號碼立即阻擋並跳錯誤提示」
 */
export async function syncDrawnNumbersToCloud(drawnNumbers) {
  if (!isFirebaseConfigured()) return false;
  try {
    const db = await getDb();
    if (!db) return false;
    const { doc, setDoc, serverTimestamp } = await import('firebase/firestore');
    const clean = Array.isArray(drawnNumbers)
      ? drawnNumbers.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1 && n <= 75)
      : [];
    await setDoc(
      doc(db, 'games', 'current'),
      {
        drawnNumbers: clean,
        drawnUpdatedAt: serverTimestamp()
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('同步主網已開出號碼至雲端失敗（不影響主機抽號）：', err);
    return false;
  }
}

/**
 * 方案 B・主持人／後台專用：一鍵清空全場手機誤點紅格，但【100% 保留所有同仁已領取的專屬卡號】！
 * - 雲端 cards 僅將已領取卡片之 reportedLines / reportedMarked 歸零（不動 claimed / claimedBy / grid）
 * - 廣播全新 clearMarksId 至 games/current，在線手機秒清紅格，鎖屏離線手機下次開啟時自動清紅格且保留原卡號
 * - 若導播電腦當下斷網，優雅回傳 { ok: false, reason: 'offline_or_error' }，絕不影響現場活動進行
 */
export async function clearAllPlayersMarksOnly() {
  if (!isFirebaseConfigured()) {
    return { ok: false, reason: 'not_configured', clearedCards: 0 };
  }
  try {
    const db = await getDb();
    if (!db) {
      return { ok: false, reason: 'no_db', clearedCards: 0 };
    }
    const {
      collection,
      query,
      where,
      getDocs,
      writeBatch,
      doc,
      setDoc,
      serverTimestamp
    } = await import('firebase/firestore');

    // 1. 查詢目前所有已領取卡片並批次清零紅格回報（保留卡號與領取者歸屬，全程帶 12 秒逾時防斷網卡死！）
    const claimedSnap = await withTimeout(
      getDocs(query(collection(db, 'cards'), where('claimed', '==', true))),
      CLOUD_OP_TIMEOUT_MS,
      'CLOUD_TIMEOUT'
    );
    const docs = claimedSnap.docs || [];
    const BATCH_LIMIT = 400;
    for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
      const chunk = docs.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      for (const d of chunk) {
        batch.update(d.ref, {
          reportedLines: 0,
          reportedMarkedCount: 1,
          reportedMarked: null,
          reportedAt: null
        });
      }
      await withTimeout(batch.commit(), CLOUD_OP_TIMEOUT_MS, 'CLOUD_TIMEOUT');
    }

    // 2. 廣播 clearMarksId 通知所有玩家手機就地清空紅格（保留原卡號）
    const newClearMarksId = `clear_${Date.now()}`;
    await withTimeout(
      setDoc(
        doc(db, 'games', 'current'),
        {
          clearMarksId: newClearMarksId,
          marksClearedAt: serverTimestamp()
        },
        { merge: true }
      ),
      CLOUD_OP_TIMEOUT_MS,
      'CLOUD_TIMEOUT'
    );

    return { ok: true, clearMarksId: newClearMarksId, clearedCards: docs.length };
  } catch (err) {
    console.warn('遠端清空全場紅格失敗（可能為離線狀態）：', err);
    return { ok: false, reason: 'offline_or_error', clearedCards: 0, error: err };
  }
}

/**
 * 手機玩家端專用：點擊本地尚未出現之號碼時，主動向雲端快查一次最新已開出清單（附逾時防護絕不卡死）
 */
export async function fetchLatestDrawnNumbersFromCloud(timeoutMs = 2500) {
  if (!isFirebaseConfigured()) {
    return { ok: false, reason: 'not_configured', drawnNumbers: null };
  }
  try {
    const db = await getDb();
    if (!db) return { ok: false, reason: 'no_db', drawnNumbers: null };
    const { doc, getDoc, getDocFromServer } = await import('firebase/firestore');
    const gameRef = doc(db, 'games', 'current');
    // 優先使用 getDocFromServer 強制穿透本地快取，確保即時抓回大螢幕最新開出的號碼
    const readPromise =
      typeof getDocFromServer === 'function' ? getDocFromServer(gameRef) : getDoc(gameRef);
    const snap = await withTimeout(readPromise, timeoutMs, 'CLOUD_TIMEOUT');
    const clean = snap.exists() ? sanitizeDrawnNumbers(snap.data()?.drawnNumbers) : [];
    cachedInitialDrawnNumbers = clean;
    return { ok: true, drawnNumbers: clean };
  } catch (err) {
    console.warn('主動補查雲端開獎號碼逾時或失敗：', err);
    return { ok: false, reason: 'timeout_or_error', drawnNumbers: null };
  }
}

/**
 * 手機玩家端專用：統一監聽 games/current 的主持人控場訊號（開新局／清紅格）與即時已開出號碼清單
 */
export function subscribeGameControl({ onNewRound, onClearMarks, onDrawnNumbers } = {}) {
  let unsubscribe = () => {};
  let cancelled = false;

  async function setupListener() {
    if (!isFirebaseConfigured()) return;
    try {
      const db = await getDb();
      if (!db || cancelled) return;
      const { doc, onSnapshot } = await import('firebase/firestore');
      const roundRef = doc(db, 'games', 'current');

      unsubscribe = onSnapshot(
        roundRef,
        (snap) => {
          if (!snap.exists()) {
            cachedInitialDrawnNumbers = [];
            onDrawnNumbers?.([]);
            return;
          }
          const data = snap.data() || {};
          const newRoundId = data.roundId ? String(data.roundId) : '';
          const newClearMarksId = data.clearMarksId ? String(data.clearMarksId) : '';
          const cleanDrawn = sanitizeDrawnNumbers(data.drawnNumbers);
          cachedInitialDrawnNumbers = cleanDrawn;
          onDrawnNumbers?.(cleanDrawn);

          const currentLocalRound = getSavedLocalRoundId();
          if (newRoundId && newRoundId !== DEFAULT_ROUND_ID && newRoundId !== currentLocalRound) {
            onNewRound?.(newRoundId, newClearMarksId);
            return;
          }

          const currentLocalClear = getSavedLocalClearMarksId();
          if (newClearMarksId && newClearMarksId !== currentLocalClear) {
            onClearMarks?.(newClearMarksId);
          }
        },
        (err) => {
          console.warn('監聽主持人控場狀態失敗：', err);
        }
      );
    } catch (err) {
      console.warn('無法建立主持人控場即時監聽：', err);
    }
  }

  setupListener();

  return () => {
    cancelled = true;
    unsubscribe();
  };
}

/**
 * 相容舊匯出：僅監聽新一局重置
 */
export function subscribeGameRound(onNewRound) {
  return subscribeGameControl({ onNewRound });
}

/**
 * 手機玩家端專用：即時把玩家目前標記的格數與連線數同步回 Firebase Firestore
 * 讓電腦主持人主畫面左上角「即時戰況」能立即顯示現場玩家進度
 */
export async function syncPlayerProgressToCloud(cardNo, lineCount, markedArray) {
  if (!isFirebaseConfigured() || !cardNo) return false;
  try {
    const db = await getDb();
    if (!db) return false;
    const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
    const slotRef = doc(db, 'cards', cardNo);
    const normalizedMarks = Array.isArray(markedArray)
      ? markedArray.map((v, idx) => (idx === 12 ? true : Boolean(v)))
      : null;
    const markedCount = normalizedMarks ? normalizedMarks.filter(Boolean).length : 1;

    await updateDoc(slotRef, {
      reportedLines: Number(lineCount) || 0,
      reportedMarkedCount: markedCount,
      reportedMarked: normalizedMarks,
      reportedAt: serverTimestamp()
    });
    return true;
  } catch (err) {
    console.warn('同步玩家標記進度至雲端失敗（不影響本機遊玩）：', err);
    return false;
  }
}

/**
 * 主持人端專用：即時監聽 Firebase Firestore 中所有已被領取卡片與玩家的即時回報進度
 * 回傳 unsubscribe 函式
 */
export function subscribeClaimedCards(onUpdate) {
  let unsubscribe = () => {};
  let cancelled = false;

  async function setupListener() {
    if (!isFirebaseConfigured()) {
      onUpdate({ claimedCardNos: new Set(), claimedCardsMap: new Map(), firebaseActive: false });
      return;
    }
    try {
      const db = await getDb();
      if (!db || cancelled) return;
      const { collection, onSnapshot } = await import('firebase/firestore');
      const colRef = collection(db, 'cards');

      unsubscribe = onSnapshot(
        colRef,
        (snapshot) => {
          const claimedSet = new Set();
          const claimedCardsMap = new Map();
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data && data.claimed) {
              const cardNo = data.cardNo || docSnap.id;
              claimedSet.add(cardNo);
              const reportedAtMs =
                typeof data.reportedAt?.toMillis === 'function'
                  ? data.reportedAt.toMillis()
                  : typeof data.reportedAt?.seconds === 'number'
                    ? data.reportedAt.seconds * 1000
                    : Number.MAX_SAFE_INTEGER;
              claimedCardsMap.set(cardNo, {
                cardNo,
                claimed: true,
                claimedBy: data.claimedBy || null,
                reportedLines: typeof data.reportedLines === 'number' ? data.reportedLines : 0,
                reportedMarkedCount:
                  typeof data.reportedMarkedCount === 'number' ? data.reportedMarkedCount : 1,
                reportedMarked: Array.isArray(data.reportedMarked) ? data.reportedMarked : null,
                reportedAtMs
              });
            }
          });
          onUpdate({
            claimedCardNos: claimedSet,
            claimedCardsMap,
            firebaseActive: true
          });
        },
        (err) => {
          console.warn('監聽雲端已領卡片狀態異常：', err);
          onUpdate({
            claimedCardNos: new Set(),
            claimedCardsMap: new Map(),
            firebaseActive: false
          });
        }
      );
    } catch (err) {
      console.warn('無法建立 Firestore 即時監聽：', err);
      onUpdate({
        claimedCardNos: new Set(),
        claimedCardsMap: new Map(),
        firebaseActive: false
      });
    }
  }

  setupListener();

  return () => {
    cancelled = true;
    unsubscribe();
  };
}

