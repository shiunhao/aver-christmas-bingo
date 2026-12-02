/**
 * AVer 2026 聖誕祝福抽獎 — 資料模型、示範名單、CSV/TSV/JSON 智慧解析與匯出工具
 * 完整支援 Excel 另存 CSV（UTF-8 / Big5 中文自動偵測）、儲存格內多行換行、以及直接從 Excel 複製貼上
 */

export const STORAGE_ROSTER_KEY = 'aver_xmas_blessing_roster_v1';
export const STORAGE_HISTORY_KEY = 'aver_xmas_blessing_history_v1';
export const STORAGE_SETTINGS_KEY = 'aver_xmas_blessing_settings_v1';

// 內建 10 筆溫馨示範祝福卡片（第 1 筆對齊原設計圖王小明）
export const DEMO_BLESSING_CARDS = [
  {
    id: 'demo-001',
    name: '王小明',
    department: '行政部',
    message:
      '謝謝大家這一年的照顧\n和你們一起工作\n真的很開心！\n祝大家平安健康、\n每天都有笑容，\n聖誕快樂，\n新的一年一起加油！'
  },
  {
    id: 'demo-002',
    name: '林怡君',
    department: '行銷部',
    message:
      '親愛的夥伴們：\n今年每場專案都因為有你們\n而閃閃發光！\n願大家平安喜樂、靈感滿滿，\n聖誕快樂、年終大豐收！'
  },
  {
    id: 'demo-003',
    name: '陳建宏',
    department: '研發一部',
    message:
      '感謝團隊這一年並肩解 Bug、\n一起衝刺每一個里程碑！\n新的一年願大家身體健康、\n準時下班、天天開心，\nMerry Christmas！'
  },
  {
    id: 'demo-004',
    name: '張雅婷',
    department: '人資部',
    message:
      '謝謝每一位 AVer 夥伴的\n溫暖與支持，\n祝福大家聖誕佳節愉快，\n每天都能帶著好心情，\n平安幸福每一天！'
  },
  {
    id: 'demo-005',
    name: '黃志明',
    department: '業務部',
    message:
      '這一年感謝後勤與研發夥伴\n最強力的支援，\n讓我們一起創下亮眼佳績！\n祝大家業績長紅、心想事成，\n聖誕快樂！'
  },
  {
    id: 'demo-006',
    name: '吳佩珊',
    department: '財務部',
    message:
      '祝福各位親愛的同仁\n荷包滿滿、健康平安，\n新的一年事事順心、\n好運連連不間斷，\n度過最溫馨的聖誕節！'
  },
  {
    id: 'demo-007',
    name: '劉俊傑',
    department: '品保部',
    message:
      '感謝大家這一年對品質的\n堅持與全力配合，\n願新的一年專案都順利、\n大家平安喜樂、\n聖誕快樂、闔家平安！'
  },
  {
    id: 'demo-008',
    name: '周佳穎',
    department: '設計部',
    message:
      '謝謝大家總是包容並喜歡\n每一個用心打磨的小細節！\n祝各位夥伴生活充滿驚喜，\n願聖誕老人把好運都送給你！'
  },
  {
    id: 'demo-009',
    name: '許家豪',
    department: '資訊部',
    message:
      '願大家的網路永遠順暢、\n電腦永不當機、\n簡報都一次過關！\n新的一年工作順利快樂滿分，\n聖誕快樂喔！'
  },
  {
    id: 'demo-010',
    name: '鄭詩涵',
    department: '營運部',
    message:
      '能夠在這裡遇見這麼棒的\n同事真的很幸運！\n謝謝你們總是互相幫忙，\n祝大家聖誕快樂、\n新的一年一起更精彩！'
  }
];

/**
 * 加密級高品質亂數產生 0 ~ (max - 1) 整數
 */
export function secureRandomInt(max) {
  if (max <= 1) return 0;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % max;
  }
  return Math.floor(Math.random() * max);
}

/**
 * 產生卡片唯一 ID
 */
export function createCardId(prefix = 'card') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * RFC 4180 標準分隔文字解析器（自動相容逗號 CSV 與 Tab TSV，並完整保留引號內的換行符）
 */
function parseDelimitedMatrix(rawText, delimiter) {
  const text = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"' && cell.length === 0) {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n') {
        row.push(cell.trim());
        if (row.some((v) => v.length > 0)) {
          rows.push(row);
        }
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) {
    rows.push(row);
  }
  return rows;
}

/**
 * 自動偵測文字是 Tab 分隔 (Excel 複製貼上 / TSV) 還是逗號分隔 (CSV)
 */
function detectDelimiter(text) {
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/)[0] || '';
  const tabs = (firstLine.match(/\t/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  return tabs >= commas && tabs > 0 ? '\t' : ',';
}

/**
 * 判斷第一列是否為欄位標題，並智慧對應 姓名 / 部門 / 祝福語 索引
 */
function detectColumnMapping(firstRow) {
  const norm = firstRow.map((h) => h.toLowerCase().replace(/\s+/g, ''));
  let nameIdx = -1;
  let deptIdx = -1;
  let msgIdx = -1;

  norm.forEach((col, idx) => {
    if (
      nameIdx === -1 &&
      /^(姓名|名字|同仁|同仁姓名|員工|員工姓名|得獎者|中獎者|name|fullname|employee)$/.test(col)
    ) {
      nameIdx = idx;
    } else if (
      deptIdx === -1 &&
      /^(部門|單位|組別|課別|處別|所屬部門|department|dept|team|unit)$/.test(col)
    ) {
      deptIdx = idx;
    } else if (
      msgIdx === -1 &&
      /^(聖誕祝福|祝福語|祝福內容|祝福|卡片內容|內容|留言|感言|話語|message|blessing|wish|card|content|note)$/.test(
        col
      )
    ) {
      msgIdx = idx;
    }
  });

  const hasHeader = nameIdx !== -1 || deptIdx !== -1 || msgIdx !== -1;

  if (!hasHeader) {
    // 沒有標題列：若 3 欄以上預設 [0]=姓名, [1]=部門, [2]=祝福語；若 2 欄預設 [0]=姓名, [1]=祝福語
    if (firstRow.length >= 3) {
      return { hasHeader: false, nameIdx: 0, deptIdx: 1, msgIdx: 2 };
    }
    return { hasHeader: false, nameIdx: 0, deptIdx: -1, msgIdx: 1 };
  }

  // 有標題列但少數欄名沒對上時自動補齊空缺欄位
  const used = new Set([nameIdx, deptIdx, msgIdx].filter((v) => v >= 0));
  const nextFree = () => {
    for (let i = 0; i < firstRow.length; i++) {
      if (!used.has(i)) {
        used.add(i);
        return i;
      }
    }
    return -1;
  };
  if (nameIdx === -1) nameIdx = nextFree();
  if (deptIdx === -1 && firstRow.length >= 3) deptIdx = nextFree();
  if (msgIdx === -1) msgIdx = nextFree();

  return { hasHeader: true, nameIdx, deptIdx, msgIdx };
}

/**
 * 將任意 CSV / TSV / JSON 文字解析成標準祝福卡片陣列
 * 回傳 { cards: Array, error?: string }
 */
export function parseBlessingContent(rawText) {
  const trimmed = (rawText || '').replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return { cards: [], error: '內容是空的，請先貼上名單或選擇檔案。' };
  }

  // 1. 嘗試解析 JSON
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.cards)
          ? parsed.cards
          : Array.isArray(parsed.data)
            ? parsed.data
            : null;
      if (!list) {
        return { cards: [], error: 'JSON 格式需為陣列或包含 cards 陣列。' };
      }
      const cards = list
        .map((item, idx) => {
          const name = String(item.name ?? item['姓名'] ?? item['名字'] ?? '').trim();
          const department = String(
            item.department ?? item.dept ?? item['部門'] ?? item['單位'] ?? ''
          ).trim();
          const message = String(
            item.message ?? item.blessing ?? item['聖誕祝福'] ?? item['祝福語'] ?? item['內容'] ?? ''
          )
            .replace(/\\n/g, '\n')
            .trim();
          if (!name && !message) return null;
          return {
            id: item.id || createCardId(`imp${idx}`),
            name: name || `神秘夥伴 #${idx + 1}`,
            department: department || 'AVer 夥伴',
            message: message || '祝大家聖誕快樂、平安健康！'
          };
        })
        .filter(Boolean);

      if (cards.length === 0) {
        return { cards: [], error: 'JSON 內找不到有效的同仁祝福卡片資料。' };
      }
      return { cards };
    } catch {
      return { cards: [], error: 'JSON 格式解析失敗，請確認語法是否正確。' };
    }
  }

  // 2. 解析 CSV / TSV（Excel 複製貼上或 CSV 檔案）
  const delimiter = detectDelimiter(trimmed);
  const matrix = parseDelimitedMatrix(trimmed, delimiter);
  if (matrix.length === 0) {
    return { cards: [], error: '找不到有效的資料列。' };
  }

  const mapping = detectColumnMapping(matrix[0]);
  const startRow = mapping.hasHeader ? 1 : 0;
  const cards = [];

  for (let r = startRow; r < matrix.length; r++) {
    const cols = matrix[r];
    const name = mapping.nameIdx >= 0 ? (cols[mapping.nameIdx] || '').trim() : '';
    const department = mapping.deptIdx >= 0 ? (cols[mapping.deptIdx] || '').trim() : '';
    let message = mapping.msgIdx >= 0 ? (cols[mapping.msgIdx] || '').trim() : '';

    // 若使用者在沒有引號的 CSV 裡多打了逗號導致祝福語被切成多欄，自動將剩餘欄位合併回來
    if (
      delimiter === ',' &&
      mapping.msgIdx >= 0 &&
      mapping.msgIdx === Math.max(mapping.nameIdx, mapping.deptIdx, mapping.msgIdx) &&
      cols.length > mapping.msgIdx + 1
    ) {
      message = cols
        .slice(mapping.msgIdx)
        .map((c) => c.trim())
        .filter(Boolean)
        .join('，');
    }

    // 支援使用者在表格中輸入 \n 或 /n 代表手動換行
    message = message.replace(/\\n/g, '\n');

    if (!name && !message) continue;
    cards.push({
      id: createCardId(`row${r}`),
      name: name || `神秘夥伴 #${cards.length + 1}`,
      department: department || 'AVer 夥伴',
      message: message || '祝大家聖誕快樂、新的一年一起加油！'
    });
  }

  if (cards.length === 0) {
    return {
      cards: [],
      error: '找不到有效的卡片資料，請確認格式為「姓名,部門,聖誕祝福」（或從 Excel 複製三欄貼上）。'
    };
  }

  return { cards };
}

/**
 * 讀取上傳的檔案，自動相容 UTF-8 與 Big5 (繁體中文 Excel CSV 常見編碼)，絕不亂碼！
 */
export async function readFileWithSmartEncoding(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // 若帶有 UTF-8 BOM (EF BB BF)，直接以 UTF-8 解碼
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes);
  }

  // 先嘗試嚴格模式 UTF-8 解碼，若出現非法位元組則自動退回 Big5 (繁體中文 Windows Excel 預設 CSV 編碼)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    try {
      return new TextDecoder('big5').decode(bytes);
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }
}

/**
 * CSV 欄位跳脫（含換行、逗號、雙引號）
 */
function escapeCsvCell(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * 產生含 UTF-8 BOM 的標準 Excel 相容 CSV 字串
 */
export function buildCardsCsv(cards) {
  const header = ['姓名', '部門', '聖誕祝福'].join(',');
  const lines = cards.map((c) =>
    [escapeCsvCell(c.name), escapeCsvCell(c.department), escapeCsvCell(c.message)].join(',')
  );
  return '\uFEFF' + [header, ...lines].join('\r\n');
}

/**
 * 產生含抽獎順序的中獎紀錄 CSV
 */
export function buildWinnersCsv(winners) {
  const header = ['抽獎順序', '姓名', '部門', '聖誕祝福', '抽出時間'].join(',');
  const lines = winners.map((w, idx) =>
    [
      idx + 1,
      escapeCsvCell(w.name),
      escapeCsvCell(w.department),
      escapeCsvCell(w.message),
      escapeCsvCell(w.drawnAt || '')
    ].join(',')
  );
  return '\uFEFF' + [header, ...lines].join('\r\n');
}

/**
 * 觸發瀏覽器下載文字檔案
 */
export function downloadTextFile(filename, content, mimeType = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
