/**
 * 2026 AVer 耶誕活動 — 門禁通行與福委管理 PIN 碼安全模組
 * 1. QR Code 內建專屬通行參數 (?pass=aver2026xmas)，現場同仁掃碼自動放行零輸入，外人與爬蟲無法直接裸連領卡
 * 2. 現場備援通關密語預設 1216（活動日期，同時相容 2026 與專屬密鑰），忘記掃碼的同仁手輸即可快速進場
 * 3. 福委管理 PIN 碼預設 1216（活動日期），鎖定所有會廣播影響全場手機的 Firebase 雲端操作
 */

// 玩家掃描 QR Code 自動通行的專屬密鑰（內建於活動海報與大螢幕 QR Code 連結中）
export const PLAYER_ENTRY_PASS = 'aver2026xmas';

// 現場備援手輸通關密語（預設 1216 活動日期，同時相容 2026）
export const PLAYER_BACKUP_CODE = '1216';
export const PLAYER_BACKUP_CODES = ['1216', '2026'];

// 福委管理 PIN 碼（預設活動日期 1216；操作「清空全場手機紅格」與「重置全場手機卡片」前需驗證，同台導播機驗證過一次即記住）
export const ADMIN_PIN_CODE = '1216';

const STORAGE_PLAYER_PASS_KEY = 'aver_xmas_player_pass_ok_v1';
const STORAGE_ADMIN_UNLOCKED_KEY = 'aver_xmas_admin_pin_ok_v2';
const STORAGE_EXISTING_CARD_KEY = 'aver_xmas_bingo_player_card_v1';

/**
 * 產生內含專屬通行參數之玩家領卡完整網址（供 QR Code 與海報下載使用）
 */
export function buildAuthorizedPlayerUrl(basePlayerUrl) {
  try {
    const url = new URL(basePlayerUrl);
    url.searchParams.set('pass', PLAYER_ENTRY_PASS);
    return url.href;
  } catch {
    const sep = basePlayerUrl.includes('?') ? '&' : '?';
    return `${basePlayerUrl}${sep}pass=${PLAYER_ENTRY_PASS}`;
  }
}

/**
 * 驗證手輸或網址參數是否符合入場資格（大小寫不拘、自動去空白）
 */
export function isValidPlayerPassInput(rawInput) {
  const normalized = String(rawInput || '').trim().toLowerCase();
  if (!normalized) return false;
  return (
    normalized === PLAYER_ENTRY_PASS.toLowerCase() ||
    PLAYER_BACKUP_CODES.some((code) => normalized === code.toLowerCase())
  );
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
 * 1. 網址帶有正確 ?pass=aver2026xmas（掃描活動專屬 QR Code）-> 立刻放行、寫入本機憑證，並自動淨化網址列避免外流
 * 2. 手機本機已持有有效入場憑證，或先前已領過合法賓果卡 -> 自動放行
 * 3. 其餘陌生人／網路爬蟲直接裸連 player.html -> 回傳 false，阻擋領卡並顯示入場門禁卡！
 */
export function resolveInitialPlayerAccess() {
  if (typeof window === 'undefined') return true;

  try {
    const url = new URL(window.location.href);
    const passParam = url.searchParams.get('pass');
    if (passParam && isValidPlayerPassInput(passParam)) {
      grantLocalPlayerAccess();
      // 將網址列上的 pass 參數低調清除（保留 ?card= 預覽參數），避免有人截圖分享網址時把通行參數外流
      url.searchParams.delete('pass');
      const cleaned = url.pathname + (url.search ? url.search : '') + (url.hash || '');
      try {
        window.history.replaceState({}, '', cleaned);
      } catch {
        // 忽略瀏覽器 history 限制
      }
      return true;
    }
  } catch {
    // 忽略 URL 解析例外
  }

  try {
    if (localStorage.getItem(STORAGE_PLAYER_PASS_KEY) === PLAYER_ENTRY_PASS) {
      return true;
    }
    // 兼容已領取過專屬卡片的舊手機（避免更新上線當下誤鎖已入場同仁）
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
