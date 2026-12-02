import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { AverBrandSvg } from './StageIntermission.jsx';
import {
  computeBottleRankings,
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

function PineSprig({ cx, cy, rot, scale = 1, flip = 1 }) {
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rot}) scale(${scale * flip}, ${scale})`}>
      <path d="M 0,0 Q 32,-14 78,-6 Q 48,10 0,8 Z" fill="#0F3D2B" />
      <path d="M 6,2 Q 44,-8 88,6 Q 52,18 6,12 Z" fill="#1B6146" />
      <path d="M 14,4 Q 50,0 74,16 Q 42,20 14,12 Z" fill="#2F8A64" opacity="0.92" />
      <line x1="2" y1="5" x2="76" y2="5" stroke="#53B88C" strokeWidth="1.6" opacity="0.55" />
    </g>
  );
}

function VelvetBells({ cx, cy, scale = 0.72, gradId = 'fpGoldBell', swayDelay = '0s' }) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <g className="anim-sway-gentle" style={{ animationDelay: swayDelay }}>
        <g transform={`scale(${scale})`}>
          <g transform="translate(-14, 18) rotate(15)">
            <path d="M -15,22 C -15,4 -9,-9 0,-9 C 9,-9 15,4 15,22 L 20,29 C 10,34 -10,34 -20,29 Z" fill={`url(#${gradId})`} />
            <circle cx="0" cy="31" r="5.5" fill="#FCE294" />
          </g>
          <g transform="translate(14, 18) rotate(-15)">
            <path d="M -15,22 C -15,4 -9,-9 0,-9 C 9,-9 15,4 15,22 L 20,29 C 10,34 -10,34 -20,29 Z" fill={`url(#${gradId})`} />
            <circle cx="0" cy="31" r="5.5" fill="#FCE294" />
          </g>
          <path d="M -5,2 L -40,22 L -30,27 L -36,36 L -3,13 Z" fill="#D91628" />
          <path d="M 5,2 L 40,22 L 30,27 L 36,36 L 3,13 Z" fill="#D91628" />
          <path d="M -2,-2 C -18,-19 -44,-16 -40,2 C -36,15 -14,13 -2,4 Z" fill="#E60012" />
          <path d="M 2,-2 C 18,-19 44,-16 40,2 C 36,15 14,13 2,4 Z" fill="#E60012" />
          <circle cx="0" cy="0" r="7.5" fill="#B8000E" />
        </g>
      </g>
    </g>
  );
}

function RedSnowflakeBall({ cx, cy, r = 17, strLen = 26, gradId = 'fpRedBall', swayDelay = '0.3s' }) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <g className="anim-sway-gentle" style={{ animationDelay: swayDelay }}>
        <line x1="0" y1="0" x2="0" y2={strLen} stroke="#E2B857" strokeWidth="2" />
        <rect x="-5" y={strLen - 3} width="10" height="7" rx="2" fill="#E2B857" />
        <circle cx="0" cy={strLen + r + 1} r={r} fill={`url(#${gradId})`} />
        <path
          d={`M 0,${strLen + 6} L 0,${strLen + 2 * r - 4} M ${-r + 6},${strLen + r + 1} L ${r - 6},${strLen + r + 1} M ${(-r * 0.52).toFixed(1)},${(strLen + r + 1 - r * 0.52).toFixed(1)} L ${(r * 0.52).toFixed(1)},${(strLen + r + 1 + r * 0.52).toFixed(1)} M ${(r * 0.52).toFixed(1)},${(strLen + r + 1 - r * 0.52).toFixed(1)} L ${(-r * 0.52).toFixed(1)},${(strLen + r + 1 + r * 0.52).toFixed(1)}`}
          stroke="rgba(255,255,255,0.82)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx={(-r * 0.32).toFixed(1)} cy={(strLen + r - r * 0.32).toFixed(1)} r="3.2" fill="#FFFFFF" opacity="0.55" />
      </g>
    </g>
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
  animKey = 1,
  entryDelay = 0,
  isActive = true,
}) {
  const {
    teams = [],
    activeTeamId,
    scoreMode = 'rolls',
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
  const { top3 } = useMemo(
    () => computeBottleRankings(teams, scoreMode),
    [teams, scoreMode]
  );

  const top1Summary = top3[0]
    ? `${top3[0].team.name}（${top3[0].total}分）`
    : '熱烈開賽中・虛位以待';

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

        {/* 畫面正中間上方：即時上場與暫居冠軍典雅金邊膠囊（無閃爍紅點、零遮擋兩側窗戶與人物！） */}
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
            padding: '10px 30px',
            fontSize: '19px',
            fontWeight: 800,
            letterSpacing: '0.05em',
            whiteSpace: 'nowrap',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.28)',
            backdropFilter: 'blur(6px)',
          }}
        >
          目前上場：<b style={{ color: '#FDE047' }}>{activeTeam ? `${activeTeam.code} ${activeTeam.name}` : '待上場'}</b>
          {' ｜ '}
          暫居冠軍：<b style={{ color: '#FDE047' }}>{top1Summary}</b>
        </div>
      </div>
    </div>
  );
}

/**
 * =====================================================================
 * 第 11 舞台：《推倒吧!水瓶君》獨立前三名榮耀排行榜＆頒獎台（快捷鍵 -）
 * - 初始狀態：三座 2-1-3 高訂獎台一律大氣呈現「⏳ 分數等待統計中」，大螢幕零表單零破梗！
 * - 此時工作人員可在筆電後台 (?mode=remote) 悄悄輸入各隊隊名、隊員與分數。
 * - 後台按下「揭曉第 3 名 / 第 2 名 / 第 1 名」或「全部揭曉」時，大螢幕毫秒同步翻牌＋金色彩帶＋音效！
 * =====================================================================
 */
export function BottlePushRankingStageScene({
  state,
  animKey = 1,
  entryDelay = 0,
  isActive = true,
}) {
  const {
    teams = [],
    scoreMode = 'rolls',
    podiumRevealed = { r3: false, r2: false, r1: false },
    sfxEnabled = true,
  } = state || {};

  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  const { top3 } = useMemo(
    () => computeBottleRankings(teams, scoreMode),
    [teams, scoreMode]
  );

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

  return (
    <div
      key={`bottle-ranking-${animKey}`}
      className="intermission-canvas"
      style={{
        background: 'radial-gradient(ellipse at 50% 0%, #164D39 0%, #0D3326 48%, #071F17 100%)',
        fontFamily: "'Microsoft JhengHei', 'Noto Sans TC', sans-serif",
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="bp-fancy-modal"
        style={{
          animationDelay: d(0.05),
          position: 'relative',
          width: '1824px',
          height: '1004px',
          borderRadius: '28px',
          background: 'radial-gradient(ellipse at 50% 0%, #164D39 0%, #0D3326 48%, #071F17 100%)',
          boxShadow: '0 32px 90px rgba(0, 0, 0, 0.55), inset 0 0 0 3px #E2B857',
          overflow: 'visible',
        }}
      >
        {/* 花俏純向量聖誕花框（雙層香檳金弧角內框、波浪松枝暖燈、雙金鈴鐺、雪花球、拐杖糖金星） */}
        <svg
          width="1824"
          height="1004"
          viewBox="0 0 1824 1004"
          shapeRendering="geometricPrecision"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2, overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="fpGoldBell" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF5C4" />
              <stop offset="50%" stopColor="#E5B74B" />
              <stop offset="100%" stopColor="#A87418" />
            </linearGradient>
            <radialGradient id="fpRedBall" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FF6B78" />
              <stop offset="50%" stopColor="#D9162E" />
              <stop offset="100%" stopColor="#8A0918" />
            </radialGradient>
            <radialGradient id="fpBulb" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFDF2" stopOpacity="1" />
              <stop offset="42%" stopColor="#FDE68A" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#E2B857" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect x="18" y="18" width="1788" height="968" rx="22" fill="none" stroke="#E2B857" strokeWidth="2.4" opacity="0.74" />
          <rect x="28" y="28" width="1768" height="948" rx="16" fill="none" stroke="#F7DE8A" strokeWidth="1.2" opacity="0.35" />

          {/* 頂端波浪松枝暖燈串 */}
          <path
            d="M 16,28 Q 220,92 480,46 Q 740,0 912,42 Q 1084,0 1344,46 Q 1604,92 1808,28 L 1808,6 L 16,6 Z"
            fill="#144A36"
            opacity="0.92"
          />
          <path
            d="M 24,30 Q 220,94 480,48 Q 740,2 912,44 Q 1084,2 1344,48 Q 1604,94 1800,30"
            fill="none"
            stroke="#E2B857"
            strokeWidth="2.5"
          />

          <PineSprig cx={42} cy={36} rot={16} scale={0.95} />
          <PineSprig cx={180} cy={52} rot={10} scale={0.85} />
          <PineSprig cx={340} cy={46} rot={-6} scale={0.8} />
          <PineSprig cx={1782} cy={36} rot={-16} scale={0.95} flip={-1} />
          <PineSprig cx={1644} cy={52} rot={-10} scale={0.85} flip={-1} />
          <PineSprig cx={1484} cy={46} rot={6} scale={0.8} flip={-1} />

          {[
            [140, 56], [280, 62], [412, 46], [568, 28],
            [1256, 28], [1412, 46], [1544, 62], [1684, 56],
          ].map(([bx, by], i) => (
            <circle key={i} cx={bx} cy={by} r="14" fill="url(#fpBulb)" className="anim-pb-bulb-twinkle" style={{ animationDelay: `${(i * 0.28).toFixed(2)}s` }} />
          ))}

          <VelvetBells cx={128} cy={56} scale={0.85} gradId="fpGoldBell" swayDelay="0.1s" />
          <VelvetBells cx={1696} cy={56} scale={0.85} gradId="fpGoldBell" swayDelay="0.45s" />

          {[
            [62, 60], [74, 68], [58, 74],
            [1762, 60], [1750, 68], [1766, 74],
          ].map(([rx, ry], i) => (
            <circle key={i} cx={rx} cy={ry} r="6.5" fill="#E60012" />
          ))}

          <RedSnowflakeBall cx={540} cy={28} r={16} strLen={24} gradId="fpRedBall" swayDelay="0.2s" />
          <RedSnowflakeBall cx={1284} cy={28} r={16} strLen={24} gradId="fpRedBall" swayDelay="0.6s" />

          {/* 左下＆右下經典聖誕拐杖糖與香檳金五角星 */}
          <g transform="translate(52, 932) rotate(-26)">
            <path d="M -8,44 L -8,-22 C -8,-42 18,-42 18,-22 C 18,-14 10,-14 10,-22 C 10,-30 2,-30 2,-22 L 2,44 Z" fill="#FFFFFF" stroke="#E60012" strokeWidth="2" />
            <path d="M -8,32 L 2,22 M -8,14 L 2,4 M -8,-4 L 2,-14" stroke="#E60012" strokeWidth="6" />
          </g>
          <polygon points="24,872 30,887 46,887 33,897 38,912 24,902 10,912 15,897 2,887 18,887" fill="#FDE047" stroke="#B88322" strokeWidth="1.5" />

          <g transform="translate(1772, 932) rotate(26) scale(-1, 1)">
            <path d="M -8,44 L -8,-22 C -8,-42 18,-42 18,-22 C 18,-14 10,-14 10,-22 C 10,-30 2,-30 2,-22 L 2,44 Z" fill="#FFFFFF" stroke="#E60012" strokeWidth="2" />
            <path d="M -8,32 L 2,22 M -8,14 L 2,4 M -8,-4 L 2,-14" stroke="#E60012" strokeWidth="6" />
          </g>
          <polygon points="1800,872 1806,887 1822,887 1809,897 1814,912 1800,902 1786,912 1791,897 1778,887 1794,887" fill="#FDE047" stroke="#B88322" strokeWidth="1.5" />
        </svg>

        {/* 頂端中央大紅金邊主招牌膠囊 */}
        <div
          style={{
            position: 'absolute',
            top: '-14px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10,
            background: 'linear-gradient(135deg, #E60012 0%, #B8000E 60%, #8A000B 100%)',
            border: '3px solid #F7DE8A',
            borderRadius: '999px',
            padding: '12px 46px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
            whiteSpace: 'nowrap',
          }}
        >
          <img src={withBase('assets/bottlepush/bp_bottle_warm_2x.png?v=2x')} alt="" style={{ height: '42px', width: 'auto' }} />
          <span style={{ fontSize: '33px', fontWeight: 900, color: '#FFFDF7', letterSpacing: '0.1em' }}>
            推倒吧!水瓶君・榮耀前三名排行榜
          </span>
        </div>

        {/* 右上純白 AVer 品牌標誌 */}
        <div style={{ position: 'absolute', right: '54px', top: '96px', zIndex: 8, opacity: 0.92 }}>
          <AverBrandSvg whiteMode width={126} />
        </div>

        {/* 內部主頒獎台舞台 */}
        <div
          style={{
            position: 'relative',
            zIndex: 5,
            height: '100%',
            padding: '108px 72px 62px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '46px', fontWeight: 900, color: '#FDE047', letterSpacing: '0.1em', textShadow: '0 6px 20px rgba(0,0,0,0.38)' }}>
              {allRevealed ? '🎉 恭喜榮耀前三名隊伍誕生！ 🎉' : '🏆 《推倒吧!水瓶君》TOP 3 榮耀頒獎台 🏆'}
            </div>
            <div
              style={{
                marginTop: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                background: 'rgba(8, 30, 22, 0.72)',
                border: '1.5px solid rgba(247, 222, 138, 0.5)',
                borderRadius: '999px',
                padding: '8px 28px',
                fontSize: '21px',
                color: '#F7DE8A',
                fontWeight: 800,
                letterSpacing: '0.06em',
              }}
            >
              {allRevealed
                ? '✨ 感謝全體參賽夥伴熱情參與！請得獎隊伍上台領獎！'
                : anyRevealed
                ? '🔥 榮耀名次熱血揭曉中・敬請期待最終冠軍誕生！'
                : '⏳ 分數等待統計中・後台結算完成後將隆重揭曉前三名！'}
            </div>
          </div>

          {/* 經典 2 - 1 - 3 高訂頒獎台陣型 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.18fr 1fr', gap: '36px', alignItems: 'end', padding: '0 24px' }}>
            {[
              {
                key: 'r2',
                idx: 1,
                title: '🥈 亞軍・第 2 名',
                height: '470px',
                bg: 'linear-gradient(180deg, #F8FAFC 0%, #CBD5E1 100%)',
                ink: '#0F172A',
              },
              {
                key: 'r1',
                idx: 0,
                title: '👑 冠軍・第 1 名',
                height: '565px',
                bg: 'linear-gradient(180deg, #FFF5BD 0%, #EAB308 100%)',
                ink: '#3B2300',
              },
              {
                key: 'r3',
                idx: 2,
                title: '🥉 季軍・第 3 名',
                height: '415px',
                bg: 'linear-gradient(180deg, #FDE2C4 0%, #D98245 100%)',
                ink: '#3B1B05',
              },
            ].map((col) => {
              const revealed = Boolean(podiumRevealed[col.key]);
              const entry = top3[col.idx];
              return (
                <div
                  key={col.key}
                  style={{
                    height: col.height,
                    background: revealed
                      ? col.bg
                      : 'linear-gradient(180deg, rgba(16, 62, 46, 0.92) 0%, rgba(9, 34, 25, 0.96) 100%)',
                    border: `4px solid ${revealed ? '#FFFFFF' : '#E2B857'}`,
                    borderRadius: '28px 28px 18px 18px',
                    padding: '32px 28px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'center',
                    color: revealed ? col.ink : '#FFFDF7',
                    boxShadow: revealed
                      ? '0 26px 58px rgba(0, 0, 0, 0.48), 0 0 36px rgba(253, 224, 71, 0.25)'
                      : '0 16px 36px rgba(0, 0, 0, 0.36)',
                    transition: 'all 0.4s cubic-bezier(0.22, 1.28, 0.36, 1)',
                  }}
                >
                  <div
                    style={{
                      background: revealed ? 'rgba(0,0,0,0.12)' : '#E60012',
                      color: revealed ? col.ink : '#FFFFFF',
                      borderRadius: '999px',
                      padding: '9px 28px',
                      fontSize: '24px',
                      fontWeight: 900,
                      letterSpacing: '0.08em',
                      border: revealed ? 'none' : '2px solid rgba(247, 222, 138, 0.7)',
                    }}
                  >
                    {col.title}
                  </div>

                  {revealed ? (
                    entry ? (
                      <div className="anim-pb-count-pop" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <div style={{ fontSize: '20px', fontWeight: 800, opacity: 0.84 }}>
                          {entry.team.code} {entry.isTied ? '（同分並列）' : ''}
                        </div>
                        <div style={{ fontSize: col.key === 'r1' ? '62px' : '50px', fontWeight: 900, lineHeight: 1.12 }}>
                          {entry.team.name}
                        </div>
                        <div style={{ fontSize: '22px', fontWeight: 800, opacity: 0.86 }}>
                          {(entry.team.members || []).filter(Boolean).join('・')}
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', opacity: 0.78 }}>
                        <div style={{ fontSize: '30px', fontWeight: 900 }}>分數等待統計中</div>
                        <div style={{ fontSize: '18px', fontWeight: 700 }}>尚無本名次登分資料</div>
                      </div>
                    )
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                      <div
                        className="anim-bp-star-pulse"
                        style={{ fontSize: col.key === 'r1' ? '74px' : '62px', lineHeight: 1 }}
                      >
                        ⏳
                      </div>
                      <div style={{ fontSize: col.key === 'r1' ? '34px' : '28px', fontWeight: 900, color: '#FDE047', letterSpacing: '0.08em' }}>
                        分數等待統計中
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: '#C6E6D9', opacity: 0.88 }}>
                        後台計分統整中…
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      width: '100%',
                      borderTop: `2px dashed ${revealed ? 'rgba(0,0,0,0.18)' : 'rgba(247, 222, 138, 0.35)'}`,
                      paddingTop: '16px',
                      fontFamily: "Inter, 'Noto Sans TC', sans-serif",
                      fontSize: revealed ? '54px' : '22px',
                      fontWeight: 900,
                      color: revealed ? col.ink : '#F7DE8A',
                    }}
                  >
                    {revealed ? (entry ? `${entry.total} 分` : '-- 分') : '敬請期待揭曉'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
