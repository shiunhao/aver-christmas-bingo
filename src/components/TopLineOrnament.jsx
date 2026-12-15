import React, { useState, useEffect, useMemo, useRef } from 'react';
import { loadCardsPool, subscribeClaimedCards } from '../services/cardClaimService';
import { isFirebaseConfigured } from '../config/firebaseConfig';
import {
  evaluateVerifiedPlayerMarks,
  verifyCardAgainstDrawnNumbers
} from '../utils/bingoEngine';
import { soundEngine } from '../utils/soundEngine';
import {
  PixelPlaqueBg,
  PixelTopGarland,
  PixelTwinBells,
  PixelTierBadge,
  PixelSparkle,
  PixelCloseIcon,
} from './PixelOrnamentArt';

// 會場控時規則：只抓前 10 位達成連線（≥ 1 條線）的幸運得主
const TARGET_WINNER_COUNT = 10;

export default function TopLineOrnament({
  drawnNumbers,
  isRolling,
  onInspectCard
}) {
  const [allCards, setAllCards] = useState([]);
  const [claimedCardsMap, setClaimedCardsMap] = useState(new Map());
  const [showDropdown, setShowDropdown] = useState(false);

  // 首次有人達成連線，或滿 10 位名額達標時的慶祝搖鈴與紅金橫幅
  const [isRinging, setIsRinging] = useState(false);
  const [milestoneToast, setMilestoneToast] = useState(null);

  const prevCountRef = useRef(0);
  const firstConnectedAtRef = useRef(new Map());
  const ringTimerRef = useRef(null);

  // 載入預製卡池並即時監聽 Firebase 已領取卡片與手機即時回報進度
  useEffect(() => {
    loadCardsPool()
      .then((data) => {
        if (data && Array.isArray(data.cards)) {
          setAllCards(data.cards);
        }
      })
      .catch(() => {});

    const unsubscribe = subscribeClaimedCards(({ claimedCardsMap: cloudMap }) => {
      if (cloudMap) {
        setClaimedCardsMap(cloudMap);
      }
    });

    return () => {
      unsubscribe();
      if (ringTimerRef.current) clearTimeout(ringTimerRef.current);
    };
  }, []);

  // 統計全場已達成連線（≥ 1 條有效連線）之人數與卡片名單
  // 防作弊鐵律：100% 僅採計「玩家標記 ∩ 主機實際已開出號碼」交集結果
  const stats = useMemo(() => {
    if (allCards.length === 0 || !Array.isArray(drawnNumbers) || drawnNumbers.length === 0) {
      firstConnectedAtRef.current.clear();
      return {
        connectedCount: 0,
        connectedCards: []
      };
    }

    const hasClaimed = claimedCardsMap.size > 0;
    // Firebase 已啟用模式下，若尚無任何人領卡，一律維持 0 人連線，不拿空卡池虛報
    if (isFirebaseConfigured() && !hasClaimed) {
      return {
        connectedCount: 0,
        connectedCards: []
      };
    }

    const targetCards = hasClaimed
      ? allCards.filter((c) => claimedCardsMap.has(c.cardNo))
      : allCards;

    const nowTs = Date.now();
    const activeSet = new Set();
    const connectedCards = [];

    for (const card of targetCards) {
      const cloudInfo = claimedCardsMap.get(card.cardNo);
      let lineCount = 0;

      if (hasClaimed && cloudInfo) {
        if (Array.isArray(cloudInfo.reportedMarked) && cloudInfo.reportedMarked.length === 25) {
          const verifiedEval = evaluateVerifiedPlayerMarks(
            card,
            cloudInfo.reportedMarked,
            drawnNumbers
          );
          lineCount = verifiedEval.lineCount;
        } else {
          const officialRes = verifyCardAgainstDrawnNumbers(card, drawnNumbers);
          lineCount = Math.min(cloudInfo.reportedLines || 0, officialRes.lineCount);
        }
      } else {
        const officialRes = verifyCardAgainstDrawnNumbers(card, drawnNumbers);
        lineCount = officialRes.lineCount;
      }

      if (lineCount >= 1) {
        activeSet.add(card.cardNo);
        if (!firstConnectedAtRef.current.has(card.cardNo)) {
          const reportedTs =
            typeof cloudInfo?.reportedAtMs === 'number' && Number.isFinite(cloudInfo.reportedAtMs)
              ? cloudInfo.reportedAtMs
              : nowTs;
          firstConnectedAtRef.current.set(card.cardNo, reportedTs);
        }
        connectedCards.push({
          cardNo: card.cardNo,
          orderTs: firstConnectedAtRef.current.get(card.cardNo)
        });
      }
    }

    // 移除因重新開局或取消標記而不再連線的舊紀錄
    for (const key of Array.from(firstConnectedAtRef.current.keys())) {
      if (!activeSet.has(key)) {
        firstConnectedAtRef.current.delete(key);
      }
    }

    // 依先達成連線時間由先到後排序（同時間依卡號排），方便抓前 10 位得主
    connectedCards.sort((a, b) => {
      if (a.orderTs !== b.orderTs) return a.orderTs - b.orderTs;
      return a.cardNo.localeCompare(b.cardNo);
    });

    return {
      connectedCount: connectedCards.length,
      connectedCards
    };
  }, [allCards, claimedCardsMap, drawnNumbers]);

  // 僅於「首次有人達成連線 (0 → ≥1)」與「達成 10 位名額 (<10 → ≥10)」兩大里程碑搖鈴跳橫幅
  useEffect(() => {
    if (isRolling) return;

    const curr = stats.connectedCount;
    const prev = prevCountRef.current;

    if (curr === 0) {
      prevCountRef.current = 0;
      setIsRinging(false);
      setMilestoneToast(null);
      return;
    }

    const hitFirstWinner = prev === 0 && curr >= 1;
    const hitTargetCap = prev < TARGET_WINNER_COUNT && curr >= TARGET_WINNER_COUNT;

    if (hitTargetCap || hitFirstWinner) {
      prevCountRef.current = curr;
      setIsRinging(true);
      setMilestoneToast({
        type: hitTargetCap ? 'cap' : 'first',
        count: curr,
        id: Date.now()
      });

      setTimeout(() => {
        soundEngine.playTreeChime();
      }, 220);

      if (ringTimerRef.current) clearTimeout(ringTimerRef.current);
      ringTimerRef.current = setTimeout(() => {
        setIsRinging(false);
        setMilestoneToast(null);
      }, 4500);
    } else {
      prevCountRef.current = curr;
    }
  }, [stats.connectedCount, isRolling]);

  // 單純依「尚無人連線 / 已有人連線 / 10 位名額已滿」切換樣式，不再顯示最高幾條線
  const tierInfo = useMemo(() => {
    const count = stats.connectedCount;
    if (count === 0) {
      return {
        tierClass: 'tier-0',
        badgeTitle: '聖誕連線戰況',
        mainText: '等待連線誕生'
      };
    }
    if (count >= TARGET_WINNER_COUNT) {
      return {
        tierClass: 'tier-4',
        badgeTitle: `${TARGET_WINNER_COUNT} 位名額已達標！`,
        mainText: ''
      };
    }
    return {
      tierClass: 'tier-1',
      badgeTitle: '有人達成連線！',
      mainText: ''
    };
  }, [stats.connectedCount]);

  return (
    <div
      className={`top-left-xmas-ornament ${tierInfo.tierClass} ${
        isRinging ? 'is-ringing' : ''
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 聖誕花環金鈴鐺主掛牌（點擊可查看已達成連線的卡片編號） */}
      <button
        type="button"
        className="ornament-main-plaque"
        onClick={() => {
          soundEngine.playClick();
          setShowDropdown((prev) => !prev);
        }}
        title="點擊查看已達成連線的卡片編號"
      >
        {/* 16-bit 點陣切角木框底板 */}
        <PixelPlaqueBg tierClass={tierInfo.tierClass} />

        {/* 頂部點陣松枝與粉紅蝴蝶結裝飾 */}
        <div className="ornament-holly-garland" aria-hidden="true">
          <PixelTopGarland />
        </div>

        {/* 左側搖擺的點陣聖誕雙金鈴鐺 + 滿 10 位達標徽章 */}
        <div className="ornament-bell-cluster">
          <PixelTwinBells />
          {stats.connectedCount >= TARGET_WINNER_COUNT && (
            <span className="ornament-char-badge">
              <PixelTierBadge tierClass="tier-4" />
            </span>
          )}
        </div>

        {/* 右側文字戰況區 */}
        <div className="ornament-text-col">
          <div className="ornament-sub-label">
            <span>{tierInfo.badgeTitle}</span>
          </div>
          <div className="ornament-main-status">
            {stats.connectedCount > 0 ? (
              <>
                已有 <strong className="ornament-line-num">{stats.connectedCount}</strong> 人連線
              </>
            ) : (
              <span className="ornament-zero-text">{tierInfo.mainText}</span>
            )}
          </div>
        </div>

        {/* 環繞閃耀點陣星芒粒子（當有人達成連線時浮現） */}
        {stats.connectedCount > 0 && (
          <div className="ornament-sparkles" aria-hidden="true">
            <PixelSparkle className="sp-star s1" />
            <PixelSparkle className="sp-star s2" />
            <PixelSparkle className="sp-star s3" />
            <PixelSparkle className="sp-star s4" />
          </div>
        )}
      </button>

      {/* 首次有人連線或達標 10 位名額時彈出的紅金慶祝彩帶 */}
      {milestoneToast && (
        <div className="ornament-breakthrough-ribbon" key={milestoneToast.id}>
          <span className="ribbon-icon">
            <PixelTierBadge tierClass={milestoneToast.type === 'cap' ? 'tier-4' : 'tier-1'} />
          </span>
          <span>
            {milestoneToast.type === 'cap' ? (
              <>
                已有 <strong className="ribbon-num">{milestoneToast.count}</strong> 人連線！已滿 {TARGET_WINNER_COUNT} 位名額！
              </>
            ) : (
              <>
                有人達成連線囉！目前已有 <strong className="ribbon-num">{milestoneToast.count}</strong> 位！
              </>
            )}
          </span>
        </div>
      )}

      {/* 點擊展開：列出所有已達成連線的卡片編號（依先達標排序） */}
      {showDropdown && (
        <div className="ornament-leaders-popover">
          <div className="popover-header-row">
            <span>
              {stats.connectedCount > 0
                ? `已達成連線卡片（共 ${stats.connectedCount} 位）`
                : '尚無連線卡片'}
            </span>
            <button
              type="button"
              className="popover-close"
              onClick={() => setShowDropdown(false)}
              aria-label="關閉卡片列表"
            >
              <PixelCloseIcon />
            </button>
          </div>

          {stats.connectedCount === 0 ? (
            <div className="popover-empty">目前尚未有卡片達成連線</div>
          ) : (
            <div className="popover-chips-wrap">
              {stats.connectedCards.map((item, idx) => (
                <button
                  key={item.cardNo}
                  type="button"
                  className="leader-card-chip"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowDropdown(false);
                    onInspectCard?.(item.cardNo);
                  }}
                  title={`第 ${idx + 1} 位達成連線 — 點擊開啟驗獎盤面`}
                >
                  #{idx + 1} 編號 {item.cardNo}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
