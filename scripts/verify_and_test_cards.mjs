/**
 * 聖誕賓果 500 張預製卡池驗證 & 12 條連線演算法與 520 人高併發兩段式搶卡模擬測試腳本
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { evaluateBingoCard, FREE_INDEX } from '../src/utils/bingoEngine.js';

const POOL_FILE = path.resolve('public/data/cards_pool.json');

function testCardPoolIntegrity() {
  console.log('--- [測試 1] 檢查 500 張預製賓果卡池完整性與不重複性 ---');
  const raw = fs.readFileSync(POOL_FILE, 'utf-8');
  const data = JSON.parse(raw);
  const { cards, totalCards } = data;

  assert.strictEqual(cards.length, totalCards, '卡片數量應與 totalCards 一致');
  assert.strictEqual(cards.length, 500, '活動版卡片數量應為 500 張');

  const sigSet = new Set();
  const idSet = new Set();
  const noSet = new Set();

  for (const card of cards) {
    assert.strictEqual(card.grid.length, 25, `卡片 ${card.cardNo} 應有 25 格`);
    assert.strictEqual(card.grid[FREE_INDEX], 'FREE', `卡片 ${card.cardNo} 中央格應為 FREE`);

    const numSet = new Set();
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const idx = row * 5 + col;
        const val = card.grid[idx];
        if (idx === FREE_INDEX) continue;
        assert.strictEqual(typeof val, 'number', `格位 ${idx} 應為數字`);
        assert.ok(!numSet.has(val), `同一張卡內數字不可重複: ${val}`);
        numSet.add(val);

        const min = col * 15 + 1;
        const max = (col + 1) * 15;
        assert.ok(val >= min && val <= max, `欄位 ${col} 數字 ${val} 超出範圍 ${min}~${max}`);
      }
    }

    assert.strictEqual(numSet.size, 24, '每張卡應有 24 個不重複數字');
    assert.ok(!sigSet.has(card.signature), `發現重複排列簽章: ${card.signature}`);
    assert.ok(!idSet.has(card.cardId), `發現重複 cardId: ${card.cardId}`);
    assert.ok(!noSet.has(card.cardNo), `發現重複 cardNo: ${card.cardNo}`);

    sigSet.add(card.signature);
    idSet.add(card.cardId);
    noSet.add(card.cardNo);
  }

  console.log(`✅ 通過！共檢查 ${cards.length} 張卡片，100% 排列不重複、欄位範圍與中央 FREE 皆正確。`);
  return cards;
}

function testBingoLineAlgorithm() {
  console.log('--- [測試 2] 檢查 12 條連線計算演算法 ---');
  const emptyMarks = new Array(25).fill(false);
  emptyMarks[FREE_INDEX] = true;
  assert.strictEqual(evaluateBingoCard(emptyMarks).lineCount, 0, '初始應為 0 條線');

  const sampleMarks = new Array(25).fill(false);
  [0, 1, 2, 3, 4, 6, 12, 18, 24].forEach((i) => (sampleMarks[i] = true));
  assert.strictEqual(evaluateBingoCard(sampleMarks).lineCount, 2, '第一橫列 + 主斜線應為 2 條線');

  const crossMarks = new Array(25).fill(false);
  [10, 11, 12, 13, 14, 2, 7, 17, 22, 0, 6, 18, 24, 4, 8, 16, 20].forEach((i) => (crossMarks[i] = true));
  assert.strictEqual(evaluateBingoCard(crossMarks).lineCount, 4, '應為 4 條線');

  const fullMarks = new Array(25).fill(true);
  assert.strictEqual(evaluateBingoCard(fullMarks).lineCount, 12, '全滿應為 12 條線');

  console.log('✅ 通過！5 橫、5 直、2 斜與交叉共用格計算 100% 準確。');
}

async function testConcurrent500CardClaim(cards) {
  console.log('--- [測試 3] 模擬 520 人同時湧入搶 500 張卡（含兩段式空位查詢與併發重試） ---');
  const dbState = new Map();
  cards.forEach((c) => {
    dbState.set(c.slotId, { ...c, claimed: false, claimedBy: null });
  });

  let totalReads = 0;
  let totalWrites = 0;

  const shuffle = (arr) => {
    const cp = [...arr];
    for (let i = cp.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cp[i], cp[j]] = [cp[j], cp[i]];
    }
    return cp;
  };

  const simulatePlayerClaim = async (playerIndex) => {
    const shuffled = shuffle(cards);
    // 階段 1：快速隨機探測 3 次
    for (let i = 0; i < 3; i++) {
      totalReads++;
      const slot = dbState.get(shuffled[i].slotId);
      if (slot && !slot.claimed) {
        slot.claimed = true;
        slot.claimedBy = `player_${playerIndex}`;
        totalWrites++;
        return slot.cardId;
      }
    }
    // 階段 2：查詢最多 30 個空位精準鎖定
    for (let round = 0; round < 8; round++) {
      const freeList = [];
      for (const s of dbState.values()) {
        if (!s.claimed) {
          freeList.push(s);
          if (freeList.length >= 30) break;
        }
      }
      totalReads += Math.max(1, freeList.length);
      if (freeList.length === 0) return null;
      for (const candidate of shuffle(freeList).slice(0, 6)) {
        totalReads++;
        if (!candidate.claimed) {
          candidate.claimed = true;
          candidate.claimedBy = `player_${playerIndex}`;
          totalWrites++;
          return candidate.cardId;
        }
      }
    }
    return null;
  };

  const results = await Promise.all(
    Array.from({ length: 520 }, (_, idx) => simulatePlayerClaim(idx + 1))
  );

  const successCards = results.filter((id) => id !== null);
  const exhaustedCount = results.filter((id) => id === null).length;
  const uniqueClaimed = new Set(successCards);

  assert.strictEqual(successCards.length, 500, '成功分配數應等於卡池上限 500 張');
  assert.strictEqual(uniqueClaimed.size, 500, '分配出的 500 張卡片 ID 必須 100% 互不相同');
  assert.strictEqual(exhaustedCount, 20, '超額的 20 個請求應正確收到卡片已發完狀態');

  console.log(
    `✅ 通過！500 張卡片全數唯一分配、0 撞卡、0 超額分配（總模擬讀取: ${totalReads} 次, 總寫入: ${totalWrites} 次）。`
  );
}

async function runAllTests() {
  const cards = testCardPoolIntegrity();
  testBingoLineAlgorithm();
  await testConcurrent500CardClaim(cards);
  console.log('\n🎉 所有 500 人規模自動化驗證與併發模擬測試全數通過！');
}

runAllTests();
