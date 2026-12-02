/**
 * AVer 2026 聖誕幸運賓果 — 300 人同時掃描 QR Code 真實 Firebase Cloud Firestore 實彈壓力測試腳本
 *
 * 測試內容：
 * 1. 將最新 300 張預製卡 (0001 ~ 0300) 初始化至真實 Cloud Firestore
 * 2. 模擬 300 支不同手機在極短時間窗內分波湧入（6 波 × 50 人同時起跑），
 *    執行與前端 cardClaimService.js 完全一致的「兩段式智慧防撞原子交易搶卡」
 * 3. 驗證 300 人 100% 拿到唯一專屬卡（0 撞卡、0 誤降級、0 失敗），並量測真實 P50 / P95 / P99 延遲與配額消耗
 * 4. 追加第 301 ~ 305 位超額測試，驗證 100% 正確回報 ALL_CARDS_CLAIMED 不超發
 * 5. 測試完成後自動把雲端 300 張卡恢復為乾淨未領取狀態 (claimed: false)，零殘留髒資料！
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  writeBatch,
  doc,
  runTransaction,
  serverTimestamp,
  collection,
  query,
  where,
  limit,
  getDocs
} from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = {
  apiKey: 'AIzaSyAkPbLpZhAVqJdFnmpdxEJbpmkzaJrd_Kg',
  authDomain: 'christmas-bingo-cards.firebaseapp.com',
  projectId: 'christmas-bingo-cards',
  storageBucket: 'christmas-bingo-cards.firebasestorage.app',
  messagingSenderId: '483465896160',
  appId: '1:483465896160:web:95992b217a34cefb08f085',
  measurementId: 'G-ZLQ9FVFE00'
};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isContentionError(err) {
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();
  return (
    err?.message === 'SLOT_ALREADY_CLAIMED' ||
    code.includes('aborted') ||
    code.includes('failed-precondition') ||
    code.includes('resource-exhausted') ||
    msg.includes('aborted') ||
    msg.includes('contention') ||
    msg.includes('transaction')
  );
}

async function reset300CardsClean(db, cards) {
  const BATCH_LIMIT = 400;
  for (let i = 0; i < cards.length; i += BATCH_LIMIT) {
    const chunk = cards.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const card of chunk) {
      batch.set(doc(db, 'cards', card.cardNo), {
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
    await batch.commit();
  }
}

async function claimCardLikeRealPhone(db, cards, cardsByNo, deviceId, metrics) {
  const tStart = performance.now();

  const tryClaim = async (candidate) => {
    const slotRef = doc(db, 'cards', candidate.cardNo);
    metrics.txAttempts++;
    return runTransaction(db, async (tx) => {
      metrics.reads++;
      const snap = await tx.get(slotRef);
      if (!snap.exists()) {
        metrics.writes++;
        tx.set(slotRef, {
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
        });
        return candidate.cardNo;
      }
      const data = snap.data();
      if (data.claimed) {
        throw new Error('SLOT_ALREADY_CLAIMED');
      }
      metrics.writes++;
      tx.update(slotRef, {
        claimed: true,
        claimedBy: deviceId,
        claimedAt: serverTimestamp(),
        reportedLines: 0,
        reportedMarkedCount: 1
      });
      return data.cardNo || candidate.cardNo;
    });
  };

  // 階段 1：快速隨機探測最多 3 次
  const shuffled = shuffleArray(cards);
  for (let i = 0; i < 3; i++) {
    try {
      const cardNo = await tryClaim(shuffled[i]);
      return { ok: true, cardNo, ms: performance.now() - tStart, phase: 1 };
    } catch (err) {
      if (isContentionError(err)) {
        metrics.contentions++;
        continue;
      }
      return { ok: false, error: err.code || err.message, ms: performance.now() - tStart };
    }
  }

  // 階段 2：查詢尚未領取空位 (claimed == false, limit 30) 精準搶卡
  const cardsCol = collection(db, 'cards');
  for (let round = 0; round < 10; round++) {
    const freeSnap = await getDocs(query(cardsCol, where('claimed', '==', false), limit(30)));
    metrics.reads += Math.max(1, freeSnap.size);
    metrics.queries++;

    const freeCandidates = [];
    freeSnap.forEach((d) => {
      const no = d.data()?.cardNo || d.id;
      const m = cardsByNo.get(no);
      if (m) freeCandidates.push(m);
    });

    if (freeCandidates.length === 0) {
      return { ok: false, error: 'ALL_CARDS_CLAIMED', ms: performance.now() - tStart };
    }

    const pickedPool = shuffleArray(freeCandidates).slice(0, 6);
    for (const candidate of pickedPool) {
      try {
        const cardNo = await tryClaim(candidate);
        return { ok: true, cardNo, ms: performance.now() - tStart, phase: 2 };
      } catch (err) {
        if (isContentionError(err)) {
          metrics.contentions++;
          continue;
        }
        return { ok: false, error: err.code || err.message, ms: performance.now() - tStart };
      }
    }

    await new Promise((r) => setTimeout(r, 60 + Math.floor(Math.random() * 160)));
  }

  return { ok: false, error: 'ALL_CARDS_CLAIMED', ms: performance.now() - tStart };
}

function percentile(sortedArr, p) {
  if (sortedArr.length === 0) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.floor((p / 100) * sortedArr.length));
  return Math.round(sortedArr[idx]);
}

async function main() {
  const poolPath = path.resolve(__dirname, '../public/data/cards_pool.json');
  const poolData = JSON.parse(fs.readFileSync(poolPath, 'utf-8'));
  const cards = poolData.cards || [];
  const cardsByNo = new Map(cards.map((c) => [c.cardNo, c]));

  console.log(`🚀 啟動真實 Firebase 300 人同時掃碼實彈壓測（專案：${firebaseConfig.projectId}，卡池：${cards.length} 張）`);
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  // Step 1: 同步並清空 300 張卡池
  const tInit = performance.now();
  await reset300CardsClean(db, cards);
  console.log(`✅ [步驟 1] 雲端 300 張卡池初始化完成 (${Math.round(performance.now() - tInit)} ms)`);

  // Step 2: 模擬 300 支手機分 6 波 × 50 人同時湧入（每波間隔 450ms，總計約 2.25 秒內 300 人全數掃完！）
  const metrics = { txAttempts: 0, contentions: 0, queries: 0, reads: 0, writes: 0 };
  const allPromises = [];
  const tWaveStart = performance.now();

  for (let wave = 0; wave < 6; wave++) {
    for (let k = 0; k < 50; k++) {
      const playerNum = wave * 50 + k + 1;
      const deviceId = `stress_dev_${String(playerNum).padStart(4, '0')}_${Date.now()}`;
      allPromises.push(claimCardLikeRealPhone(db, cards, cardsByNo, deviceId, metrics));
    }
    if (wave < 5) {
      await new Promise((r) => setTimeout(r, 450));
    }
  }

  const results = await Promise.all(allPromises);
  const totalWallMs = Math.round(performance.now() - tWaveStart);

  const succeeded = results.filter((r) => r.ok);
  const failed = results.filter((r) => !r.ok);
  const uniqueCardNos = new Set(succeeded.map((r) => r.cardNo));
  const phase1Count = succeeded.filter((r) => r.phase === 1).length;
  const phase2Count = succeeded.filter((r) => r.phase === 2).length;
  const latencies = succeeded.map((r) => r.ms).sort((a, b) => a - b);
  const avgMs = latencies.length
    ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
    : 0;

  // Step 3: 測試第 301 ~ 305 位超額領卡保護
  const overflowResults = await Promise.all(
    Array.from({ length: 5 }, (_, i) =>
      claimCardLikeRealPhone(db, cards, cardsByNo, `overflow_dev_${i + 1}_${Date.now()}`, metrics)
    )
  );
  const overflowAllRejectedCorrectly = overflowResults.every(
    (r) => !r.ok && r.error === 'ALL_CARDS_CLAIMED'
  );

  // Step 4: 測試完畢立即將雲端 300 張卡重置回乾淨未領取狀態，絕不殘留測試髒資料！
  const tClean = performance.now();
  await reset300CardsClean(db, cards);
  console.log(`🧹 [步驟 4] 壓測結束，已自動將雲端 300 張卡還原為乾淨未領取狀態 (${Math.round(performance.now() - tClean)} ms)`);

  console.log('\n================ 📊 真實 FIREBASE 300 人同時掃碼壓測報告 ================');
  console.log(`總併發人數           : 300 人（6 波 × 50 人同毫秒湧入）`);
  console.log(`總完成牆鐘耗時       : ${(totalWallMs / 1000).toFixed(2)} 秒`);
  console.log(`成功領到卡片         : ${succeeded.length} / 300 人`);
  console.log(`唯一不重複卡數       : ${uniqueCardNos.size} 張（重複撞卡數：${succeeded.length - uniqueCardNos.size}）`);
  console.log(`失敗 / 錯誤數        : ${failed.length} 人 ${failed.length ? JSON.stringify(failed.slice(0, 5)) : ''}`);
  console.log(`發卡階段分佈         : 階段1快速直中=${phase1Count} 人 / 階段2精準空位=${phase2Count} 人`);
  console.log(`單人領卡延遲         : 平均=${avgMs}ms | P50=${percentile(latencies, 50)}ms | P95=${percentile(latencies, 95)}ms | P99=${percentile(latencies, 99)}ms | 最大=${Math.round(latencies[latencies.length - 1] || 0)}ms`);
  console.log(`併發衝突自動重試     : ${metrics.contentions} 次（總 Transaction=${metrics.txAttempts} / 空位查詢=${metrics.queries}）`);
  console.log(`Firebase 配額消耗    : 讀取 ≈ ${metrics.reads} 次 (佔每日 50,000 額度 ${(metrics.reads / 500).toFixed(1)}%) | 寫入 ≈ ${metrics.writes} 次 (佔每日 20,000 額度 ${(metrics.writes / 200).toFixed(1)}%)`);
  console.log(`第 301~305 超額保護  : ${overflowAllRejectedCorrectly ? '✅ 全部正確阻擋 (ALL_CARDS_CLAIMED)' : '❌ 異常'}`);
  console.log('=========================================================================\n');

  if (succeeded.length !== 300 || uniqueCardNos.size !== 300 || !overflowAllRejectedCorrectly) {
    process.exit(1);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ 實彈壓測失敗：', err);
  process.exit(1);
});
