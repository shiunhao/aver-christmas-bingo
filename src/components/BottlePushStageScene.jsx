import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AverBrandSvg,
  AverSantaCamSvg,
  MiniBellsBadge,
} from './StageIntermission.jsx';
import {
  computeBottleRankings,
  getTeamScoreInfo,
  playPodiumSfx,
} from '../utils/bottlePushData.js';

const S_SCALE = 1920 / 1376; // 1.395348837（對齊 1376x768 超高清現代韓漫 16:9 底圖）
const Y_CROP = 14;
const STAGE_H = 962;
const withBase = (p) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

// 單點透視消失點（由韓漫底圖雙拼長桌真實左右斜邊交會精算，1~10 刻度一毫米不歪）
const VP_X = 718.8 * S_SCALE;
const VP_Y = -251.1 * S_SCALE - Y_CROP;
const Y_TOP_T1 = 386.0 * S_SCALE - Y_CROP;
const Y_TOP_T2 = 398.0 * S_SCALE - Y_CROP;
const Y_BOT_T1 = 452.5 * S_SCALE - Y_CROP;
const Y_BOT_T2 = 464.5 * S_SCALE - Y_CROP;
const Y_NUM = 446.5 * S_SCALE - Y_CROP;
const Y_REF = 466.0 * S_SCALE - Y_CROP;

const BOTTLE_START_X = 447.0 * S_SCALE; // 623.7px（推瓶男右手掌正前方起點）
const BOTTLE_BOT_Y = 440.0 * S_SCALE - Y_CROP; // 600.0px（長桌賽道中軸）
const BOTTLE_W = 74;

function xAtPerspectiveY(bx, yv) {
  return VP_X + (bx - VP_X) * ((yv - VP_Y) / (Y_REF - VP_Y));
}

// 預先計算 1 ~ 10 每一個分區之精準尺規透視座標與瓶身停靠中心 X
const SCORE_TICKS = Array.from({ length: 10 }, (_, i) => {
  const num = i + 1;
  const bx = (636.0 + i * 62.0) * S_SCALE;
  return {
    num,
    xt1: xAtPerspectiveY(bx, Y_TOP_T1),
    xt2: xAtPerspectiveY(bx, Y_TOP_T2),
    xb1: xAtPerspectiveY(bx, Y_BOT_T1),
    xb2: xAtPerspectiveY(bx, Y_BOT_T2),
    xn: xAtPerspectiveY(bx, Y_NUM),
    stopX: xAtPerspectiveY(bx, BOTTLE_BOT_Y),
  };
});

// 韓漫聖誕樹上 10 顆暖金燈泡＋樹頂星精準對位座標
const TREE_GLOW_BULBS = [
  { x: 1248, y: 40, r: 28, delay: '0.0s' },
  { x: 1226, y: 126, r: 16, delay: '0.6s' },
  { x: 1272, y: 142, r: 16, delay: '1.2s' },
  { x: 1208, y: 186, r: 18, delay: '0.3s' },
  { x: 1264, y: 208, r: 19, delay: '0.9s' },
  { x: 1308, y: 236, r: 18, delay: '1.5s' },
  { x: 1188, y: 266, r: 19, delay: '0.4s' },
  { x: 1248, y: 284, r: 21, delay: '1.1s' },
  { x: 1316, y: 312, r: 19, delay: '0.2s' },
  { x: 1170, y: 332, r: 18, delay: '0.8s' },
];

// 循環示範推瓶劇本（10 分壓線滿分 → 8 分穩拿 → 9 分驚險 → 0 分衝過頭彩蛋）
const DEMO_SCRIPTS = [
  { targetScore: 10, badge: '✨ PERFECT! 10 分滿分！', hostNote: '📝 滿分 +10！', cheers: ['👏 太神啦！', '🎉 壓線滿分！'] },
  { targetScore: 8, badge: '👏 穩健好球！8 分入袋！', hostNote: '📝 紀錄 +8 分！', cheers: ['👍 好穩喔！', '✨ 厲害！'] },
  { targetScore: 9, badge: '🔥 超驚險壓線！9 分！', hostNote: '📝 差點滿分 +9！', cheers: ['😱 好險站穩！', '🔥 超強！'] },
  { targetScore: 0, badge: '💨 哎呀！衝過頭 0 分！', hostNote: '📝 掉出桌緣 0 分', cheers: ['🤣 太大力了！', '💪 下一棒加油！'] },
];

function getScriptForScore(score) {
  const num = Number(score);
  if (!Number.isFinite(num) || num <= 0) {
    return { targetScore: 0, badge: '💨 哎呀！衝過頭 0 分！', hostNote: '📝 掉出桌緣 0 分', cheers: ['🤣 太大力了！', '💪 下一棒加油！'] };
  }
  if (num >= 10) {
    return { targetScore: 10, badge: `✨ PERFECT! ${num} 分滿分！`, hostNote: `📝 滿分 +${num}！`, cheers: ['👏 太神啦！', '🎉 壓線滿分！'] };
  }
  if (num >= 8) {
    return { targetScore: Math.round(num), badge: `🔥 精彩神推！${num} 分！`, hostNote: `📝 已登分 +${num}！`, cheers: ['👏 超準的！', '✨ 好球！'] };
  }
  return { targetScore: Math.max(1, Math.min(10, Math.round(num))), badge: `👍 成功得分！${num} 分！`, hostNote: `📝 已登分 +${num}！`, cheers: ['👏 加油加油！', '✨ 穩住！'] };
}

/**
 * 王者冠軍加大立體皇冠（196 × 140 px，手雕鑲紅藍寶石與星芒光暈）
 */
function GiantChampionCrownSvg() {
  return (
    <svg
      width="196"
      height="140"
      viewBox="0 0 180 132"
      shapeRendering="geometricPrecision"
      className="anim-bp-crown-float"
      style={{
        overflow: 'visible',
        display: 'block',
        filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.48)) drop-shadow(0 0 34px rgba(253,224,71,0.72))',
      }}
    >
      <defs>
        <linearGradient id="bpCrownGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFBE0" />
          <stop offset="32%" stopColor="#FDE047" />
          <stop offset="68%" stopColor="#E5A92A" />
          <stop offset="100%" stopColor="#9A640A" />
        </linearGradient>
        <linearGradient id="bpCrownBack" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D99B26" />
          <stop offset="100%" stopColor="#784705" />
        </linearGradient>
        <radialGradient id="bpRubyGem" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FF8A95" />
          <stop offset="45%" stopColor="#E60012" />
          <stop offset="100%" stopColor="#7A000A" />
        </radialGradient>
        <radialGradient id="bpSapphireGem" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="45%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </radialGradient>
        <radialGradient id="bpCrownHalo" cx="50%" cy="55%" r="52%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.56" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="70" rx="88" ry="56" fill="url(#bpCrownHalo)" />
      <polygon points="18,24 22,34 32,38 22,42 18,52 14,42 4,38 14,34" fill="#FFF7B8" className="anim-bp-star-pulse" />
      <polygon points="164,20 167,28 175,31 167,34 164,42 161,34 153,31 161,28" fill="#FDE047" className="anim-bp-star-pulse" style={{ animationDelay: '0.6s' }} />
      <polygon points="90,0 93,8 101,11 93,14 90,22 87,14 79,11 87,8" fill="#FFFFFF" className="anim-bp-star-pulse" style={{ animationDelay: '1.1s' }} />
      <path d="M 38,94 L 54,40 L 76,68 L 90,34 L 104,68 L 126,40 L 142,94 Z" fill="url(#bpCrownBack)" stroke="#633A04" strokeWidth="2" />
      <path d="M 24,104 L 14,44 L 54,74 L 90,22 L 126,74 L 166,44 L 156,104 Z" fill="url(#bpCrownGold)" stroke="#7A4C06" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 28,96 L 21,54 L 54,79 L 90,31 L 126,79 L 159,54 L 152,96" fill="none" stroke="rgba(255,255,255,0.58)" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="14" cy="40" r="8.5" fill="url(#bpCrownGold)" stroke="#7A4C06" strokeWidth="2.2" />
      <circle cx="12" cy="38" r="2.6" fill="#FFFFFF" opacity="0.85" />
      <circle cx="166" cy="40" r="8.5" fill="url(#bpCrownGold)" stroke="#7A4C06" strokeWidth="2.2" />
      <circle cx="164" cy="38" r="2.6" fill="#FFFFFF" opacity="0.85" />
      <circle cx="90" cy="18" r="11" fill="url(#bpCrownGold)" stroke="#7A4C06" strokeWidth="2.4" />
      <circle cx="87" cy="15" r="3.4" fill="#FFFFFF" opacity="0.9" />
      <rect x="22" y="96" width="136" height="22" rx="7" fill="url(#bpCrownGold)" stroke="#7A4C06" strokeWidth="2.8" />
      <rect x="28" y="100" width="124" height="5" rx="2.5" fill="rgba(255,255,255,0.45)" />
      <polygon points="90,62 101,75 90,88 79,75" fill="url(#bpRubyGem)" stroke="#FFF3C4" strokeWidth="2" />
      <circle cx="52" cy="107" r="6" fill="url(#bpSapphireGem)" stroke="#FFF3C4" strokeWidth="1.6" />
      <circle cx="90" cy="107" r="7" fill="url(#bpRubyGem)" stroke="#FFF3C4" strokeWidth="1.8" />
      <circle cx="128" cy="107" r="6" fill="url(#bpSapphireGem)" stroke="#FFF3C4" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * 亞軍加大立體高訂大銀牌（126 × 126 px，紅藍典禮緞帶＋雙環浮雕＋亮白星芒）
 */
function LargeSilverMedalSvg() {
  return (
    <svg
      width="126"
      height="126"
      viewBox="0 0 120 124"
      shapeRendering="geometricPrecision"
      className="anim-bp-medal-float"
      style={{
        overflow: 'visible',
        display: 'block',
        filter: 'drop-shadow(0 10px 22px rgba(0,0,0,0.48)) drop-shadow(0 0 20px rgba(226,232,240,0.48))',
      }}
    >
      <defs>
        <linearGradient id="bpSilRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="48%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id="bpSilFace" x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="45%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <radialGradient id="bpSilHalo" cx="50%" cy="62%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="76" r="56" fill="url(#bpSilHalo)" />
      <polygon points="32,4 58,46 38,46 14,4" fill="#1D4ED8" stroke="#0F172A" strokeWidth="2" />
      <polygon points="24,4 48,44 43,44 19,4" fill="rgba(255,255,255,0.34)" />
      <polygon points="88,4 62,46 82,46 106,4" fill="#E60012" stroke="#5A0008" strokeWidth="2" />
      <polygon points="96,4 72,44 77,44 101,4" fill="rgba(255,255,255,0.32)" />
      <rect x="46" y="36" width="28" height="11" rx="4" fill="url(#bpSilRim)" stroke="#475569" strokeWidth="2" />
      <circle cx="60" cy="76" r="41" fill="url(#bpSilRim)" stroke="#334155" strokeWidth="3" />
      <circle cx="60" cy="76" r="33" fill="url(#bpSilFace)" stroke="#FFFFFF" strokeWidth="2.2" />
      <circle cx="60" cy="76" r="27" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.7" />
      <path d="M 36,64 Q 56,42 84,56" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <polygon
        points="60,48 62.5,53.5 68.5,54 64,58 65.5,64 60,60.8 54.5,64 56,58 51.5,54 57.5,53.5"
        fill="#475569"
        opacity="0.55"
        transform="translate(0,-3) scale(0.75) translate(20,16)"
      />
      <text
        x="60"
        y="92"
        textAnchor="middle"
        fill="#0F172A"
        stroke="#FFFFFF"
        strokeWidth="2"
        paintOrder="stroke fill"
        style={{ fontFamily: 'Inter, sans-serif', fontSize: '44px', fontWeight: 900 }}
      >
        2
      </text>
      <polygon points="104,50 107,57 114,60 107,63 104,70 101,63 94,60 101,57" fill="#FFFFFF" className="anim-bp-star-pulse" />
      <polygon points="16,58 18.5,63 23.5,65.5 18.5,68 16,73 13.5,68 8.5,65.5 13.5,63" fill="#E2E8F0" className="anim-bp-star-pulse" style={{ animationDelay: '0.8s' }} />
    </svg>
  );
}

/**
 * 季軍加大立體高訂大銅牌（118 × 118 px，松綠紅緞帶＋玫瑰銅雙環浮雕＋暖金星芒）
 */
function LargeBronzeMedalSvg() {
  return (
    <svg
      width="118"
      height="118"
      viewBox="0 0 120 124"
      shapeRendering="geometricPrecision"
      className="anim-bp-medal-float"
      style={{
        overflow: 'visible',
        display: 'block',
        animationDelay: '0.5s',
        filter: 'drop-shadow(0 10px 22px rgba(0,0,0,0.48)) drop-shadow(0 0 20px rgba(251,146,60,0.45))',
      }}
    >
      <defs>
        <linearGradient id="bpBrzRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF0DF" />
          <stop offset="48%" stopColor="#DF8E52" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <linearGradient id="bpBrzFace" x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FFE6CC" />
          <stop offset="48%" stopColor="#E5985E" />
          <stop offset="100%" stopColor="#A8521E" />
        </linearGradient>
        <radialGradient id="bpBrzHalo" cx="50%" cy="62%" r="50%">
          <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.44" />
          <stop offset="100%" stopColor="#FDBA74" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="76" r="56" fill="url(#bpBrzHalo)" />
      <polygon points="32,4 58,46 38,46 14,4" fill="#134232" stroke="#08241A" strokeWidth="2" />
      <polygon points="24,4 48,44 43,44 19,4" fill="rgba(255,255,255,0.28)" />
      <polygon points="88,4 62,46 82,46 106,4" fill="#E60012" stroke="#5A0008" strokeWidth="2" />
      <polygon points="96,4 72,44 77,44 101,4" fill="rgba(255,255,255,0.28)" />
      <rect x="46" y="36" width="28" height="11" rx="4" fill="url(#bpBrzRim)" stroke="#7C2D12" strokeWidth="2" />
      <circle cx="60" cy="76" r="41" fill="url(#bpBrzRim)" stroke="#5C200A" strokeWidth="3" />
      <circle cx="60" cy="76" r="33" fill="url(#bpBrzFace)" stroke="#FFF0DF" strokeWidth="2.2" />
      <circle cx="60" cy="76" r="27" fill="none" stroke="#7C2D12" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.65" />
      <path d="M 36,64 Q 56,42 84,56" fill="none" stroke="#FFF7ED" strokeWidth="4" strokeLinecap="round" opacity="0.58" />
      <text
        x="60"
        y="92"
        textAnchor="middle"
        fill="#3B1804"
        stroke="#FFF0DF"
        strokeWidth="2"
        paintOrder="stroke fill"
        style={{ fontFamily: 'Inter, sans-serif', fontSize: '44px', fontWeight: 900 }}
      >
        3
      </text>
      <polygon points="104,50 107,57 114,60 107,63 104,70 101,63 94,60 101,57" fill="#FDE68A" className="anim-bp-star-pulse" style={{ animationDelay: '0.3s' }} />
      <polygon points="16,58 18.5,63 23.5,65.5 18.5,68 16,73 13.5,68 8.5,65.5 13.5,63" fill="#FFF0DF" className="anim-bp-star-pulse" style={{ animationDelay: '1.0s' }} />
    </svg>
  );
}

/**
 * 噴灑慶祝香檳金與聖誕紅彩帶
 */
export function fireBottleConfetti(rank = 1) {
  try {
    const colors =
      rank === 1
        ? ['#FDE047', '#E60012', '#FFFFFF', '#F59E0B', '#34D399']
        : ['#FDE047', '#E2B857', '#FFFFFF', '#E60012'];
    const count = rank === 1 ? 92 : 52;
    confetti({ particleCount: count, angle: 60, spread: 64, origin: { x: 0.08, y: 0.72 }, colors, zIndex: 9999 });
    confetti({ particleCount: count, angle: 120, spread: 64, origin: { x: 0.92, y: 0.72 }, colors, zIndex: 9999 });
    if (rank === 1) {
      setTimeout(() => {
        confetti({ particleCount: 75, spread: 98, origin: { x: 0.5, y: 0.42 }, colors, zIndex: 9999 });
      }, 280);
    }
  } catch {
    // 忽略無畫布環境錯誤
  }
}

/**
 * =====================================================================
 * 第 10 舞台：《推倒吧!水瓶君》純淨滿版雙姿勢韓漫動態主舞台（快捷鍵 0）
 * - 預載雙關鍵動作幀（Pose 1 蓄力瞄準 ↔ Pose 2 猛撲推瓶與全場舉拳歡呼），長桌與房間 0px 抖動！
 * - 5 階段循環動態推瓶演出（蓄力 3-2-1 → 出手氣浪 → 60fps 滑行＋實木倒影＋亮分刻度 → 爆星歡呼 → 歸位循環）
 * - 頂部純淨精簡標題「推倒吧!水瓶君」＋舞台中央上方（無閃爍紅點）即時上場與冠軍膠囊
 * =====================================================================
 */
export function BottlePushStageScene({
  state,
  onUpdateState,
  animKey = 1,
  entryDelay = 0,
  isActive = true,
}) {
  const {
    teams = [],
    activeTeamId,
    scoreMode = 'rolls',
    rosterOverlayOpen = false,
    lastPushEvent = null,
  } = state || {};

  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  // 5 階段電影級循環推瓶動畫引擎：ready (Pose 1) -> push (Pose 2) -> slide (Pose 2) -> celebrate (Pose 2) -> reset (Pose 1)
  const [cycleNum, setCycleNum] = useState(0);
  const [animPhase, setAnimPhase] = useState('ready');
  const [readyCount, setReadyCount] = useState(3);
  const [bottleMotion, setBottleMotion] = useState({
    x: BOTTLE_START_X,
    yOffset: 0,
    tiltDeg: 0,
    opacity: 1,
    reflectionOpacity: 0.44,
    passedTick: 0,
    trailAlpha: 0,
  });
  const [currentScript, setCurrentScript] = useState(DEMO_SCRIPTS[0]);

  const rafRef = useRef(null);
  const lastConsumedPushIdRef = useRef(null);
  const pendingRealPushRef = useRef(null);

  useEffect(() => {
    if (lastPushEvent && lastPushEvent.id && lastPushEvent.id !== lastConsumedPushIdRef.current) {
      pendingRealPushRef.current = lastPushEvent;
    }
  }, [lastPushEvent]);

  useEffect(() => {
    if (!isActive) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    let cancelled = false;
    const timers = [];

    const runCycle = (idx) => {
      if (cancelled) return;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      let script = DEMO_SCRIPTS[idx % DEMO_SCRIPTS.length];
      if (pendingRealPushRef.current) {
        const ev = pendingRealPushRef.current;
        lastConsumedPushIdRef.current = ev.id;
        pendingRealPushRef.current = null;
        script = {
          ...getScriptForScore(ev.score),
          customLabel: ev.teamName ? `${ev.teamName}・${ev.memberName || ''}` : null,
        };
      }

      setCurrentScript(script);
      setCycleNum((c) => c + 1);
      setAnimPhase('ready');
      setReadyCount(3);
      setBottleMotion({
        x: BOTTLE_START_X,
        yOffset: 0,
        tiltDeg: 0,
        opacity: 1,
        reflectionOpacity: 0.44,
        passedTick: 0,
        trailAlpha: 0,
      });

      // 0.6s -> 倒數 2，1.2s -> 倒數 1（全程維持 Pose 1 蹲低蓄力＋全場屏息期待）
      timers.push(setTimeout(() => !cancelled && setReadyCount(2), 620));
      timers.push(setTimeout(() => !cancelled && setReadyCount(1), 1240));

      // 1.82s：出手猛推瞬間（推瓶男瞬間切換成 Pose 2 猛撲推瓶、氣浪爆射、全場熱血歡呼！）
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setAnimPhase('push');
        }, 1820)
      );

      // 2.02s：進入 60fps 物理滑行階段
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setAnimPhase('slide');

          const isDrop = script.targetScore <= 0;
          const targetTick = SCORE_TICKS[Math.max(0, Math.min(9, script.targetScore - 1))];
          const endX = isDrop ? 1760 : targetTick.stopX;
          const totalDist = endX - BOTTLE_START_X;
          const slideDuration = isDrop ? 2150 : 2250;
          const startTs = performance.now();

          const animateSlide = (now) => {
            if (cancelled) return;
            const elapsed = now - startTs;
            const p = Math.min(1, elapsed / slideDuration);
            const easeOut = isDrop ? 1 - Math.pow(1 - p, 2.05) : 1 - Math.pow(1 - p, 3.15);
            const curX = BOTTLE_START_X + totalDist * easeOut;

            let passed = 0;
            for (let k = 0; k < SCORE_TICKS.length; k += 1) {
              if (curX >= SCORE_TICKS[k].stopX - 42) {
                passed = SCORE_TICKS[k].num;
              }
            }

            let tilt = 0;
            let yOff = 0;
            let op = 1;
            let refOp = 0.44;
            let trail = p < 0.72 ? Math.sin(p * Math.PI) * 0.85 : 0;

            if (isDrop) {
              if (curX > 1688) {
                const dropP = Math.min(1, (curX - 1688) / 72);
                tilt = dropP * 68;
                yOff = dropP * dropP * 115;
                op = Math.max(0, 1 - dropP * 1.15);
                refOp = Math.max(0, 0.44 * (1 - dropP * 2.2));
                trail = 0;
              } else {
                tilt = (1 - p) * 5.5;
              }
            } else if (p < 0.18) {
              tilt = Math.sin((p / 0.18) * Math.PI) * 6.5;
            } else if (p > 0.78) {
              const wobP = (p - 0.78) / 0.22;
              const damp = (1 - wobP) * (script.targetScore >= 9 ? 7.5 : 4.5);
              tilt = Math.sin(wobP * Math.PI * 3.0) * damp;
            }

            setBottleMotion({
              x: curX,
              yOffset: yOff,
              tiltDeg: tilt,
              opacity: op,
              reflectionOpacity: refOp,
              passedTick: isDrop && curX > 1698 ? 0 : passed,
              trailAlpha: trail,
            });

            if (p < 1) {
              rafRef.current = requestAnimationFrame(animateSlide);
            } else {
              setAnimPhase('celebrate');
              setBottleMotion({
                x: endX,
                yOffset: isDrop ? 115 : 0,
                tiltDeg: isDrop ? 68 : 0,
                opacity: isDrop ? 0 : 1,
                reflectionOpacity: isDrop ? 0 : 0.44,
                passedTick: isDrop ? 0 : script.targetScore,
                trailAlpha: 0,
              });
            }
          };

          rafRef.current = requestAnimationFrame(animateSlide);
        }, 2020)
      );

      // 7.35s：淡出歸位回 Pose 1，8.15s 展開下一輪！
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setAnimPhase('reset');
          setBottleMotion((prev) => ({ ...prev, opacity: 0, reflectionOpacity: 0 }));
        }, 7350)
      );

      timers.push(
        setTimeout(() => {
          if (!cancelled) runCycle(idx + 1);
        }, 8150)
      );
    };

    const startDelay = Math.max(0, Math.round(entryDelay * 1000)) + 260;
    const initTimer = setTimeout(() => runCycle(0), startDelay);
    timers.push(initTimer);

    return () => {
      cancelled = true;
      timers.forEach((t) => clearTimeout(t));
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, animKey, entryDelay]);

  const activeTeam = useMemo(
    () => teams.find((t) => t.id === activeTeamId) || teams[0] || null,
    [teams, activeTeamId]
  );

  const closeRosterOverlay = () => {
    if (typeof onUpdateState === 'function') {
      onUpdateState((prev) => ({
        ...prev,
        rosterOverlayOpen: false,
      }));
    }
  };

  const isCelebrating = animPhase === 'celebrate';
  const isPushing = animPhase === 'push';
  const isReady = animPhase === 'ready';
  const showReadyPose = animPhase === 'ready' || animPhase === 'reset';

  return (
    <div
      key={`bottle-push-${animKey}`}
      className="intermission-canvas"
      style={{
        background: '#0D3326',
        fontFamily: "'Microsoft JhengHei', 'Noto Sans TC', sans-serif",
      }}
    >
      {/* 頂部：與「聖誕拍拍印（鍵 3）」100% 同款高訂深松綠香檳金邊標題橫列（極簡乾淨版） */}
      <div
        className="anim-block-down"
        style={{
          animationDelay: d(0.02),
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: '118px',
          zIndex: 30,
          background: 'linear-gradient(90deg, #0D3326 0%, #134232 52%, #0D3326 100%)',
          borderBottom: '3.5px solid #E2B857',
          padding: '0 54px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.24)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              background: '#E60012',
              color: '#FFFFFF',
              fontSize: '15.5px',
              fontWeight: 900,
              letterSpacing: '0.22em',
              padding: '8px 18px',
              borderRadius: '6px',
            }}
          >
            BOTTLE PUSH
          </div>
          <div style={{ fontSize: '46px', fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.08em' }}>
            推倒吧!水瓶君
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center' }}>
          <AverBrandSvg whiteMode width={146} />
        </div>
      </div>

      {/* 滿版 1920 x 962 雙姿勢韓漫動態主舞台 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: '118px',
          width: '1920px',
          height: `${STAGE_H}px`,
          overflow: 'hidden',
        }}
      >
        {/* 層 1A：動作幀 2（猛撲出手推瓶 ＋ 女主持記分 ＋ 全場舉拳大笑歡呼） */}
        <img
          src={withBase('assets/bottlepush/bp_webtoon_stage_962.jpg?v=webtoon3')}
          alt="推倒吧水瓶君實景舞台"
          decoding="sync"
          fetchPriority="high"
          style={{
            position: 'absolute',
            inset: 0,
            width: '1920px',
            height: `${STAGE_H}px`,
            display: 'block',
            zIndex: 1,
          }}
        />
        {/* 層 1B：動作幀 1（蹲低蓄力瞄準 ＋ 女主持側頭關注 ＋ 全場屏息期待），亞像素鎖定長桌與背景零抖動！ */}
        <img
          src={withBase('assets/bottlepush/bp_webtoon_ready_962.jpg?v=pose1')}
          alt="推倒吧水瓶君蓄力準備動作"
          decoding="sync"
          fetchPriority="high"
          style={{
            position: 'absolute',
            inset: 0,
            width: '1920px',
            height: `${STAGE_H}px`,
            display: 'block',
            zIndex: 2,
            opacity: showReadyPose ? 1 : 0,
            transition: showReadyPose ? 'opacity 0.28s ease-out' : 'opacity 0.09s ease-out',
            pointerEvents: 'none',
          }}
        />

        {/* 層 2：純向量動態圖層（聖誕樹呼吸暖光 ＋ 尺規級 1~10 互動亮光刻度 ＋ 推力氣浪 ＋ 爆分星芒與歡呼氣泡） */}
        <svg
          width="1920"
          height={STAGE_H}
          viewBox={`0 0 1920 ${STAGE_H}`}
          shapeRendering="geometricPrecision"
          style={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none' }}
        >
          <defs>
            <radialGradient id="bpWarmBulb" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFDF2" stopOpacity="1" />
              <stop offset="40%" stopColor="#FDE68A" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#E2B857" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="bpSunShaft" cx="15%" cy="0%" r="75%">
              <stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFF9E6" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="bpTrailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFF7CC" stopOpacity="0" />
              <stop offset="65%" stopColor="#FDE68A" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="1920" height="320" fill="url(#bpSunShaft)" />

          {/* 聖誕樹身 10 顆錯峰閃爍暖金燈泡 */}
          <g style={{ mixBlendMode: 'screen' }}>
            {TREE_GLOW_BULBS.map((b, idx) => (
              <circle
                key={idx}
                cx={b.x}
                cy={b.y}
                r={b.r}
                fill="url(#bpWarmBulb)"
                className="anim-pb-bulb-twinkle"
                style={{ animationDelay: b.delay }}
              />
            ))}
          </g>

          {/* 尺規級真實單點透視 1 ~ 10 分數刻度 */}
          {SCORE_TICKS.map((tk) => {
            const isCurrent = bottleMotion.passedTick === tk.num && (animPhase === 'slide' || animPhase === 'celebrate');
            const isPassed = bottleMotion.passedTick > tk.num && animPhase === 'slide';
            return (
              <g key={tk.num}>
                {isCurrent && (
                  <ellipse
                    cx={tk.xn}
                    cy={Y_NUM - 9}
                    rx="32"
                    ry="17"
                    fill="#FDE047"
                    opacity={isCelebrating ? 0.55 : 0.34}
                  />
                )}
                <line
                  x1={tk.xt2}
                  y1={Y_TOP_T2 + 3}
                  x2={tk.xb1}
                  y2={Y_BOT_T1 - 24}
                  stroke={isCurrent ? '#E60012' : '#B08A62'}
                  strokeOpacity={isCurrent ? 0.36 : 0.14}
                  strokeWidth={isCurrent ? 2.2 : 1.4}
                  strokeDasharray="4 5"
                />
                <line
                  x1={tk.xt1}
                  y1={Y_TOP_T1}
                  x2={tk.xt2}
                  y2={Y_TOP_T2}
                  stroke={isCurrent ? '#E60012' : '#C62820'}
                  strokeWidth={isCurrent ? 5.4 : 4.2}
                  strokeLinecap="round"
                />
                <line
                  x1={tk.xb1}
                  y1={Y_BOT_T1}
                  x2={tk.xb2}
                  y2={Y_BOT_T2}
                  stroke={isCurrent ? '#E60012' : '#C62820'}
                  strokeWidth={isCurrent ? 5.6 : 4.4}
                  strokeLinecap="round"
                />
                <text
                  x={tk.xn}
                  y={Y_NUM}
                  textAnchor="middle"
                  fill={isCurrent ? '#D90416' : isPassed ? '#8B5E12' : '#133D29'}
                  style={{
                    fontFamily: "Inter, 'Noto Sans TC', sans-serif",
                    fontSize: isCurrent ? '31px' : '26px',
                    fontWeight: 900,
                    transition: 'font-size 0.12s ease, fill 0.12s ease',
                  }}
                >
                  {tk.num}
                </text>
              </g>
            );
          })}

          {/* 滑行尾跡柔美金光速度帶 */}
          {bottleMotion.trailAlpha > 0.02 && bottleMotion.x > BOTTLE_START_X + 24 && (
            <g opacity={bottleMotion.trailAlpha}>
              <rect
                x={Math.max(BOTTLE_START_X - 8, bottleMotion.x - 195)}
                y={BOTTLE_BOT_Y - 20}
                width={Math.min(185, bottleMotion.x - BOTTLE_START_X)}
                height="16"
                rx="8"
                fill="url(#bpTrailGrad)"
              />
              <line
                x1={Math.max(BOTTLE_START_X, bottleMotion.x - 140)}
                y1={BOTTLE_BOT_Y - 94}
                x2={bottleMotion.x - 36}
                y2={BOTTLE_BOT_Y - 94}
                stroke="#FFFDF2"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.72"
              />
              <line
                x1={Math.max(BOTTLE_START_X, bottleMotion.x - 110)}
                y1={BOTTLE_BOT_Y - 64}
                x2={bottleMotion.x - 34}
                y2={BOTTLE_BOT_Y - 64}
                stroke="#FDE68A"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.65"
              />
            </g>
          )}

          {/* 階段 1 蓄力期：水瓶起點上方倒數預告氣泡 ＋ 蓄力光環 */}
          {isReady && (
            <g key={`ready-${cycleNum}-${readyCount}`}>
              <circle
                cx={BOTTLE_START_X - 42}
                cy={BOTTLE_BOT_Y - 66}
                r="26"
                fill="none"
                stroke="#FDE047"
                strokeWidth="3"
                className="anim-bp-ready-ring"
              />
              <g transform={`translate(${BOTTLE_START_X + 18}, ${BOTTLE_BOT_Y - 192})`}>
                <g className="anim-pb-count-pop">
                  <rect x="-118" y="-26" width="236" height="48" rx="24" fill="rgba(13, 51, 38, 0.94)" stroke="#F7DE8A" strokeWidth="2.8" />
                  <text
                    x="0"
                    y="5"
                    textAnchor="middle"
                    fill="#FFFDF4"
                    style={{ fontFamily: "Inter, 'Noto Sans TC', sans-serif", fontSize: '20px', fontWeight: 900, letterSpacing: '0.06em' }}
                  >
                    🎯 準備出手… <tspan fill="#FDE047" fontSize="24">{readyCount}</tspan>
                  </text>
                </g>
              </g>
            </g>
          )}

          {/* 階段 2 出手猛推瞬間：推瓶男右手前方綻放三道純向量推力氣浪 */}
          {isPushing && (
            <g key={`push-${cycleNum}`} transform={`translate(${BOTTLE_START_X - 24}, ${BOTTLE_BOT_Y - 64})`}>
              <g className="anim-bp-push-wave">
                <path d="M 0,-38 Q 22,0 0,38" fill="none" stroke="#FFFDF2" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M 16,-48 Q 44,0 16,48" fill="none" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" opacity="0.88" />
                <path d="M 32,-34 Q 54,0 32,34" fill="none" stroke="#FF6B78" strokeWidth="3" strokeLinecap="round" opacity="0.72" />
              </g>
            </g>
          )}

          {/* 階段 4 煞停爆分歡呼 */}
          {isCelebrating && (
            <g key={`cel-${cycleNum}`}>
              {currentScript.targetScore > 0 && (
                <g transform={`translate(${Math.min(1655, bottleMotion.x)}, ${BOTTLE_BOT_Y - 82})`}>
                  <g className="anim-bp-burst-stars">
                    {[
                      [-62, -46, 12, '#FDE047'],
                      [64, -52, 13, '#FDE047'],
                      [-78, 8, 9, '#FFFFFF'],
                      [78, 12, 10, '#FF4D5A'],
                      [-36, -82, 10, '#FFFFFF'],
                      [40, -86, 11, '#FDE047'],
                    ].map(([sx, sy, sr, col], idx) => (
                      <polygon
                        key={idx}
                        transform={`translate(${sx}, ${sy})`}
                        points={`0,${-sr} ${(sr * 0.3).toFixed(1)},${(-sr * 0.3).toFixed(1)} ${sr},0 ${(sr * 0.3).toFixed(1)},${(sr * 0.3).toFixed(1)} 0,${sr} ${(-sr * 0.3).toFixed(1)},${(sr * 0.3).toFixed(1)} ${-sr},0 ${(-sr * 0.3).toFixed(1)},${(-sr * 0.3).toFixed(1)}`}
                        fill={col}
                      />
                    ))}
                  </g>
                </g>
              )}

              <g transform={`translate(${Math.min(1660, Math.max(760, bottleMotion.x))}, ${BOTTLE_BOT_Y - 196})`}>
                <g className="anim-pb-count-pop">
                  <rect
                    x="-178"
                    y="-31"
                    width="356"
                    height="58"
                    rx="29"
                    fill={currentScript.targetScore <= 0 ? '#1E293B' : '#E60012'}
                    stroke="#FFF4C8"
                    strokeWidth="3.5"
                  />
                  <polygon
                    points="-12,27 12,27 0,41"
                    fill={currentScript.targetScore <= 0 ? '#1E293B' : '#E60012'}
                  />
                  <text
                    x="0"
                    y="7"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    style={{ fontFamily: "Inter, 'Noto Sans TC', sans-serif", fontSize: '23px', fontWeight: 900, letterSpacing: '0.06em' }}
                  >
                    {currentScript.badge}
                  </text>
                </g>
              </g>

              <g transform="translate(1070, 316)">
                <g className="anim-pb-count-pop" style={{ animationDelay: '0.18s' }}>
                  <rect x="-86" y="-21" width="172" height="40" rx="20" fill="#FFFDF4" stroke="#E2B857" strokeWidth="2.6" />
                  <text
                    x="0"
                    y="6"
                    textAnchor="middle"
                    fill="#0D3326"
                    style={{ fontFamily: "'Noto Sans TC', sans-serif", fontSize: '17px', fontWeight: 900 }}
                  >
                    {currentScript.hostNote}
                  </text>
                </g>
              </g>

              <g transform="translate(640, 682)">
                <g className="anim-bp-cheer-float">
                  <rect x="-76" y="-19" width="152" height="36" rx="18" fill="rgba(13, 51, 38, 0.92)" stroke="#F7DE8A" strokeWidth="2" />
                  <text x="0" y="5" textAnchor="middle" fill="#FFFDF4" style={{ fontSize: '16px', fontWeight: 800 }}>
                    {currentScript.cheers[0]}
                  </text>
                </g>
              </g>
              <g transform="translate(1395, 704)">
                <g className="anim-bp-cheer-float" style={{ animationDelay: '0.24s' }}>
                  <rect x="-84" y="-19" width="168" height="36" rx="18" fill="rgba(230, 0, 18, 0.92)" stroke="#FFF4C8" strokeWidth="2" />
                  <text x="0" y="5" textAnchor="middle" fill="#FFFFFF" style={{ fontSize: '16px', fontWeight: 800 }}>
                    {currentScript.cheers[1]}
                  </text>
                </g>
              </g>
            </g>
          )}
        </svg>

        {/* 層 3：暖光半透明水瓶君 ＋ 60fps 隨瓶同步滑行的四層真實實木桌面光影與垂直鏡面反射倒影 */}
        <div
          style={{
            position: 'absolute',
            left: `${bottleMotion.x}px`,
            top: `${BOTTLE_BOT_Y + bottleMotion.yOffset}px`,
            transform: 'translate(-50%, -100%)',
            width: `${BOTTLE_W}px`,
            zIndex: 6,
            opacity: bottleMotion.opacity,
            transition: animPhase === 'reset' ? 'opacity 0.5s ease' : 'none',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'absolute',
              bottom: '-5px',
              left: '-46px',
              width: '98px',
              height: '18px',
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at 72% 52%, rgba(92, 58, 30, 0.34) 0%, rgba(110, 72, 38, 0.18) 46%, rgba(110, 72, 38, 0) 78%)',
              filter: 'blur(2.5px)',
              transform: 'rotate(-2deg)',
              opacity: bottleMotion.reflectionOpacity > 0 ? 1 : 0,
              zIndex: 1,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-2px',
              left: '52%',
              transform: 'translateX(-50%)',
              width: '56px',
              height: '10px',
              borderRadius: '50%',
              background: 'radial-gradient(ellipse, rgba(64, 38, 18, 0.52) 0%, rgba(78, 48, 24, 0.25) 55%, rgba(78, 48, 24, 0) 85%)',
              filter: 'blur(1.2px)',
              opacity: bottleMotion.reflectionOpacity > 0 ? 1 : 0,
              zIndex: 2,
            }}
          />
          <img
            src={withBase('assets/bottlepush/bp_bottle_warm_2x.png?v=2x')}
            alt=""
            decoding="sync"
            fetchPriority="high"
            style={{
              position: 'absolute',
              bottom: '1px',
              left: 0,
              width: `${BOTTLE_W}px`,
              height: 'auto',
              display: 'block',
              transform: `scaleY(-0.44) rotate(${-bottleMotion.tiltDeg * 0.4}deg)`,
              transformOrigin: 'bottom center',
              opacity: bottleMotion.reflectionOpacity,
              filter: 'blur(1.5px) saturate(0.92) brightness(1.05)',
              WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.86) 0%, rgba(0,0,0,0.38) 26%, rgba(0,0,0,0) 48%)',
              maskImage: 'linear-gradient(to top, rgba(0,0,0,0.86) 0%, rgba(0,0,0,0.38) 26%, rgba(0,0,0,0) 48%)',
              zIndex: 2,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-14px',
              left: '52%',
              transform: 'translateX(-50%)',
              width: '46px',
              height: '22px',
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at 50% 25%, rgba(255, 250, 236, 0.52) 0%, rgba(210, 228, 244, 0.24) 48%, rgba(255, 250, 236, 0) 80%)',
              filter: 'blur(2px)',
              opacity: bottleMotion.reflectionOpacity > 0 ? 1 : 0,
              zIndex: 3,
            }}
          />
          <img
            src={withBase('assets/bottlepush/bp_bottle_warm_2x.png?v=2x')}
            alt="戴聖誕帽水瓶君"
            decoding="sync"
            fetchPriority="high"
            className={isReady ? 'anim-bp-bottle-ready' : ''}
            style={{
              width: `${BOTTLE_W}px`,
              height: 'auto',
              display: 'block',
              position: 'relative',
              zIndex: 4,
              transform: `rotate(${bottleMotion.tiltDeg}deg)`,
              transformOrigin: '50% 96%',
              filter: 'drop-shadow(-3px 2px 3px rgba(96, 62, 32, 0.16))',
            }}
          />
        </div>

        {/* 畫面正中間上方：即時上場典雅金邊膠囊（不透露暫居冠軍以製造緊張感！） */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '20px',
            transform: 'translateX(-50%)',
            zIndex: 22,
            background: 'rgba(13, 51, 38, 0.92)',
            color: '#FFFDF7',
            border: '2px solid #E2B857',
            borderRadius: '999px',
            padding: '10px 34px',
            fontSize: '20px',
            fontWeight: 800,
            letterSpacing: '0.06em',
            whiteSpace: 'nowrap',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.28)',
            backdropFilter: 'blur(6px)',
          }}
        >
          目前上場：<b style={{ color: '#FDE047' }}>{activeTeam ? `${activeTeam.code} ${activeTeam.name}` : '待上場'}</b>
        </div>

        {/* 後台一鍵叫出：不排序參賽隊伍即時戰況表浮層（依出場順序呈現分數，保留名次懸念製造現場緊張感！） */}
        {rosterOverlayOpen && (
          <div
            className="bp-panel-backdrop"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 40,
              background: 'rgba(6, 20, 15, 0.72)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '34px 56px',
            }}
          >
            <div
              className="bp-fancy-modal"
              style={{
                width: '100%',
                maxWidth: '1760px',
                height: '100%',
                maxHeight: '880px',
                background: 'linear-gradient(165deg, rgba(16, 62, 46, 0.96) 0%, rgba(9, 34, 25, 0.98) 100%)',
                border: '3px solid #E2B857',
                borderRadius: '24px',
                boxShadow: '0 28px 80px rgba(0, 0, 0, 0.62), inset 0 0 0 1px rgba(255, 245, 200, 0.22)',
                padding: '28px 36px 30px',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                position: 'relative',
              }}
            >
              {/* 浮層標題列 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px', borderBottom: '2px solid rgba(226, 184, 87, 0.36)', paddingBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                  <div
                    style={{
                      background: '#E60012',
                      color: '#FFFFFF',
                      border: '2px solid #F7DE8A',
                      borderRadius: '10px',
                      padding: '8px 18px',
                      fontSize: '18px',
                      fontWeight: 900,
                      letterSpacing: '0.14em',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    LIVE SCOREBOARD
                  </div>
                  <div>
                    <div style={{ fontSize: '36px', fontWeight: 900, color: '#FFFDF7', letterSpacing: '0.06em', lineHeight: 1.1 }}>
                      《推倒吧!水瓶君》參賽隊伍即時分數表
                    </div>
                    <div style={{ marginTop: '4px', fontSize: '16px', fontWeight: 700, color: '#F7DE8A', letterSpacing: '0.06em' }}>
                      依出場順序顯示各隊即時成績（暫不排序揭曉名次・緊張決戰進行中！）
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeRosterOverlay}
                  style={{
                    background: 'rgba(230, 0, 18, 0.25)',
                    color: '#FFFFFF',
                    border: '2px solid #F7DE8A',
                    borderRadius: '999px',
                    padding: '10px 24px',
                    fontSize: '18px',
                    fontWeight: 900,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  ✕ 關閉戰況表
                </button>
              </div>

              {/* 2 × 5 動態列數不排序原始出場順序隊伍分數格線（不顯示隊員名稱、巨幅放大各棒次得分方塊） */}
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gridTemplateRows: `repeat(${Math.max(1, Math.ceil(teams.length / 2))}, minmax(0, 1fr))`,
                  gap: '14px 22px',
                  overflowY: teams.length > 12 ? 'auto' : 'visible',
                }}
              >
                {teams.map((tm) => {
                  const info = getTeamScoreInfo(tm, scoreMode);
                  const isCurrent = activeTeam && tm.id === activeTeam.id;
                  const isDemo = !tm.ranked;
                  const isCommittee = tm.category === 'committee';
                  const isProduction = tm.category === 'production';
                  const rolls = Array.isArray(tm.rolls) ? tm.rolls : [null, null, null];
                  const isLongName = (tm.name || '').length > 11;

                  return (
                    <div
                      key={tm.id}
                      style={{
                        background: isCurrent
                          ? 'linear-gradient(90deg, rgba(230, 0, 18, 0.28) 0%, rgba(226, 184, 87, 0.18) 100%)'
                          : 'rgba(6, 22, 16, 0.72)',
                        border: isCurrent
                          ? '2.5px solid #FDE047'
                          : isDemo
                          ? '1.8px solid rgba(147, 197, 253, 0.45)'
                          : '1.8px solid rgba(226, 184, 87, 0.36)',
                        borderRadius: '16px',
                        padding: '12px 22px',
                        display: 'grid',
                        gridTemplateColumns: '1.05fr 1.32fr auto',
                        alignItems: 'center',
                        gap: '16px',
                        boxShadow: isCurrent ? '0 0 24px rgba(253, 224, 71, 0.25)' : '0 6px 16px rgba(0, 0, 0, 0.24)',
                        minWidth: 0,
                      }}
                    >
                      {/* 左欄：出場隊號 ＋ 隊名 ＋ 屬性標籤（不顯示各隊員名稱，保留寬敞空間給分數大格） */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                        <span
                          style={{
                            background: isCurrent ? '#E60012' : isDemo ? '#1D4ED8' : 'rgba(226, 184, 87, 0.22)',
                            color: isCurrent || isDemo ? '#FFFFFF' : '#FDE047',
                            border: isCurrent ? '1.5px solid #FFF7CC' : '1px solid rgba(247, 222, 138, 0.4)',
                            borderRadius: '10px',
                            padding: '8px 10px',
                            fontSize: '16px',
                            fontWeight: 900,
                            minWidth: '86px',
                            textAlign: 'center',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          {tm.code}
                        </span>
                        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          <div
                            style={{
                              fontSize: isLongName ? '20px' : '26px',
                              fontWeight: 900,
                              color: '#FFFFFF',
                              lineHeight: isLongName ? 1.2 : 1.15,
                              letterSpacing: isLongName ? '-0.01em' : '0.02em',
                              whiteSpace: isLongName ? 'normal' : 'nowrap',
                              wordBreak: 'break-word',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={tm.name}
                          >
                            {tm.name}
                          </div>
                          {(isCurrent || isDemo || isCommittee || isProduction) && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              {isCurrent && (
                                <span style={{ background: '#FDE047', color: '#451A03', fontSize: '12.5px', fontWeight: 900, padding: '2px 9px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                                  🎯 上場中
                                </span>
                              )}
                              {isCommittee && (
                                <span style={{ background: 'rgba(230, 0, 18, 0.32)', color: '#FECDD3', border: '1px solid rgba(251, 113, 133, 0.55)', fontSize: '12px', fontWeight: 800, padding: '1px 8px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                                  福委成員
                                </span>
                              )}
                              {isProduction && (
                                <span style={{ background: 'rgba(16, 185, 129, 0.25)', color: '#A7F3D0', border: '1px solid rgba(52, 211, 153, 0.5)', fontSize: '12px', fontWeight: 800, padding: '1px 8px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                                  產線隊伍
                                </span>
                              )}
                              {isDemo && (
                                <span style={{ background: 'rgba(59, 130, 246, 0.3)', color: '#BFDBFE', border: '1px solid rgba(147,197,253,0.45)', fontSize: '12px', fontWeight: 800, padding: '1px 8px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                                  示範
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 中欄：各棒次得分超大區塊（第 1～3 棒巨幅放大，後排清晰可讀） */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px', alignItems: 'stretch' }}>
                        {scoreMode === 'manual' && tm.manualTotal !== null && tm.manualTotal !== '' ? (
                          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontSize: '18px', fontWeight: 800, color: '#A7F3D0', background: 'rgba(16, 185, 129, 0.16)', border: '1.5px solid rgba(16, 185, 129, 0.42)', borderRadius: '10px', padding: '10px 22px' }}>
                              總分直輸登錄
                            </span>
                          </div>
                        ) : (
                          [0, 1, 2].map((rIdx) => {
                            const rv = rolls[rIdx];
                            const filled = rv !== null && rv !== '' && Number.isFinite(Number(rv));
                            return (
                              <div
                                key={rIdx}
                                style={{
                                  minHeight: '94px',
                                  background: filled ? 'rgba(226, 184, 87, 0.22)' : 'rgba(255, 255, 255, 0.06)',
                                  border: `2px solid ${filled ? 'rgba(253, 224, 71, 0.72)' : 'rgba(255, 255, 255, 0.18)'}`,
                                  borderRadius: '12px',
                                  padding: '8px 6px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '4px',
                                  boxShadow: filled ? 'inset 0 0 14px rgba(253, 224, 71, 0.14)' : 'none',
                                }}
                              >
                                <div style={{ fontSize: '14px', fontWeight: 800, color: filled ? '#F7DE8A' : 'rgba(255,255,255,0.68)', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                                  第 {rIdx + 1} 棒
                                </div>
                                <div
                                  style={{
                                    fontFamily: 'Inter, sans-serif',
                                    fontSize: '40px',
                                    fontWeight: 900,
                                    color: filled ? (Number(rv) >= 10 ? '#FF6B78' : '#FFF7CC') : 'rgba(255,255,255,0.34)',
                                    lineHeight: 1.05,
                                    textShadow: filled ? '0 3px 10px rgba(0,0,0,0.45)' : 'none',
                                  }}
                                >
                                  {filled ? rv : '—'}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* 右欄：總分欄位（絕不標示第幾名！） */}
                      <div
                        style={{
                          minWidth: '122px',
                          textAlign: 'right',
                          fontFamily: "Inter, 'Microsoft JhengHei', sans-serif",
                          fontSize: info.hasScore ? '38px' : '20px',
                          fontWeight: 900,
                          color: info.hasScore ? '#FDE047' : 'rgba(255, 255, 255, 0.45)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {info.hasScore ? (
                          <>
                            {info.total} <span style={{ fontSize: '18px', color: '#F7DE8A' }}>分</span>
                          </>
                        ) : (
                          '待上場'
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * =====================================================================
 * 第 9 舞台：《推倒吧!水瓶君》榮耀排行頒獎台＆全隊總榜（快捷鍵 9）
 * - 100% 沿用「頒獎時刻（AwardStageScene）」高訂建築美學（品牌深藍 × 慶典紅 × 奶油暖白斜切台座 × 香檳金雙線）
 * - 左側：當代高訂「流光建築 2-1-3 階梯頒獎台」（高低落差 196 / 270 / 150px）＋ 加大王者大皇冠與大銀銅牌
 * - 右側：100% 原裝元素「由右進入」60fps 動態推瓶秀（原裝純白 Logo AverSantaCamSvg ＋ 小比例原裝水瓶君由右向左動態滑行壓線 10 分 vs 衝過頭 0 分翻飛循環）
 * - 底部台座右側提供一鍵切換「📋 查看全部隊伍分數排行 ↔ 🏆 返回 TOP 3 榮耀頒獎台」，並與筆電後台雙向同步
 * =====================================================================
 */
export function BottlePushRankingStageScene({
  state,
  onUpdateState,
  animKey = 1,
  entryDelay = 0,
  isActive = true,
}) {
  const {
    teams = [],
    scoreMode = 'rolls',
    podiumRevealed = { r3: false, r2: false, r1: false },
    rankingView: stateRankingView,
    sfxEnabled = true,
  } = state || {};

  const [localView, setLocalView] = useState('podium');
  const currentView = stateRankingView === 'all' || stateRankingView === 'podium' ? stateRankingView : localView;
  const isAllView = currentView === 'all';

  // 右側小比例原裝水瓶君 60fps 雙幕循環動態引擎（第 1 幕：由右滑向左 10 分壓線王煞停慶祝 ↔ 第 2 幕：衝過頭桌左緣翻飛 0 分彩蛋）
  const [rightBottleAnim, setRightBottleAnim] = useState({
    x: 1544,
    y: 668,
    rot: 0,
    opacity: 1,
    shadowOpacity: 1,
    trailAlpha: 0,
    trailLen: 0,
    activeTick: 10,
    showTenBadge: true,
    showDropBadge: false,
    flashAlpha: 0,
  });

  useEffect(() => {
    if (!isActive) return undefined;
    let rafId = null;
    const CYCLE_MS = 8800;
    const startTs = performance.now() + Math.max(0, entryDelay * 1000);

    const tick = (now) => {
      const rawElapsed = now - startTs;
      if (rawElapsed < 0) {
        setRightBottleAnim({
          x: 1955,
          y: 668,
          rot: 0,
          opacity: 0,
          shadowOpacity: 0,
          trailAlpha: 0,
          trailLen: 0,
          activeTick: 0,
          showTenBadge: false,
          showDropBadge: false,
          flashAlpha: 0,
        });
        rafId = requestAnimationFrame(tick);
        return;
      }

      const t = (rawElapsed % CYCLE_MS) / 1000; // 0.00 ~ 8.80 秒循環

      if (t < 4.8) {
        // ===== 第 1 幕：10 分壓線王（由右向左物理減速滑行 → 急煞微晃站穩 → 攝影機閃光抓拍慶祝！） =====
        if (t < 1.35) {
          const p = t / 1.35;
          const ease = 1 - Math.pow(1 - p, 3.0);
          const x = 1955 - (1955 - 1544) * ease;
          let rot = 0;
          if (p < 0.28) {
            rot = Math.sin((p / 0.28) * Math.PI) * 6.0;
          } else if (p > 0.72) {
            const wp = (p - 0.72) / 0.28;
            rot = Math.sin(wp * Math.PI * 2.5) * (1 - wp) * 8.5;
          }
          const activeTick = x <= 1595 ? 10 : x <= 1715 ? 9 : x <= 1835 ? 8 : 0;
          setRightBottleAnim({
            x,
            y: 668,
            rot,
            opacity: Math.min(1, p * 5),
            shadowOpacity: Math.min(1, p * 5),
            trailAlpha: p < 0.88 ? Math.sin(p * Math.PI) * 0.88 : 0,
            trailLen: Math.max(0, Math.min(220, (1 - p) * 260)),
            activeTick,
            showTenBadge: false,
            showDropBadge: false,
            flashAlpha: 0,
          });
        } else if (t < 4.3) {
          const ct = t - 1.35;
          const bounceY = ct < 0.42 ? -Math.abs(Math.sin((ct / 0.42) * Math.PI)) * 9 : 0;
          const flashAlpha = ct < 0.45 ? Math.sin((ct / 0.45) * Math.PI) * 0.75 : 0;
          setRightBottleAnim({
            x: 1544,
            y: 668 + bounceY,
            rot: 0,
            opacity: 1,
            shadowOpacity: ct < 0.42 ? 0.82 : 1,
            trailAlpha: 0,
            trailLen: 0,
            activeTick: 10,
            showTenBadge: true,
            showDropBadge: false,
            flashAlpha,
          });
        } else {
          const fp = (t - 4.3) / 0.5;
          const op = Math.max(0, 1 - fp);
          setRightBottleAnim({
            x: 1544,
            y: 668,
            rot: 0,
            opacity: op,
            shadowOpacity: op,
            trailAlpha: 0,
            trailLen: 0,
            activeTick: 10,
            showTenBadge: op > 0.25,
            showDropBadge: false,
            flashAlpha: 0,
          });
        }
      } else {
        // ===== 第 2 幕：衝過頭 0 分彩蛋（高速狂飆衝出桌左緣 → 拋物線翻滾墜落！） =====
        const dt = t - 4.8; // 0.00 ~ 4.00
        if (dt < 1.05) {
          const p = dt / 1.05;
          const ease = 1 - Math.pow(1 - p, 1.55);
          const x = 1955 - (1955 - 1452) * ease;
          const activeTick = x <= 1585 ? 10 : x <= 1715 ? 9 : x <= 1835 ? 8 : 0;
          setRightBottleAnim({
            x,
            y: 668,
            rot: 5.5 * (1 - p * 0.4),
            opacity: Math.min(1, p * 6),
            shadowOpacity: Math.min(1, p * 6),
            trailAlpha: 0.92,
            trailLen: 235,
            activeTick,
            showTenBadge: false,
            showDropBadge: false,
            flashAlpha: 0,
          });
        } else if (dt < 1.7) {
          const dp = (dt - 1.05) / 0.65;
          const de = 1 - Math.pow(1 - dp, 2.05);
          const x = 1452 - 86 * de;
          const y = 668 - 32 * Math.sin(dp * Math.PI) + 74 * de * de;
          const rot = -52 * de;
          setRightBottleAnim({
            x,
            y,
            rot,
            opacity: 1,
            shadowOpacity: Math.max(0, 1 - dp * 4),
            trailAlpha: Math.max(0, (1 - dp * 2.5) * 0.65),
            trailLen: Math.max(0, 140 * (1 - dp * 2)),
            activeTick: 0,
            showTenBadge: false,
            showDropBadge: dp > 0.55,
            flashAlpha: dp > 0.3 && dp < 0.7 ? Math.sin(((dp - 0.3) / 0.4) * Math.PI) * 0.55 : 0,
          });
        } else if (dt < 3.5) {
          const wt = dt - 1.7;
          const sway = Math.sin(wt * Math.PI * 2.2) * 3.2;
          setRightBottleAnim({
            x: 1366,
            y: 742,
            rot: -52 + sway,
            opacity: 1,
            shadowOpacity: 0,
            trailAlpha: 0,
            trailLen: 0,
            activeTick: 0,
            showTenBadge: false,
            showDropBadge: true,
            flashAlpha: 0,
          });
        } else {
          const fp = (dt - 3.5) / 0.5;
          const op = Math.max(0, 1 - fp);
          setRightBottleAnim({
            x: 1366,
            y: 742,
            rot: -52,
            opacity: op,
            shadowOpacity: 0,
            trailAlpha: 0,
            trailLen: 0,
            activeTick: 0,
            showTenBadge: false,
            showDropBadge: op > 0.25,
            flashAlpha: 0,
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isActive, animKey, entryDelay]);

  const setRankingView = (nextView) => {
    setLocalView(nextView);
    if (typeof onUpdateState === 'function') {
      onUpdateState((prev) => ({
        ...prev,
        rankingView: nextView,
      }));
    }
  };

  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  const { rankedList, top3 } = useMemo(
    () => computeBottleRankings(teams, scoreMode),
    [teams, scoreMode]
  );

  // 組合全體 12 隊完整分數總榜順序：已計排有成績（依名次）→ 已計排等待統計 → 示範隊
  const allTeamRows = useMemo(() => {
    const rankedIds = new Set(rankedList.map((r) => r.team.id));
    const rows = [];

    rankedList.forEach((entry) => {
      const rk = entry.rank;
      const kind = rk === 1 ? 'gold' : rk === 2 ? 'silver' : rk === 3 ? 'bronze' : 'norm';
      const rkLabel = rk === 1 ? '👑 #1' : rk === 2 ? '🥈 #2' : rk === 3 ? '🥉 #3' : `#${rk}`;
      rows.push({
        id: entry.team.id,
        team: entry.team,
        rkLabel,
        kind,
        total: entry.total,
        hasScore: true,
        isTied: entry.isTied,
      });
    });

    (teams || []).forEach((team) => {
      if (rankedIds.has(team.id)) return;
      const info = getTeamScoreInfo(team, scoreMode);
      if (!team.ranked) {
        rows.push({
          id: team.id,
          team,
          rkLabel: '☆ 示範',
          kind: 'demo',
          total: info.total,
          hasScore: info.hasScore,
          isTied: false,
        });
      } else {
        rows.push({
          id: team.id,
          team,
          rkLabel: '—',
          kind: 'wait',
          total: 0,
          hasScore: false,
          isTied: false,
        });
      }
    });

    // 確保示範隊置於末尾（先列已計排待統計，再列示範隊）
    const scoredCount = rankedList.length;
    const tail = rows.slice(scoredCount);
    tail.sort((a, b) => {
      if (a.kind === 'demo' && b.kind !== 'demo') return 1;
      if (a.kind !== 'demo' && b.kind === 'demo') return -1;
      return 0;
    });
    return [...rows.slice(0, scoredCount), ...tail];
  }, [teams, rankedList, scoreMode]);

  // 偵測後台觸發新揭曉名次時，在大螢幕自動噴灑金色彩帶＋播放頒獎音效！
  const prevRevealedRef = useRef(podiumRevealed);
  useEffect(() => {
    const prev = prevRevealedRef.current || {};
    if (isActive) {
      if (podiumRevealed.r1 && !prev.r1) {
        playPodiumSfx(1, sfxEnabled);
        fireBottleConfetti(1);
      } else if (podiumRevealed.r2 && !prev.r2) {
        playPodiumSfx(2, sfxEnabled);
        fireBottleConfetti(2);
      } else if (podiumRevealed.r3 && !prev.r3) {
        playPodiumSfx(3, sfxEnabled);
        fireBottleConfetti(3);
      }
    }
    prevRevealedRef.current = podiumRevealed;
  }, [podiumRevealed, isActive, sfxEnabled]);

  const anyRevealed = Boolean(podiumRevealed.r1 || podiumRevealed.r2 || podiumRevealed.r3);
  const allRevealed = Boolean(podiumRevealed.r1 && podiumRevealed.r2 && podiumRevealed.r3);

  const bannerText = isAllView
    ? `📊 全體 ${teams.length || 12} 隊完整分數排行榜（即時依總分排序）`
    : allRevealed
    ? '🎉 恭喜榮耀前三名誕生・請得獎隊伍上台領獎'
    : anyRevealed
    ? '🔥 榮耀名次熱血揭曉中・敬請期待最終冠軍誕生'
    : '⏳ 分數等待統計中・後台即時結算敬請期待';

  const footerQuote = isAllView
    ? '點右側按鈕可隨時返回 TOP 3 榮耀頒獎台'
    : allRevealed
    ? '恭喜榮耀優勝隊伍・把獎金與歡笑帶回家'
    : anyRevealed
    ? '榮耀前三名陸續揭曉・掌聲歡迎得獎隊伍'
    : '後台計分統整中・即將隆重揭曉前三名';

  const bottleImgUrl = withBase('assets/bottlepush/bp_bottle_warm_2x.png?v=2x');
  const tableWoodUrl = withBase('assets/bottlepush/bp_table_wood_from_right.jpg');

  const podiumCols = [
    {
      key: 'r2',
      rank: 2,
      idx: 1,
      tierH: 196,
      title: '亞軍・第 2 名',
      delay: 0.44,
    },
    {
      key: 'r1',
      rank: 1,
      idx: 0,
      tierH: 270,
      title: '冠軍・第 1 名',
      delay: 0.36,
    },
    {
      key: 'r3',
      rank: 3,
      idx: 2,
      tierH: 150,
      title: '季軍・第 3 名',
      delay: 0.50,
    },
  ];

  return (
    <div
      key={`bottle-ranking-${animKey}`}
      className="intermission-canvas"
      style={{
        background: '#090C24',
        fontFamily: "'Microsoft JhengHei', 'Noto Sans TC', sans-serif",
      }}
    >
      {/* 純 CSS 三色斜切穩態底層防線（於進場插接完成後無縫就位，杜絕全螢幕切換掉色塊） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          animation: `bpFadeIn 0.01s linear ${d(1.05)} both`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: '#1D2088', clipPath: 'polygon(0 0, 1358px 0, 1158px 1080px, 0 1080px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: '#E60012', clipPath: 'polygon(1380px 0, 1920px 0, 1920px 1080px, 1180px 1080px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: '#F6F1E7', clipPath: 'polygon(0 908px, 1198px 908px, 1166px 1080px, 0 1080px)' }} />
      </div>
      {/* 圖層 1：與第 8 頁「頒獎時刻（AwardStageScene）」100% 同源之建築三色斜切進場編舞 */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
      >
        <polygon
          className="anim-slab-from-left"
          style={{ animationDelay: d(0.0) }}
          points="-1120,-60 1358,-60 1158,1140 -1120,1140"
          fill="#1D2088"
        />
        <polygon
          className="anim-slab-from-right"
          style={{ animationDelay: d(0.10) }}
          points="1380,-60 3020,-60 3020,1140 1180,1140"
          fill="#E60012"
        />
        <polygon
          className="anim-slab-from-bottom"
          style={{ animationDelay: d(0.22) }}
          points="-360,908 1198,908 1096,1520 -360,1520"
          fill="#F6F1E7"
        />

        {/* 對角香檳金流光雙線與品牌建築細網格 */}
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.18) }}
          x1="1368"
          y1="0"
          x2="1168"
          y2="1080"
          stroke="#E2B857"
          strokeWidth="4.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.22) }}
          x1="1346"
          y1="0"
          x2="1146"
          y2="1080"
          stroke="rgba(255,255,255,0.48)"
          strokeWidth="1.6"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.26) }}
          x1="88"
          y1="110"
          x2="1346"
          y2="110"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.28) }}
          x1="88"
          y1="0"
          x2="88"
          y2="908"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
        />

        {/* 零交叉純淨空心建築巨字 CHAMPIONS（呼應頒獎時刻 BLESSING） */}
        <text
          x="108"
          y="184"
          fill="#1D2088"
          stroke="rgba(255,255,255,0.34)"
          strokeWidth="5"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          className="anim-fade-scale"
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '124px',
            fontWeight: 900,
            letterSpacing: '0.05em',
            animationDelay: d(0.28),
          }}
        >
          CHAMPIONS
        </text>
      </svg>

      {/* 圖層 2：右側慶典紅區 100% 原裝元素「由右進入」PHOTO FINISH 終點線抓拍特寫 */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <defs>
          <clipPath id="bpRightRedClip">
            <polygon points="1376,0 1920,0 1920,1080 1176,1080" />
          </clipPath>
          <clipPath id="bpTableFromRightClip">
            <polygon points="1512,606 1940,606 1940,758 1418,758 1418,742" />
          </clipPath>
          <linearGradient id="bpCamBeamLeft" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF0" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#FDE68A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="bpTenGlowR" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7B8" stopOpacity="0.50" />
            <stop offset="100%" stopColor="#FFF7B8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bpSlideTrailRL" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#FFF7CC" stopOpacity="0" />
            <stop offset="65%" stopColor="#FDE68A" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.90" />
          </linearGradient>
          <linearGradient id="bpIronLegG" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E2026" />
            <stop offset="45%" stopColor="#3A3D45" />
            <stop offset="100%" stopColor="#14151A" />
          </linearGradient>
        </defs>

        <g clipPath="url(#bpRightRedClip)" className="anim-fade-scale" style={{ animationDelay: d(0.36) }}>
          <circle cx="1566" cy="595" r="245" fill="url(#bpTenGlowR)" />

          {/* 高訂聖誕星芒點綴 */}
          <g opacity="0.9">
            <polygon
              points="1484,218 1490,234 1506,234 1493,244 1498,260 1484,250 1470,260 1475,244 1462,234 1478,234"
              fill="#FDE047"
              className="anim-bp-star-pulse"
            />
            <polygon
              points="1406,312 1410,322 1420,322 1412,328 1415,338 1406,332 1397,338 1400,328 1392,322 1402,322"
              fill="#FFF7CC"
              className="anim-bp-star-pulse"
              style={{ animationDelay: '0.7s' }}
            />
            <polygon
              points="1846,246 1850,256 1860,256 1852,262 1855,272 1846,266 1837,272 1840,262 1832,256 1842,256"
              fill="#FDE047"
              className="anim-bp-star-pulse"
              style={{ animationDelay: '1.2s' }}
            />
            <path d="M 1430,254 Q 1396,284 1412,320" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="1558" cy="252" r="6" fill="#FFFFFF" opacity="0.72" />
          </g>

          {/* 鏡頭射向左下 10 分壓線水瓶君的柔美香檳金聚光錐（隨抓拍瞬間柔和閃亮！） */}
          <polygon
            points="1716,448 1456,542 1528,726 1746,502"
            fill="url(#bpCamBeamLeft)"
            opacity={0.78 + rightBottleAnim.flashAlpha * 0.45}
          />

          {/* 1. 100% 原裝純白 Logo AVer 聖誕攝影機立於右側桌後高處（scale=1.24 體積明顯大於水瓶君！） */}
          <AverSantaCamSvg x={1756} y={484} scale={1.24} mood="celebrate" idPrefix="bp-rank-" />
          {rightBottleAnim.flashAlpha > 0.05 && (
            <circle
              cx="1766"
              cy="442"
              r="72"
              fill="url(#bpTenGlowR)"
              opacity={rightBottleAnim.flashAlpha}
            />
          )}
          <g transform="translate(1752, 314)">
            <rect
              x="-92"
              y="-20"
              width="184"
              height="38"
              rx="19"
              fill="#111542"
              stroke={rightBottleAnim.flashAlpha > 0.15 ? '#FFFFFF' : '#FDE047'}
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fill="#FDE047"
              style={{ fontFamily: 'Inter, sans-serif', fontSize: '15px', fontWeight: 900, letterSpacing: '0.06em' }}
            >
              📸 PHOTO FINISH!
            </text>
          </g>

          {/* 2. 100% 原裝淺橡木黑鐵長桌：由畫面最右邊緣 x=1920 延伸進入，左端終點收於 x=1418 */}
          <ellipse cx="1700" cy="884" rx="330" ry="26" fill="rgba(70, 0, 8, 0.36)" />
          <rect x="1516" y="756" width="16" height="114" fill="url(#bpIronLegG)" stroke="#101218" strokeWidth="2" />
          <ellipse cx="1524" cy="872" rx="12" ry="5" fill="#14151A" />
          <rect x="1450" y="756" width="22" height="130" fill="url(#bpIronLegG)" stroke="#101218" strokeWidth="2.2" />
          <ellipse cx="1461" cy="888" rx="15" ry="6" fill="#14151A" />
          <rect x="1450" y="754" width="490" height="18" fill="#23252C" stroke="#101218" strokeWidth="2.2" />

          <image
            href={tableWoodUrl}
            x="1414"
            y="596"
            width="740"
            height="178"
            preserveAspectRatio="none"
            clipPath="url(#bpTableFromRightClip)"
          />
          <polygon points="1512,606 1940,606 1940,742 1418,742" fill="none" stroke="#5A3C22" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="1418,742 1940,742 1940,758 1418,758" fill="#9A724B" fillOpacity="0.28" stroke="#472E19" strokeWidth="2.8" strokeLinejoin="round" />

          {/* 單點透視刻度線與深松綠數字（隨小比例水瓶君滑過即時亮燈：8 ← 9 ← 10！） */}
          {rightBottleAnim.activeTick === 8 && <ellipse cx="1774" cy="706" rx="34" ry="17" fill="#FDE047" opacity="0.52" />}
          <line x1="1802" y1="626" x2="1772" y2="712" stroke={rightBottleAnim.activeTick === 8 ? '#E60012' : '#B08A62'} strokeOpacity={rightBottleAnim.activeTick === 8 ? 0.36 : 0.22} strokeWidth="2" strokeDasharray="5 6" />
          <line x1="1810" y1="610" x2="1802" y2="626" stroke={rightBottleAnim.activeTick === 8 ? '#E60012' : '#C62820'} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="1768" y1="720" x2="1760" y2="738" stroke={rightBottleAnim.activeTick === 8 ? '#E60012' : '#C62820'} strokeWidth="5.8" strokeLinecap="round" />
          <text x="1774" y="717" textAnchor="middle" fill={rightBottleAnim.activeTick === 8 ? '#D90416' : '#133D29'} style={{ fontFamily: 'Inter, sans-serif', fontSize: rightBottleAnim.activeTick === 8 ? '39px' : '36px', fontWeight: 900 }}>
            8
          </text>

          {rightBottleAnim.activeTick === 9 && <ellipse cx="1646" cy="706" rx="36" ry="17" fill="#FDE047" opacity="0.54" />}
          <line x1="1686" y1="626" x2="1642" y2="712" stroke={rightBottleAnim.activeTick === 9 ? '#E60012' : '#B08A62'} strokeOpacity={rightBottleAnim.activeTick === 9 ? 0.38 : 0.22} strokeWidth="2" strokeDasharray="5 6" />
          <line x1="1696" y1="610" x2="1686" y2="626" stroke={rightBottleAnim.activeTick === 9 ? '#E60012' : '#C62820'} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="1638" y1="720" x2="1628" y2="738" stroke={rightBottleAnim.activeTick === 9 ? '#E60012' : '#C62820'} strokeWidth="5.8" strokeLinecap="round" />
          <text x="1646" y="717" textAnchor="middle" fill={rightBottleAnim.activeTick === 9 ? '#D90416' : '#133D29'} style={{ fontFamily: 'Inter, sans-serif', fontSize: rightBottleAnim.activeTick === 9 ? '39px' : '36px', fontWeight: 900 }}>
            9
          </text>

          <ellipse cx="1522" cy="708" rx="44" ry="20" fill="#FDE047" opacity={rightBottleAnim.activeTick === 10 ? 0.64 : 0.26} />
          <line x1="1570" y1="626" x2="1510" y2="712" stroke="#E60012" strokeOpacity={rightBottleAnim.activeTick === 10 ? 0.50 : 0.30} strokeWidth="2.8" strokeDasharray="5 6" />
          <line x1="1582" y1="610" x2="1570" y2="626" stroke="#E60012" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="1504" y1="720" x2="1490" y2="738" stroke="#E60012" strokeWidth="6.8" strokeLinecap="round" />
          <text x="1522" y="719" textAnchor="middle" fill="#D90416" style={{ fontFamily: 'Inter, sans-serif', fontSize: rightBottleAnim.activeTick === 10 ? '42px' : '38px', fontWeight: 900 }}>
            10
          </text>

          {/* 隨動態水瓶由右向左即時拉出的香檳金速度尾跡與高速氣流線 */}
          {rightBottleAnim.trailAlpha > 0.02 && rightBottleAnim.trailLen > 8 && (
            <g opacity={rightBottleAnim.trailAlpha}>
              <rect
                x={Math.max(1456, rightBottleAnim.x + 18)}
                y="652"
                width={Math.min(rightBottleAnim.trailLen, Math.max(0, 1938 - (rightBottleAnim.x + 18)))}
                height="15"
                rx="7.5"
                fill="url(#bpSlideTrailRL)"
              />
              <line
                x1={Math.max(1468, rightBottleAnim.x + 28)}
                y1="622"
                x2={Math.min(1930, rightBottleAnim.x + 28 + rightBottleAnim.trailLen * 0.65)}
                y2="622"
                stroke="#FFFDF2"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.72"
              />
            </g>
          )}

          {/* 第 2 幕衝過頭拋物線虛線軌跡與 0 分氣泡 */}
          {rightBottleAnim.showDropBadge && (
            <g className="anim-pb-count-pop">
              <path d="M 1468,654 Q 1412,618 1378,672" fill="none" stroke="#FFFDF2" strokeWidth="3.4" strokeDasharray="8 7" strokeLinecap="round" />
              <g transform="translate(1354, 796)">
                <rect x="-64" y="-17" width="128" height="32" rx="16" fill="rgba(17, 21, 66, 0.94)" stroke="#F7DE8A" strokeWidth="2" />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  style={{ fontFamily: "'Microsoft JhengHei', sans-serif", fontSize: '14.5px', fontWeight: 900 }}
                >
                  💨 衝過頭 0分!
                </text>
              </g>
            </g>
          )}

          {/* 3. 小比例（58 × 139 px，明顯小於 252 px 攝影機！）60fps 動態滑行原裝水瓶君 ＋ 實木倒影 ＋ 壓線慶祝氣泡 */}
          <g
            transform={`translate(${rightBottleAnim.x.toFixed(1)}, ${rightBottleAnim.y.toFixed(1)})`}
            opacity={rightBottleAnim.opacity}
          >
            {rightBottleAnim.shadowOpacity > 0.02 && (
              <g opacity={rightBottleAnim.shadowOpacity}>
                <ellipse cx="10" cy="3" rx="36" ry="9" fill="rgba(92, 58, 30, 0.34)" />
                <ellipse cx="-1" cy="2" rx="22" ry="5.5" fill="rgba(64, 38, 18, 0.50)" />
                <image href={bottleImgUrl} x="-28" y="0" width="56" height="134" transform="scale(1, -0.32)" opacity="0.30" />
              </g>
            )}
            <g transform={`rotate(${rightBottleAnim.rot.toFixed(2)})`}>
              <image
                href={bottleImgUrl}
                x="-29"
                y="-139"
                width="58"
                height="139"
                style={{ filter: 'drop-shadow(3px 2px 4px rgba(96,62,32,0.22))' }}
              />
            </g>

            {rightBottleAnim.showTenBadge && (
              <g>
                <g className="anim-bp-burst-stars">
                  <polygon points="-50,-108 -47,-100 -39,-97 -47,-94 -50,-86 -53,-94 -61,-97 -53,-100" fill="#FDE047" />
                  <polygon points="52,-116 55,-106 65,-103 55,-100 52,-90 49,-100 39,-103 49,-106" fill="#FDE047" />
                  <polygon points="-54,-54 -52,-48 -46,-46 -52,-44 -54,-38 -56,-44 -62,-46 -56,-48" fill="#FFFFFF" />
                </g>
                <g transform="translate(-2, -172)">
                  <g className="anim-pb-count-pop">
                    <rect x="-86" y="-21" width="172" height="42" rx="21" fill="#FDE047" stroke="#FFFFFF" strokeWidth="3" />
                    <polygon points="-9,21 9,21 0,32" fill="#FDE047" />
                    <text
                      x="0"
                      y="7"
                      textAnchor="middle"
                      fill="#7A1C00"
                      style={{ fontFamily: "'Microsoft JhengHei', sans-serif", fontSize: '19px', fontWeight: 900, letterSpacing: '0.04em' }}
                    >
                      ★ 10 分壓線王!
                    </text>
                  </g>
                </g>
              </g>
            )}
          </g>
        </g>
      </svg>

      {/* 圖層 3：左側頂部標題區塊（與頒獎時刻完全統一結構） */}
      <div style={{ position: 'absolute', left: '108px', top: '176px', zIndex: 6 }}>
        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.30),
            display: 'inline-flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '6px',
          }}
        >
          <MiniBellsBadge size={42} />
          <span
            style={{
              background: '#E2B857',
              color: '#111542',
              padding: '5px 18px',
              fontSize: '18px',
              fontWeight: 900,
              letterSpacing: '0.2em',
            }}
          >
            推倒吧!水瓶君
          </span>
          <span
            style={{
              color: 'rgba(255,255,255,0.94)',
              fontSize: '21px',
              fontWeight: 700,
              letterSpacing: '0.22em',
            }}
          >
            2026 AVer 耶誕活動
          </span>
        </div>

        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.36),
            display: 'flex',
            alignItems: 'center',
            gap: '26px',
          }}
        >
          <div
            style={{
              fontSize: '74px',
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1.05,
              letterSpacing: '0.08em',
              textShadow: '0 14px 36px rgba(0,0,0,0.34)',
              whiteSpace: 'nowrap',
            }}
          >
            榮耀排行
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: '#E60012',
              color: '#FFFFFF',
              padding: '10px 26px',
              borderLeft: '8px solid #E2B857',
              boxShadow: '0 14px 34px rgba(0,0,0,0.32)',
              fontSize: '21px',
              fontWeight: 900,
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
            }}
          >
            {bannerText}
          </div>
        </div>
      </div>

      {/* 圖層 4：左側核心切換區（預設：流光建築 2-1-3 階梯頒獎台 ↔ 點按鈕展開全體 12 隊完整分數排行） */}
      {!isAllView ? (
        <div
          style={{
            position: 'absolute',
            left: '102px',
            bottom: '172px',
            width: '1058px',
            zIndex: 6,
            display: 'grid',
            gridTemplateColumns: '1fr 1.22fr 1fr',
            gap: '8px',
            alignItems: 'end',
          }}
        >
          {podiumCols.map((col) => {
            const isChamp = col.rank === 1;
            const isSilver = col.rank === 2;
            const revealed = Boolean(podiumRevealed[col.key]);
            const entry = top3[col.idx];

            const spotGrad = isChamp
              ? 'radial-gradient(ellipse at 50% 100%, rgba(253,224,71,0.34) 0%, rgba(253,224,71,0.08) 52%, rgba(253,224,71,0) 80%)'
              : isSilver
              ? 'radial-gradient(ellipse at 50% 100%, rgba(226,232,240,0.22) 0%, rgba(226,232,240,0.04) 55%, rgba(226,232,240,0) 80%)'
              : 'radial-gradient(ellipse at 50% 100%, rgba(251,146,60,0.22) 0%, rgba(251,146,60,0.04) 55%, rgba(251,146,60,0) 80%)';

            const topBar = !revealed
              ? isChamp
                ? 'linear-gradient(90deg, #D99B1E 0%, #FFF7B8 50%, #D99B1E 100%)'
                : isSilver
                ? 'linear-gradient(90deg, #94A3B8 0%, #FFFFFF 50%, #94A3B8 100%)'
                : 'linear-gradient(90deg, #9A4A1C 0%, #FDBA74 50%, #9A4A1C 100%)'
              : isChamp
              ? 'linear-gradient(90deg, #E5A92A 0%, #FFFFFF 50%, #E5A92A 100%)'
              : isSilver
              ? 'linear-gradient(90deg, #94A3B8 0%, #FFFFFF 50%, #94A3B8 100%)'
              : 'linear-gradient(90deg, #B45309 0%, #FFEDD5 50%, #B45309 100%)';

            const barGlow = !revealed
              ? isChamp
                ? '0 0 24px rgba(253,224,71,0.78)'
                : isSilver
                ? '0 0 18px rgba(226,232,240,0.45)'
                : '0 0 18px rgba(251,146,60,0.45)'
              : isChamp
              ? '0 0 28px rgba(253,224,71,0.92)'
              : isSilver
              ? '0 0 22px rgba(255,255,255,0.75)'
              : '0 0 22px rgba(251,146,60,0.72)';

            const bodyBg = !revealed
              ? isChamp
                ? 'linear-gradient(180deg, rgba(253,224,71,0.16) 0%, rgba(16,22,92,0.82) 32%, rgba(9,13,58,0.96) 100%)'
                : 'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(14,19,82,0.78) 36%, rgba(8,11,50,0.94) 100%)'
              : isChamp
              ? 'linear-gradient(165deg, rgba(255,244,184,0.96) 0%, rgba(235,180,50,0.95) 54%, rgba(186,126,14,0.98) 100%)'
              : isSilver
              ? 'linear-gradient(165deg, rgba(255,255,255,0.96) 0%, rgba(214,224,238,0.95) 55%, rgba(148,163,184,0.98) 100%)'
              : 'linear-gradient(165deg, rgba(255,232,210,0.96) 0%, rgba(217,130,69,0.95) 55%, rgba(158,76,28,0.98) 100%)';

            const strokeNum = !revealed
              ? isChamp
                ? 'rgba(253,224,71,0.42)'
                : isSilver
                ? 'rgba(226,232,240,0.34)'
                : 'rgba(251,146,60,0.38)'
              : isChamp
              ? 'rgba(122, 68, 0, 0.34)'
              : isSilver
              ? 'rgba(15, 23, 42, 0.24)'
              : 'rgba(59, 24, 4, 0.28)';

            const sideBorder = !revealed
              ? isChamp
                ? '1.5px solid rgba(253,224,71,0.52)'
                : '1px solid rgba(255,255,255,0.22)'
              : isChamp
              ? '2px solid rgba(255,251,224,0.85)'
              : isSilver
              ? '2px solid rgba(255,255,255,0.88)'
              : '2px solid rgba(255,237,213,0.78)';

            const scoreBg = isChamp ? '#2A1600' : isSilver ? '#0F172A' : '#3B1804';
            const scoreColor = isChamp ? '#FFF7B8' : isSilver ? '#FFFFFF' : '#FFF0DF';
            const badgeBg = isChamp ? '#E60012' : revealed ? (isSilver ? '#1D2088' : '#7C2D12') : 'rgba(13,18,74,0.88)';
            const badgeBorder = isChamp ? (revealed ? '#FFF7CC' : '#FDE047') : '#E2B857';

            return (
              <div
                key={col.key}
                className="anim-bp-podium-rise"
                style={{
                  animationDelay: d(col.delay),
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  position: 'relative',
                  zIndex: isChamp ? 4 : 2,
                }}
              >
                {/* 頒獎台上方榮耀站立區（加大王者皇冠／大銀牌／大銅牌 ＋ 隊名／等待提示） */}
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    padding: '12px 10px 14px',
                    background: spotGrad,
                  }}
                >
                  <div style={{ marginBottom: isChamp ? '-4px' : '2px', position: 'relative', zIndex: 6 }}>
                    {isChamp ? (
                      <GiantChampionCrownSvg />
                    ) : isSilver ? (
                      <LargeSilverMedalSvg />
                    ) : (
                      <LargeBronzeMedalSvg />
                    )}
                  </div>

                  <div
                    style={{
                      marginTop: '2px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      background: badgeBg,
                      border: `2px solid ${badgeBorder}`,
                      padding: '4px 18px',
                      fontSize: isChamp ? (revealed ? '17px' : '18px') : revealed ? '14.5px' : '15.5px',
                      fontWeight: 900,
                      color: '#FFFFFF',
                      letterSpacing: revealed ? '0.1em' : '0.12em',
                      boxShadow: '0 6px 16px rgba(0,0,0,0.34)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {revealed && entry
                      ? `${col.title}・${entry.team.code}${entry.isTied ? '（並列）' : ''}`
                      : col.title}
                  </div>

                  {revealed ? (
                    entry ? (
                      <div key={`rev-${col.key}-${entry.team.id}`} className="anim-pb-count-pop">
                        <div
                          style={{
                            marginTop: '6px',
                            fontSize: isChamp ? '42px' : '32px',
                            fontWeight: 900,
                            color: isChamp ? '#FFF7B8' : '#FFFFFF',
                            lineHeight: 1.1,
                            letterSpacing: '0.04em',
                            textShadow: '0 6px 20px rgba(0,0,0,0.52)',
                          }}
                        >
                          {entry.team.name}
                        </div>
                        <div
                          style={{
                            marginTop: '3px',
                            fontSize: isChamp ? '16px' : '14.5px',
                            fontWeight: 800,
                            color: 'rgba(255,255,255,0.88)',
                          }}
                        >
                          {entry.team.code}{entry.team.roleLabel ? `・${entry.team.roleLabel}` : ''}
                        </div>
                      </div>
                    ) : (
                      <div style={{ marginTop: '8px' }}>
                        <div style={{ fontSize: isChamp ? '24px' : '20px', fontWeight: 900, color: '#FDE047' }}>
                          分數等待統計中
                        </div>
                        <div style={{ marginTop: '2px', fontSize: '13.5px', fontWeight: 700, color: 'rgba(255,255,255,0.74)' }}>
                          尚無本名次登分資料
                        </div>
                      </div>
                    )
                  ) : (
                    <>
                      <div
                        style={{
                          marginTop: '8px',
                          fontSize: isChamp ? '26px' : '21px',
                          fontWeight: 900,
                          color: '#FDE047',
                          letterSpacing: '0.08em',
                          textShadow: '0 4px 12px rgba(0,0,0,0.45)',
                        }}
                      >
                        ⏳ 分數等待統計中
                      </div>
                      <div style={{ marginTop: '2px', fontSize: '13.5px', fontWeight: 700, color: 'rgba(255,255,255,0.74)' }}>
                        後台計分統整中…
                      </div>
                    </>
                  )}
                </div>

                {/* 頂部璀璨發光金屬光帶 */}
                <div
                  style={{
                    height: isChamp ? '9px' : '7px',
                    background: topBar,
                    boxShadow: barGlow,
                    position: 'relative',
                    zIndex: 4,
                    transition: 'all 0.45s ease',
                  }}
                />

                {/* 當代高訂建築斜切光澤階梯基座 */}
                <div
                  style={{
                    position: 'relative',
                    height: `${col.tierH}px`,
                    background: bodyBg,
                    borderLeft: sideBorder,
                    borderRight: sideBorder,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    overflow: 'hidden',
                    boxShadow: isChamp ? '0 0 42px rgba(253,224,71,0.28)' : '0 10px 26px rgba(0,0,0,0.28)',
                    transition: 'all 0.45s cubic-bezier(0.22, 1.24, 0.36, 1)',
                  }}
                >
                  {/* 對角斜切建築高光面 */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(118deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 44%, rgba(0,0,0,0.04) 44.5%, rgba(0,0,0,0.16) 100%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {/* 呼應 CHAMPIONS 的空心建築線框巨字 01 / 02 / 03 */}
                  <svg
                    width="260"
                    height="150"
                    viewBox="0 0 260 150"
                    shapeRendering="geometricPrecision"
                    style={{
                      position: 'absolute',
                      top: isChamp ? '12px' : isSilver ? '4px' : '2px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      pointerEvents: 'none',
                      overflow: 'visible',
                    }}
                  >
                    <text
                      x="130"
                      y={isChamp ? 112 : isSilver ? 92 : 66}
                      textAnchor="middle"
                      fill="none"
                      stroke={strokeNum}
                      strokeWidth={isChamp ? '4.5' : '3.5'}
                      style={{
                        fontFamily: 'Inter, sans-serif',
                        fontSize: isChamp ? '132px' : isSilver ? '96px' : '70px',
                        fontWeight: 900,
                        letterSpacing: '0.04em',
                      }}
                    >
                      0{col.rank}
                    </text>
                  </svg>

                  {/* 階梯基座底部：等待提示或金屬左邊條分數牌 */}
                  {revealed ? (
                    <div
                      key={`sc-${col.key}-${entry?.total ?? 'na'}`}
                      className="anim-pb-count-pop"
                      style={{
                        position: 'relative',
                        zIndex: 3,
                        marginTop: 'auto',
                        marginBottom: '16px',
                        fontFamily: "Inter, 'Microsoft JhengHei', sans-serif",
                        fontSize: isChamp ? '38px' : '30px',
                        fontWeight: 900,
                        color: scoreColor,
                        background: scoreBg,
                        padding: '4px 26px',
                        borderLeft: '5px solid #E2B857',
                        boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
                        lineHeight: 1.25,
                      }}
                    >
                      {entry ? (
                        <>
                          {entry.total} <span style={{ fontSize: '17px' }}>分</span>
                        </>
                      ) : (
                        '-- 分'
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 3,
                        marginTop: 'auto',
                        marginBottom: '16px',
                        fontSize: '15px',
                        fontWeight: 800,
                        color: '#F7DE8A',
                        letterSpacing: '0.14em',
                        padding: '4px 16px',
                        borderBottom: '2px solid rgba(247,222,138,0.55)',
                      }}
                    >
                      敬請期待揭曉
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 全體參賽隊伍完整分數排行榜（動態 2×5 高訂卡片總榜，不顯示隊員名稱、放大各棒分數方塊） */
        <div
          className="bp-fancy-modal"
          style={{
            position: 'absolute',
            left: '108px',
            top: '358px',
            width: '1058px',
            bottom: '192px',
            zIndex: 6,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: `repeat(${Math.max(1, Math.ceil(allTeamRows.length / 2))}, minmax(0, 1fr))`,
            gap: '12px 18px',
            overflowY: allTeamRows.length > 12 ? 'auto' : 'visible',
          }}
        >
          {allTeamRows.map((row) => {
            const tm = row.team;
            const rolls = Array.isArray(tm.rolls) ? tm.rolls : [null, null, null];
            const isManualOnly = scoreMode === 'manual' && tm.manualTotal !== null && tm.manualTotal !== '';
            const isLightCard = row.kind === 'gold' || row.kind === 'silver' || row.kind === 'bronze';
            const isLongName = (tm.name || '').length > 11;

            let bg = 'rgba(12, 18, 76, 0.86)';
            let bd = 'rgba(226,184,87,0.38)';
            let ink = '#FFFFFF';
            let rkBg = 'rgba(226,184,87,0.22)';
            let rkC = '#FDE047';

            if (row.kind === 'gold') {
              bg = 'linear-gradient(90deg, #FFF5BD, #EAB308)';
              bd = '#FFFFFF';
              ink = '#3B2100';
              rkBg = '#E60012';
              rkC = '#FFFFFF';
            } else if (row.kind === 'silver') {
              bg = 'linear-gradient(90deg, #FFFFFF, #CBD5E1)';
              bd = '#FFFFFF';
              ink = '#0F172A';
              rkBg = '#1D2088';
              rkC = '#FFFFFF';
            } else if (row.kind === 'bronze') {
              bg = 'linear-gradient(90deg, #FFEBD6, #D98245)';
              bd = '#FFF1E0';
              ink = '#3B1804';
              rkBg = '#7C2D12';
              rkC = '#FFF7ED';
            } else if (row.kind === 'demo') {
              bg = 'rgba(14, 30, 86, 0.85)';
              bd = 'rgba(147,197,253,0.45)';
              ink = '#E0F2FE';
              rkBg = '#2563EB';
              rkC = '#FFFFFF';
            }

            return (
              <div
                key={row.id}
                style={{
                  background: bg,
                  border: `2px solid ${bd}`,
                  borderRadius: '12px',
                  padding: '8px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  color: ink,
                  boxShadow: '0 8px 18px rgba(0,0,0,0.24)',
                  minWidth: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      background: rkBg,
                      color: rkC,
                      minWidth: '64px',
                      textAlign: 'center',
                      padding: '5px 7px',
                      borderRadius: '7px',
                      fontSize: '15px',
                      fontWeight: 900,
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {row.rkLabel}
                  </span>
                  <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: isLongName ? '17px' : '21px',
                          fontWeight: 900,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {tm.name}
                      </span>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, opacity: 0.74, whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {tm.code}{row.isTied ? '・並列' : ''}
                      </span>
                    </div>
                    {/* 放大之各棒次分數方塊列（不顯示隊員名稱） */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {isManualOnly ? (
                        <span style={{ fontSize: '13px', fontWeight: 800, opacity: 0.85 }}>總分直輸</span>
                      ) : (
                        [0, 1, 2].map((rIdx) => {
                          const rv = rolls[rIdx];
                          const filled = rv !== null && rv !== '' && Number.isFinite(Number(rv));
                          return (
                            <span
                              key={rIdx}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                background: isLightCard ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.10)',
                                border: `1px solid ${isLightCard ? 'rgba(0, 0, 0, 0.18)' : 'rgba(247, 222, 138, 0.35)'}`,
                                fontSize: '12px',
                                fontWeight: 800,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <span style={{ opacity: 0.78 }}>棒{rIdx + 1}</span>
                              <b style={{ fontFamily: 'Inter, sans-serif', fontSize: '17px', fontWeight: 900 }}>
                                {filled ? rv : '—'}
                              </b>
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: "Inter, 'Microsoft JhengHei', sans-serif",
                    fontSize: row.hasScore ? '28px' : '16px',
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    color: row.hasScore
                      ? row.kind === 'norm' || row.kind === 'demo'
                        ? '#FDE047'
                        : ink
                      : ink,
                    opacity: row.hasScore ? 1 : 0.65,
                  }}
                >
                  {row.hasScore ? `${row.total} 分` : '等待統計'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 圖層 5：底部奶油暖白台座（原裝 AVer Logo ＋ 典雅引言 ＋ 一鍵切換所有隊伍分數排行按鈕） */}
      <div
        className="anim-block-up"
        style={{
          animationDelay: d(0.42),
          position: 'absolute',
          left: '112px',
          top: '962px',
          width: '1044px',
          zIndex: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '50px' }}>
          <AverBrandSvg width={176} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{ width: '28px', height: '4px', background: '#E60012', display: 'inline-block' }} />
            <span style={{ fontSize: '23px', fontWeight: 800, color: '#0E3125', letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>
              {footerQuote}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="bp-ranking-toggle-btn"
          onClick={() => setRankingView(isAllView ? 'podium' : 'all')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            background: isAllView
              ? 'linear-gradient(135deg, #E60012 0%, #B8000E 100%)'
              : 'linear-gradient(135deg, #1D2088 0%, #111542 100%)',
            color: '#FFFFFF',
            border: '2.5px solid #E2B857',
            borderRadius: '999px',
            padding: '13px 28px',
            fontSize: '19px',
            fontWeight: 900,
            letterSpacing: '0.06em',
            cursor: 'pointer',
            boxShadow: '0 10px 26px rgba(17, 21, 66, 0.34)',
            whiteSpace: 'nowrap',
          }}
        >
          {isAllView ? '🏆 返回 TOP 3 榮耀頒獎台' : '📋 查看全部隊伍分數排行'}
        </button>
      </div>

      {/* 圖層 6：右下角年分與聖誕字標（與頒獎時刻完全同款） */}
      <div
        className="anim-block-up"
        style={{
          animationDelay: d(0.46),
          position: 'absolute',
          right: '78px',
          bottom: '54px',
          zIndex: 6,
          textAlign: 'right',
          color: '#FFFFFF',
          pointerEvents: 'none',
        }}
      >
        <div style={{ fontFamily: 'Inter, sans-serif', fontSize: '76px', fontWeight: 900, lineHeight: 0.9, letterSpacing: '0.02em' }}>
          2026
        </div>
        <div style={{ fontFamily: 'Inter, sans-serif', fontSize: '18px', fontWeight: 800, letterSpacing: '0.2em', marginTop: '10px', opacity: 0.95 }}>
          MERRY CHRISTMAS
        </div>
      </div>
    </div>
  );
}
