/**
 * 2026 AVer 耶誕活動 — 門禁 PIN 碼驗證與福委管理 PIN 碼安全模組
 * 1. 全場掃描 QR Code 或開啟 player.html 皆須先輸入現場 4 碼入場 PIN 碼（預設 1216，同時相容 2026），外人與舊連結皆無法繞過領卡
 * 2. 驗證通過領卡後自動於該手機本機記住憑證，後續誤重整或切回分頁皆免重複輸入
 * 3. 福委管理 PIN 碼預設 1216（活動日期），鎖定所有會廣播影響全場手機的 Firebase 雲端操作
 */

// 福委管理 PIN 碼（主網密碼預設 1216；手機端賓果入場 PIN 碼 100% 同步採用同一組主網密碼，活動現場公布）
export const ADMIN_PIN_CODE = '1216';

// 玩家入場驗證通過之本機憑證標記
export const PLAYER_ENTRY_PASS = `pin_verified_${ADMIN_PIN_CODE}`;

// 手機端現場入場 PIN 碼（嚴格與主網密碼 ADMIN_PIN_CODE 唯一同步，移除其他相容碼防猜測）
export const PLAYER_BACKUP_CODE = ADMIN_PIN_CODE;
export const PLAYER_BACKUP_CODES = [ADMIN_PIN_CODE];

const STORAGE_PLAYER_PASS_KEY = 'aver_xmas_player_pass_ok_v3';
const STORAGE_ADMIN_UNLOCKED_KEY = 'aver_xmas_admin_pin_ok_v2';
const STORAGE_EXISTING_CARD_KEY = 'aver_xmas_bingo_player_card_v1';

/**
 * 產生乾淨之玩家領卡網址（供 QR Code 與海報下載使用，掃碼進場一律強制驗證現場 PIN 碼）
 */
export function buildAuthorizedPlayerUrl(basePlayerUrl) {
  try {
    const url = new URL(basePlayerUrl);
    url.searchParams.delete('pass');
    return url.href;
  } catch {
    return basePlayerUrl.split('?')[0];
  }
}

/**
 * 驗證手輸入場 PIN 碼是否正確（自動去除前後空白）
 */
export function isValidPlayerPassInput(rawInput) {
  const normalized = String(rawInput || '').trim().toLowerCase();
  if (!normalized) return false;
  return PLAYER_BACKUP_CODES.some((code) => normalized === code.toLowerCase());
}

/**
 * 寫入本機玩家入場憑證（此手機後續重整、重開分頁皆直接自動放行）
 */
export function grantLocalPlayerAccess() {
  try {
    localStorage.setItem(STORAGE_PLAYER_PASS_KEY, PLAYER_ENTRY_PASS);
  } catch {
    // 忽略無痕模式寫入限制
  }
}

/**
 * 檢查玩家目前是否具備入場資格：
 * 1. 就算掃描舊海報帶有 ?pass= 參數亦不免密放行（自動淨化網址列），一律要求輸入現場 4 碼 PIN 碼！
 * 2. 僅在該手機已輸入正確 PIN 碼取得本機憑證、或先前已合法領取過專屬賓果卡時自動放行（避免遊戲中重整被踢出）
 * 3. 其餘所有全新裝置／無痕視窗／掃碼進場一律回傳 false，顯示門禁 PIN 碼驗證畫面
 */
export function resolveInitialPlayerAccess() {
  if (typeof window === 'undefined') return true;

  // 若網址殘留舊版 ?pass= 參數，先行淨化網址列且絕不自動放行
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('pass')) {
      url.searchParams.delete('pass');
      const cleaned = url.pathname + (url.search ? url.search : '') + (url.hash || '');
      try {
        window.history.replaceState({}, '', cleaned);
      } catch {
        // 忽略瀏覽器 history 限制
      }
    }
  } catch {
    // 忽略 URL 解析例外
  }

  try {
    if (localStorage.getItem(STORAGE_PLAYER_PASS_KEY) === PLAYER_ENTRY_PASS) {
      return true;
    }
    // 保留已領取過專屬卡片的手機（避免已入場同仁誤按重整被踢回門禁）
    const existingCardRaw = localStorage.getItem(STORAGE_EXISTING_CARD_KEY);
    if (existingCardRaw) {
      const parsed = JSON.parse(existingCardRaw);
      if (parsed && parsed.cardNo && Array.isArray(parsed.grid) && parsed.grid.length === 25) {
        grantLocalPlayerAccess();
        return true;
      }
    }
  } catch {
    // 忽略讀取限制
  }

  return false;
}

/**
 * 檢查目前導播電腦是否已通過福委 PIN 碼驗證
 */
export function isAdminPinUnlocked() {
  if (typeof window === 'undefined') return false;
  try {
    return (
      sessionStorage.getItem(STORAGE_ADMIN_UNLOCKED_KEY) === '1' ||
      localStorage.getItem(STORAGE_ADMIN_UNLOCKED_KEY) === '1'
    );
  } catch {
    return false;
  }
}

/**
 * 驗證福委管理 PIN 碼，通過後自動於本機記住（活動全程不需重複輸入）
 */
export function verifyAndUnlockAdminPin(rawPin) {
  const normalized = String(rawPin || '').trim();
  if (normalized === ADMIN_PIN_CODE) {
    try {
      sessionStorage.setItem(STORAGE_ADMIN_UNLOCKED_KEY, '1');
      localStorage.setItem(STORAGE_ADMIN_UNLOCKED_KEY, '1');
    } catch {
      // 忽略寫入限制
    }
    return true;
  }
  return false;
}

/**
 * 清除本機福委解鎖狀態（方便交接電腦或測試重新上鎖）
 */
export function lockAdminPin() {
  try {
    sessionStorage.removeItem(STORAGE_ADMIN_UNLOCKED_KEY);
    localStorage.removeItem(STORAGE_ADMIN_UNLOCKED_KEY);
  } catch {
    // 忽略移除限制
  }
}
