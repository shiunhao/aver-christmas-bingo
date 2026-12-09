import React, { useState, useEffect, useRef, useCallback } from 'react';

/**
 * 2026 AVer 耶誕活動｜高階主管祝福開場影片（46.00 秒、1920x1080、30fps 精準時間軸系統）
 * 全面升級重點：
 * 1. 新增開頭 0.00s ~ 3.00s「聖誕活動即將開始」Opening 大螢幕待機主視覺（零遮罩干擾，可直接全螢幕投上會場大螢幕暖場待機，點擊或按空白鍵即刻開場！）
 * 2. 六位主管手持真實聖誕卡片統一縮小為「人物 01 原比例再小 10%」之精緻明信片尺寸
 * 3. 全向量 SVG geometricPrecision 抗鋸齒線條與斜切遮罩，徹底消除任何鋸齒或模糊線條
 * 4. 立體去背破格人物雙幕呼應（主管 03 左側破格 ＋ 主管 05 右側破格）與原廠 AVer 銳利文字外框順時針跑線
 */

const OPENING_OFFSET = 3.0;
const TOTAL_DURATION = 43.0 + OPENING_OFFSET; // 46.00 秒
const BRAND_RED = '#E60012';
const BRAND_BLUE = '#1D2088';
const INK_NAVY = '#141840';
const withBase = (p) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

const DEFAULT_EXECUTIVES = [
  {
    id: '01',
    name: '郭重松',
    sceneNote: '聖誕親筆祝福',
    line1: '祝大家 每日醒來',
    line2: '都是精神滿滿、心情愉快!',
    fontSize1: 48,
    fontSize2: 44,
    photo: withBase('assets/opening/exec_01.jpg?v=9'),
    photoPos: '58% 14%',
    stripPos: 'center 16%',
    mosaicPos: 'center 16%',
    variant: 'fullbleed-right',
  },
  {
    id: '02',
    name: '郭育廷',
    sceneNote: '聖誕親筆祝福',
    line1: '願過去的一年努力成為未來的力量、',
    line2: '願所有的付出迎來美好的收穫。\n祝大家聖誕快樂，新的一年更加精采!',
    fontSize1: 42,
    fontSize2: 42,
    line2Top: 454,
    photo: withBase('assets/opening/exec_02.jpg?v=9'),
    photoPos: '48% 36%',
    stripPos: '40% 38%',
    mosaicPos: '46% 36%',
    variant: 'pierce-left',
  },
  {
    id: '03',
    name: '鄭錫聰',
    sceneNote: '聖誕親筆祝福',
    line1: 'Have a warm and',
    line2: 'happy Holiday.',
    fontSize1: 64,
    fontSize2: 64,
    isEnglish: true,
    photo: withBase('assets/opening/exec_03.jpg?v=9'),
    popoutPhoto: withBase('assets/opening/exec_03_popout.png?v=9'),
    photoPos: 'center 16%',
    stripPos: 'center 16%',
    mosaicPos: 'center 16%',
    variant: 'popout-head-left',
  },
  {
    id: '04',
    name: '羅國平',
    sceneNote: '聖誕親筆祝福',
    line1: '2027年突破40億\n公司賺錢發大財',
    line2: '員工快樂領獎金\n福氣啦~',
    fontSize1: 44,
    fontSize2: 44,
    blockTop: 312,
    photo: withBase('assets/opening/exec_04.jpg?v=9'),
    photoPos: '46% 38%',
    stripPos: '50% 28%',
    mosaicPos: '48% 34%',
    variant: 'fullbleed-left',
  },
  {
    id: '05',
    name: '莊銘罡 (MK Chung)',
    sceneNote: '聖誕親筆祝福',
    line1: '祝大家 聖誕快樂，',
    line2: '新年平安順心!',
    fontSize1: 58,
    fontSize2: 58,
    photo: withBase('assets/opening/exec_05.jpg?v=9'),
    popoutPhoto: withBase('assets/opening/exec_05_popout.png?v=9'),
    photoPos: '50% 18%',
    stripPos: '50% 22%',
    mosaicPos: '50% 20%',
    variant: 'popout-head-right',
  },
  {
    id: '06',
    name: '張明益 (Allen Chang)',
    sceneNote: '聖誕親筆祝福',
    line1: '感謝大家今年的努力與付出!',
    line2: '祝福各位 聖誕快樂，\n新的一年健康平安!',
    fontSize1: 40,
    fontSize2: 42,
    blockTop: 326,
    photo: withBase('assets/opening/exec_06.jpg?v=10'),
    photoPos: '50% 56%',
    stripPos: '50% 34%',
    mosaicPos: '50% 42%',
    variant: 'fullbleed-right',
  },
];

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const prog = (t, start, dur) => clamp((t - start) / dur, 0, 1);

const easeOutExpo = (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutQuart = (x) =>
  x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

/**
 * 緊貼原廠 1_AVer Standard Logo.ai 字母斜角與圓弧之單一連續銳利幾何外框路徑
 * 起點嚴格鎖定於字母 A 最左下角尖端 (82.80, -288.80)，順時針繞行 A -> V -> e -> r -> 底邊緊貼 V 腳與 A 雙腿內凹梯形回到起點
 */
const AVER_SHARP_OUTLINE_D =
  'M 82.80 -288.80 L 144.80 -398.60 L 185.80 -398.60 L 200.60 -294.60 L 205.80 -294.60 L 188.60 -398.60 L 231.40 -398.60 L 238.00 -345.20 L 238.40 -344.40 L 265.40 -398.60 L 312.60 -398.60 L 300.60 -377.20 L 310.80 -377.40 L 317.20 -376.40 L 322.60 -374.80 L 330.00 -371.20 L 335.60 -367.20 L 339.40 -363.60 L 342.40 -377.40 L 382.60 -377.40 L 385.20 -377.40 L 390.00 -378.80 L 397.40 -379.20 L 404.20 -377.80 L 413.60 -373.80 L 397.80 -341.00 L 390.80 -342.60 L 387.80 -342.80 L 385.00 -342.40 L 380.80 -340.20 L 379.00 -338.40 L 376.80 -335.00 L 374.60 -329.80 L 372.40 -321.60 L 365.60 -288.80 L 304.60 -288.80 L 294.40 -290.60 L 286.60 -293.80 L 281.40 -297.00 L 277.80 -299.80 L 274.20 -303.40 L 270.80 -307.60 L 268.80 -310.60 L 266.20 -316.00 L 251.00 -288.80 L 161.09 -288.80 L 159.75 -304.80 L 137.28 -304.80 L 129.67 -288.80 L 82.80 -288.80 Z';

/**
 * 原廠 1_AVer Standard Logo.ai 純向量標誌元件
 * 支援 showLetterOutline：以真正單一連續向量外框路徑，從字母 A 最左下角起點順時針一筆畫描邊跑到尾！
 */
function OfficialAverLogo({
  fillAlpha = 1,
  whiteMode = false,
  width = 460,
  showLetterOutline = false,
  outlineProgress = 0,
}) {
  const blueColor = whiteMode ? '#FFFFFF' : BRAND_BLUE;
  const redColor = whiteMode ? '#FFFFFF' : BRAND_RED;

  const pA =
    'M 163.341 -331.537 L 160.335 -366.992 L 160.087 -366.992 L 143.337 -331.537 Z M 196.104 -294.924 L 166.600 -294.924 L 165.256 -310.870 L 133.517 -310.870 L 125.941 -294.924 L 93.509 -294.924 L 148.533 -392.316 L 180.627 -392.316 Z';
  const pR =
    'M 395.256 -372.906 C 391.132 -372.906 387.342 -371.758 383.887 -369.454 C 380.444 -367.160 376.436 -362.626 371.895 -355.869 L 371.605 -356.148 L 374.975 -371.174 L 347.598 -371.174 L 344.849 -358.231 C 349.780 -350.966 352.679 -342.196 352.679 -332.742 C 352.679 -316.950 344.621 -303.053 332.379 -294.914 L 360.677 -294.914 L 366.722 -323.448 C 368.629 -332.306 371.343 -338.763 374.843 -342.799 C 378.336 -346.806 382.896 -348.817 388.507 -348.817 C 390.263 -348.817 392.291 -348.567 394.536 -348.029 L 405.320 -370.602 C 401.721 -372.138 398.365 -372.906 395.256 -372.906';
  const pV =
    'M 261.850 -332.742 C 261.850 -352.757 274.789 -369.737 292.747 -375.786 L 302.036 -392.316 L 269.417 -392.316 L 234.941 -322.952 L 234.683 -322.952 L 225.981 -392.316 L 196.075 -392.316 L 214.811 -294.924 L 247.372 -294.924 L 262.969 -322.727 C 262.250 -325.956 262.250 -329.300 261.850 -332.742';
  const pE =
    'M 278.831 -334.398 C 278.798 -334.349 278.763 -334.300 278.733 -334.262 L 278.727 -334.229 C 278.704 -334.629 278.727 -335.010 278.733 -335.397 C 278.704 -347.098 287.817 -357.582 300.558 -359.710 C 301.150 -359.809 301.733 -359.883 302.325 -359.944 C 302.900 -359.982 303.464 -360.020 304.035 -360.020 C 309.660 -360.069 314.482 -358.085 317.960 -354.711 C 320.047 -352.921 321.541 -350.412 322.037 -347.465 C 323.138 -340.872 319.131 -335.864 312.625 -334.776 C 310.203 -334.355 306.352 -335.427 304.094 -337.314 C 303.891 -337.468 303.510 -337.782 303.510 -337.782 C 303.144 -338.169 302.771 -338.511 302.374 -338.820 C 299.280 -342.303 294.546 -344.139 289.633 -343.324 C 284.519 -342.469 280.518 -338.926 278.831 -334.398 M 341.683 -318.107 C 336.408 -309.949 327.173 -304.143 316.272 -303.199 C 302.374 -302.002 289.819 -309.025 284.131 -319.928 C 283.460 -321.053 282.925 -322.222 282.699 -323.545 C 282.638 -323.885 282.575 -324.216 282.548 -324.567 L 282.548 -324.604 C 282.548 -324.654 282.537 -324.683 282.524 -324.712 C 282.061 -330.195 286.116 -335.010 291.591 -335.495 C 295.266 -335.796 298.650 -334.058 300.617 -331.213 C 300.692 -331.090 300.772 -330.973 300.856 -330.857 C 300.894 -330.768 300.955 -330.691 301.000 -330.614 L 301.000 -330.623 C 305.390 -324.226 313.010 -320.288 321.311 -321.018 C 333.559 -322.065 342.635 -332.861 341.577 -345.115 C 341.427 -346.865 341.072 -348.547 340.542 -350.141 C 340.542 -350.167 340.516 -350.199 340.516 -350.229 C 340.425 -350.469 340.347 -350.694 340.260 -350.939 C 340.151 -351.239 340.035 -351.541 339.934 -351.832 C 339.900 -351.853 339.900 -351.882 339.900 -351.908 C 339.524 -352.795 339.102 -353.660 338.599 -354.497 C 337.959 -355.597 337.200 -356.648 336.381 -357.608 L 336.381 -357.619 C 328.668 -366.732 316.795 -372.109 303.978 -371.002 C 283.015 -369.190 267.474 -350.714 269.280 -329.747 C 271.100 -308.849 289.446 -293.350 310.318 -295.042 C 324.821 -296.307 336.660 -305.710 341.865 -318.388 C 341.805 -318.291 341.749 -318.196 341.683 -318.107';

  // 嚴格沿著單一連續路徑弧長 (0 ~ 1000)，由字母 A 最左下角起點一筆畫順時針跑到終點！
  const p = clamp(outlineProgress);
  const drawnLen = p * 1000;
  const headLen = Math.min(drawnLen, 165);
  const headStart = Math.max(0, drawnLen - headLen);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="74 -412 352 138"
      shapeRendering="geometricPrecision"
      style={{ width: `${width}px`, height: 'auto', overflow: 'visible', display: 'block' }}
    >
      {showLetterOutline && p > 0.002 && (
        <>
          <defs>
            <linearGradient id="averTrailGrad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#B8BCD0" />
              <stop offset="48%" stopColor="#727796" />
              <stop offset="100%" stopColor="#4A4E6E" />
            </linearGradient>
          </defs>

          {/* 已描繪過之銳利幾何外框軌跡（精緻灰藍漸層細線，從頭 0 開始精準延伸） */}
          <path
            d={AVER_SHARP_OUTLINE_D}
            pathLength="1000"
            fill="none"
            stroke="url(#averTrailGrad)"
            strokeWidth="2.0"
            strokeLinejoin="miter"
            strokeMiterlimit="6"
            strokeLinecap="square"
            strokeDasharray={`${drawnLen.toFixed(2)} 1050`}
            strokeDashoffset="0"
          />

          {/* 領跑前端之品牌重點紅光芒段（緊貼畫筆尖端一路順時針領跑） */}
          <path
            d={AVER_SHARP_OUTLINE_D}
            pathLength="1000"
            fill="none"
            stroke={BRAND_RED}
            strokeWidth="2.5"
            strokeLinejoin="miter"
            strokeMiterlimit="6"
            strokeLinecap="round"
            strokeDasharray={`${headLen.toFixed(2)} 1050`}
            strokeDashoffset={(-headStart).toFixed(2)}
          />
        </>
      )}

      <g style={{ opacity: fillAlpha }}>
        <path fill={blueColor} d={pA} />
        <path fill={blueColor} d={pV} />
        <path fill={redColor} d={pE} />
        <path fill={blueColor} d={pR} />
      </g>
    </svg>
  );
}

/**
 * 確定性偽亂數（確保初雪顆粒與雪花質感穩定且美觀）
 */
function createSeededRng(seed = 20261225) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 繪製單朵六角冰晶雪花至 2D Canvas（抗鋸齒纖細冰晶）
 */
function drawSixPointFlake(ctx, x, y, r, rotRad, color, opacity) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotRad);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = opacity;
  ctx.lineWidth = Math.max(1.2, r * 0.13);
  ctx.lineCap = 'round';

  const b1 = r * 0.52;
  const b2 = r * 0.32;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const py = ca;
    // 主軸
    ctx.moveTo(-sa * r, ca * r);
    ctx.lineTo(sa * r, -ca * r);
    // 上下兩側對稱冰晶分枝
    for (const sign of [-1, 1]) {
      const bx = sign * sa * b1;
      const by = -sign * ca * b1;
      const tipX = sign * sa * (b1 + b2 * 0.75);
      const tipY = -sign * ca * (b1 + b2 * 0.75);
      ctx.moveTo(bx, by);
      ctx.lineTo(tipX + px * b2, tipY + py * b2);
      ctx.moveTo(bx, by);
      ctx.lineTo(tipX - px * b2, tipY - py * b2);
    }
  }
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 首頁待機專屬：60fps 粉雪顆粒感 × 物理落雪累積高度場 Canvas 元件
 * - 72 顆遠近景深雪花（1/3 六角冰晶 ＋ 2/3 柔焦雪團）緩緩飄落
 * - 真實觸地碰撞：每顆雪花落在積雪表面即融入並堆高雪丘，同時於表緣與內部生成細密蓬鬆粉雪顆粒與閃爍冰晶微光
 * - 雙區自適應（左紅區純白粉雪、右羊絨白區淡冰晶藍粉雪），並設安全飽和高度上限絕不遮擋任何文字！
 */
function StandbySnowAccumulationCanvas({
  slashTopX,
  slashBotX,
  isSleeping,
  freeze,
  resetSeed,
  onProgressChange,
}) {
  const canvasRef = useRef(null);
  const progressCbRef = useRef(onProgressChange);
  progressCbRef.current = onProgressChange;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1920;
    const H = 1080;
    const COLS = 97; // 每 20px 一格（0..1920）
    const STEP_X = W / (COLS - 1);
    const rng = createSeededRng(20261225 + resetSeed * 997);

    // 計算每個 x 的安全最大積雪高度（左紅區上限 ~88px 避開 y=920 線，右淺區上限 ~50px 避開右下角標語）
    const maxFront = new Float32Array(COLS);
    const maxBack = new Float32Array(COLS);
    const curFront = new Float32Array(COLS);
    const curBack = new Float32Array(COLS);

    for (let i = 0; i < COLS; i++) {
      const x = i * STEP_X;
      const rightT = x < 970 ? 0 : Math.min(1, (x - 970) / 260);
      const damp = 1.0 - 0.48 * rightT;
      const dampBack = 1.0 - 0.40 * rightT;
      const fMax = (64 + 21 * Math.sin(x * 0.0055 + 2.2) + 12 * Math.cos(x * 0.013 - 3.1)) * damp;
      const bMax = (86 + 24 * Math.sin(x * 0.0055 + 0.5) + 11 * Math.cos(x * 0.013 - 0.7)) * dampBack;
      maxFront[i] = Math.max(24, fMax);
      maxBack[i] = Math.max(30, bMax);
      // 一進場即預熱約 20% 薄薄初雪底座，第 1 秒便可見可愛粉雪正在累積成長
      curFront[i] = maxFront[i] * 0.2;
      curBack[i] = maxBack[i] * 0.22;
    }

    const sampleHeight = (arr, x) => {
      const fx = clamp(x / STEP_X, 0, COLS - 1.001);
      const i0 = Math.floor(fx);
      const frac = fx - i0;
      return arr[i0] * (1 - frac) + arr[i0 + 1] * frac;
    };

    // 粉雪顆粒結構池：表緣蓬鬆雪粒 + 浮空剛落地雪粉 + 雪堆內部微霜點
    // kind: 0 = 表緣緊貼雪粒, 1 = 剛落地浮空雪粉, 2 = 內部霜點顆粒
    const granules = [];
    const MAX_GRANULES = 980;
    const sparkles = [];
    const MAX_SPARKLES = 22;

    const addGranuleAt = (x, kind) => {
      const g = {
        x: clamp(x, 2, W - 2),
        kind,
        // 紀錄相對於當下表面的偏移量，讓舊雪粒也隨著雪層增厚自然起伏或埋入雪中
        dy:
          kind === 0
            ? (rng() - 0.5) * 10.5
            : kind === 1
            ? -(2.5 + rng() * 23)
            : 4 + rng() * 58,
        r:
          kind === 0
            ? 1.6 + rng() * 3.8
            : kind === 1
            ? 1.0 + rng() * 2.1
            : 1.2 + rng() * 2.2,
        op:
          kind === 0
            ? 0.58 + rng() * 0.4
            : kind === 1
            ? 0.36 + rng() * 0.54
            : 0.28 + rng() * 0.36,
        tint: rng(),
        phase: rng() * Math.PI * 2,
      };
      if (granules.length < MAX_GRANULES) {
        granules.push(g);
      } else {
        granules[Math.floor(rng() * MAX_GRANULES)] = g;
      }
    };

    // 預置 260 顆初雪粉雪顆粒與 12 顆閃爍冰晶微星芒
    for (let i = 0; i < 260; i++) {
      const x = rng() * W;
      const k = i % 5 === 0 ? 1 : i % 3 === 0 ? 2 : 0;
      addGranuleAt(x, k);
    }
    for (let i = 0; i < 14; i++) {
      sparkles.push({
        x: 60 + rng() * (W - 120),
        depthRatio: 0.12 + rng() * 0.55,
        phase: rng() * Math.PI * 2,
        speed: 1.6 + rng() * 1.8,
        size: 4.5 + rng() * 3.5,
      });
    }

    // 88 顆遠近景深空中飄雪粒子（1/3 六角冰晶、2/3 柔焦雪團），降落節奏自然療癒
    const flakes = Array.from({ length: 88 }, (_, i) => {
      const isCrystal = i % 3 === 0;
      return {
        x: rng() * W,
        y: rng() * (H - 80),
        fallSpeed: 54 + rng() * 48,
        swayAmp: 12 + rng() * 26,
        swayFreq: 0.45 + rng() * 0.65,
        phase: rng() * Math.PI * 2,
        size: isCrystal ? 7.2 + rng() * 8.2 : 2.4 + rng() * 4.2,
        opacity: isCrystal ? 0.50 + rng() * 0.38 : 0.36 + rng() * 0.52,
        rot: rng() * Math.PI * 2,
        rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.22 + rng() * 0.4),
        isCrystal,
      };
    });

    const depositAt = (x, amountScale = 1) => {
      const center = Math.round(clamp(x / STEP_X, 0, COLS - 1));
      const radius = 8;
      for (let d = -radius; d <= radius; d++) {
        const idx = center + d;
        if (idx < 0 || idx >= COLS) continue;
        const w = Math.exp(-(d * d) / 14.0);
        const remF = Math.max(0, maxFront[idx] - curFront[idx]);
        const remB = Math.max(0, maxBack[idx] - curBack[idx]);
        // 約 45~60 秒自然從初雪堆滿至飽滿北海道粉雪雪丘，接近上限平滑飽和絕不遮字！
        curFront[idx] += Math.min(remF, (1.8 + 2.4 * (remF / maxFront[idx])) * w * amountScale);
        curBack[idx] += Math.min(remB, (2.1 + 2.5 * (remB / maxBack[idx])) * w * amountScale);
      }
      // 柔和自然滑坡鬆弛，保持自然蓬鬆雪坡
      for (let k = Math.max(1, center - radius); k <= Math.min(COLS - 2, center + radius); k++) {
        curFront[k] = curFront[k] * 0.86 + (curFront[k - 1] + curFront[k + 1]) * 0.07;
        curBack[k] = curBack[k] * 0.86 + (curBack[k - 1] + curBack[k + 1]) * 0.07;
      }
      // 每次落雪觸地即於落點補入表緣粉雪粒與浮空微雪粒，越堆顆粒越豐盈！
      addGranuleAt(x + (rng() - 0.5) * 26, 0);
      if (rng() < 0.72) addGranuleAt(x + (rng() - 0.5) * 32, 1);
      if (rng() < 0.58) addGranuleAt(x + (rng() - 0.5) * 24, 2);
      if (sparkles.length < MAX_SPARKLES && rng() < 0.08) {
        sparkles.push({
          x: clamp(x, 30, W - 30),
          depthRatio: 0.15 + rng() * 0.45,
          phase: rng() * Math.PI * 2,
          speed: 1.8 + rng() * 1.6,
          size: 4.5 + rng() * 3.5,
        });
      }
    };

    const getAverageFill = () => {
      let sum = 0;
      for (let i = 0; i < COLS; i++) {
        sum += curFront[i] / maxFront[i];
      }
      return clamp(sum / COLS, 0, 1);
    };

    const traceDriftPath = (arr) => {
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, H - arr[0]);
      for (let i = 1; i < COLS; i++) {
        const x0 = (i - 1) * STEP_X;
        const y0 = H - arr[i - 1];
        const x1 = i * STEP_X;
        const y1 = H - arr[i];
        ctx.quadraticCurveTo(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
      }
      ctx.lineTo(W, H - arr[COLS - 1]);
      ctx.lineTo(W, H);
      ctx.closePath();
    };

    const drawZone = (isLeft, clockSec) => {
      ctx.save();
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(0, 0);
        ctx.lineTo(slashTopX, 0);
        ctx.lineTo(slashBotX, H);
        ctx.lineTo(0, H);
      } else {
        ctx.moveTo(slashTopX, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, H);
        ctx.lineTo(slashBotX, H);
      }
      ctx.closePath();
      ctx.clip();

      // 1) 空中飄落雪花
      const flakeCol = isLeft ? '#FFFFFF' : BRAND_BLUE;
      const opFactor = isLeft ? 1.0 : 0.44;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (isLeft && f.x > slashTopX + 40) continue;
        if (!isLeft && f.x < slashBotX - 40) continue;
        const op = f.opacity * opFactor;
        if (f.isCrystal) {
          drawSixPointFlake(ctx, f.x, f.y, f.size, f.rot, flakeCol, op);
        } else {
          ctx.globalAlpha = op;
          ctx.fillStyle = flakeCol;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2) 後層柔霧雪丘
      ctx.globalAlpha = 1;
      traceDriftPath(curBack);
      ctx.fillStyle = isLeft ? 'rgba(255, 255, 255, 0.34)' : 'rgba(29, 32, 136, 0.08)';
      ctx.fill();

      // 3) 前層主雪丘漸層基底
      traceDriftPath(curFront);
      const grad = ctx.createLinearGradient(0, H - 100, 0, H);
      if (isLeft) {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.65, '#F1F5FB');
        grad.addColorStop(1, '#DCE6F5');
      } else {
        grad.addColorStop(0, '#E8F0FC');
        grad.addColorStop(0.55, '#D2E0F7');
        grad.addColorStop(1, '#BDD0F0');
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // 4) 四層粉雪顆粒感：表緣蓬鬆粉雪粒 ＋ 剛落地浮空微雪粒 ＋ 內部微霜顆粒
      for (let i = 0; i < granules.length; i++) {
        const g = granules[i];
        if (isLeft && g.x > slashTopX + 16) continue;
        if (!isLeft && g.x < slashBotX - 16) continue;
        const surfY = H - sampleHeight(curFront, g.x);
        const gy = g.kind === 2 ? Math.min(H - 2, surfY + g.dy) : surfY + g.dy;
        if (g.kind === 2 && gy <= surfY + 2) continue;

        if (isLeft) {
          ctx.fillStyle = g.kind === 2 && g.tint > 0.35 ? '#C7D8F2' : '#FFFFFF';
          ctx.globalAlpha = g.op;
        } else {
          if (g.kind === 1) {
            ctx.fillStyle = g.tint > 0.5 ? '#8BA8DB' : '#A8C1EC';
            ctx.globalAlpha = g.op * 0.78;
          } else if (g.kind === 2) {
            ctx.fillStyle = g.tint > 0.35 ? '#9FBBE8' : '#FFFFFF';
            ctx.globalAlpha = g.op * 0.74;
          } else {
            ctx.fillStyle = g.tint < 0.34 ? '#FFFFFF' : g.tint < 0.68 ? '#D4E4FA' : '#B8D0F4';
            ctx.globalAlpha = g.op;
          }
        }
        ctx.beginPath();
        ctx.arc(g.x, gy, g.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5) 雪坡表面輕柔閃爍之冰晶微星芒
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        if (isLeft && sp.x > slashTopX) continue;
        if (!isLeft && sp.x < slashBotX) continue;
        const hHere = sampleHeight(curFront, sp.x);
        const sy = H - hHere * (1 - sp.depthRatio);
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(clockSec * sp.speed + sp.phase));
        const r = sp.size * (0.7 + 0.4 * tw);
        ctx.globalAlpha = tw * (isLeft ? 0.95 : 0.85);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(sp.x, sy - r);
        ctx.lineTo(sp.x + r * 0.24, sy - r * 0.24);
        ctx.lineTo(sp.x + r, sy);
        ctx.lineTo(sp.x + r * 0.24, sy + r * 0.24);
        ctx.lineTo(sp.x, sy + r);
        ctx.lineTo(sp.x - r * 0.24, sy + r * 0.24);
        ctx.lineTo(sp.x - r, sy);
        ctx.lineTo(sp.x - r * 0.24, sy - r * 0.24);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    };

    let elapsedSec = 0;
    let lastReportSec = -1;

    const stepPhysics = (dt) => {
      elapsedSec += dt;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.fallSpeed * dt;
        f.x += Math.sin(elapsedSec * f.swayFreq + f.phase) * f.swayAmp * dt * 0.65;
        if (f.x < -20) f.x += W + 40;
        if (f.x > W + 20) f.x -= W + 40;
        f.rot += f.rotSpeed * dt;

        const surfY = H - sampleHeight(curFront, f.x);
        if (f.y >= surfY) {
          depositAt(f.x, f.isCrystal ? 1.25 : 0.85);
          f.y = -18 - rng() * 60;
          f.x = rng() * W;
        }
      }
      if (elapsedSec - lastReportSec >= 0.25) {
        lastReportSec = elapsedSec;
        progressCbRef.current?.(getAverageFill());
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, W, H);
      drawZone(true, elapsedSec);
      drawZone(false, elapsedSec);
    };

    // 註冊快速預演鉤子（僅供自動化驗收截圖模擬待機累積秒數）
    window.__fastForwardSnow = (simSec) => {
      const steps = Math.min(2400, Math.max(1, Math.round(simSec * 30)));
      for (let s = 0; s < steps; s++) {
        stepPhysics(1 / 30);
      }
      progressCbRef.current?.(getAverageFill());
      render();
    };

    progressCbRef.current?.(getAverageFill());
    render();

    if (isSleeping || freeze) {
      return () => {
        delete window.__fastForwardSnow;
      };
    }

    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      stepPhysics(dt);
      render();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      delete window.__fastForwardSnow;
    };
  }, [slashTopX, slashBotX, isSleeping, freeze, resetSeed]);

  return (
    <canvas
      ref={canvasRef}
      width={1920}
      height={1080}
      style={{
        position: 'absolute',
        inset: 0,
        width: '1920px',
        height: '1080px',
        pointerEvents: 'none',
        zIndex: 4,
      }}
    />
  );
}

// 預先生成雙主角卡片小雪帽表緣之確定性粉雪微粒（零重算負擔）
const CARD_SNOW_DOTS_LEFT = (() => {
  const r = createSeededRng(202601);
  return Array.from({ length: 68 }, (_, i) => ({
    id: i,
    x: 14 + r() * 632,
    y: 4 + r() * 20,
    rad: 1.4 + r() * 2.3,
    op: 0.6 + r() * 0.38,
    threshold: r() * 0.85,
  }));
})();

const CARD_SNOW_DOTS_RIGHT = (() => {
  const r = createSeededRng(202602);
  return Array.from({ length: 68 }, (_, i) => ({
    id: i,
    x: 14 + r() * 628,
    y: 4 + r() * 19,
    rad: 1.3 + r() * 2.1,
    op: 0.58 + r() * 0.36,
    blue: i % 2 === 1,
    threshold: r() * 0.85,
  }));
})();

/**
 * 【全新開場待機主視覺幕（0.00s ~ 3.00s）】：「聖誕活動即將開始」
 * - 升級 72 顆遠近景深六角冰晶飄雪 ＋ 底部雙區自適應粉雪顆粒感動態物理積雪
 * - 左側深藍「即將開始」襯塊與右側「AVer 懸浮名牌塊」上緣同步累積療癒粉雪小雪帽
 * - 抗全螢幕掉層架構：左側品牌紅採純 CSS clip-path 獨立底塊，建築座標線／空心 2026／斜切雙線抽為純靜態 SVG，
 *   斜線流光點與呼吸星芒改以純 CSS @keyframes 驅動（徹底消除 60fps React 重繪引發之 Chromium 跨 iframe SVG 蒸發 Bug！）
 */
const STANDBY_CSS_ANIM = `
@keyframes averStandbyRunner {
  0%   { transform: translate3d(1130px, 0px, 0); }
  100% { transform: translate3d(985px, 1080px, 0); }
}
@keyframes averStandbyStarA {
  0%, 100% { transform: scale(0.92); opacity: 0.76; }
  50%      { transform: scale(1.06); opacity: 1; }
}
@keyframes averStandbyStarB {
  0%, 100% { transform: scale(1.04); opacity: 0.95; }
  50%      { transform: scale(0.92); opacity: 0.65; }
}
@keyframes averStandbyDotPulse {
  0%, 100% { transform: scale(0.88); }
  50%      { transform: scale(1.10); }
}
`;

function SceneStandbyOpening({ t, isSleeping = false, snowResetSeed = 0 }) {
  const [snowFill, setSnowFill] = useState(0.2);

  // 斜切建築分割座標：左側大片品牌重點紅主舞台 (0..1130 -> 0..985)，右側羊絨冷白精品留白區
  const slashTopX = 1130;
  const slashBotX = 985;

  // 2.42s ~ 3.00s：由右側俐落橫掃轉入純淨羊絨白畫布，無縫銜接 3.00s 的 AVer 標誌外框跑線
  const wipeToLogo = easeInOutQuart(prog(t, 2.42, 0.58));

  // 卡片小雪帽隨底部積雪進度（0.2 -> 1.0）自然慢慢堆厚成形
  const capGrow = clamp((snowFill - 0.16) / 0.82, 0.14, 1);

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F5F4F0', overflow: 'hidden' }}>
      <style>{STANDBY_CSS_ANIM}</style>

      {/* 圖層 1（純 CSS 防掉層底塊）：左側大片品牌重點紅斜切主舞台，絕不依賴動態 SVG，進出全螢幕 100% 永不消失 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: BRAND_RED,
          clipPath: `polygon(0 0, ${slashTopX}px 0, ${slashBotX}px 1080px, 0 1080px)`,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* 圖層 2（純靜態零重繪 SVG）：建築座標細線、右上空心 2026 與對角藍紅雙斜線 */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }}
      >
        {/* 右側羊絨白留白區：精密建築座標細線 */}
        <line x1="1060" y1="295" x2="1920" y2="295" stroke="rgba(29,32,136,0.14)" strokeWidth="1.5" />
        <line x1="1495" y1="0" x2="1495" y2="1080" stroke="rgba(29,32,136,0.10)" strokeWidth="1.5" />
        <line x1="1010" y1="885" x2="1920" y2="885" stroke="rgba(29,32,136,0.14)" strokeWidth="1.5" />

        {/* 右上零交叉純淨空心描邊巨型年份 2026（paintOrder stroke fill 徹底消除字體內部交錯線） */}
        <text
          x="1842"
          y="238"
          textAnchor="end"
          fill="#F5F4F0"
          stroke="rgba(20, 24, 64, 0.36)"
          strokeWidth="8.2"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          style={{ fontFamily: 'Inter, sans-serif', fontSize: '205px', fontWeight: 900, letterSpacing: '0.02em' }}
        >
          2026
        </text>

        {/* 左側紅區底部極細裝飾水平線 */}
        <line x1="96" y1="920" x2="885" y2="920" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />

        {/* 與斜切邊 100% 共點貼合的品牌深藍主斜線 + 平行重點紅副斜線 */}
        <line x1={slashTopX} y1="0" x2={slashBotX} y2="1080" stroke={BRAND_BLUE} strokeWidth="4" />
        <line x1={slashTopX + 18} y1="0" x2={slashBotX + 18} y2="1080" stroke={BRAND_RED} strokeWidth="2" />
      </svg>

      {/* 圖層 3（純 CSS 輕量 GPU 動態點綴）：斜線流光白點與兩顆呼吸八角星芒，完全與底層靜態圖分離 */}
      <div
        style={{
          position: 'absolute',
          left: '-8px',
          top: '-8px',
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          background: '#FFFFFF',
          border: `3px solid ${BRAND_BLUE}`,
          boxSizing: 'border-box',
          pointerEvents: 'none',
          zIndex: 3,
          animation: isSleeping ? 'none' : 'averStandbyRunner 2.86s linear infinite',
        }}
      />
      <svg
        width="56"
        height="56"
        viewBox="-28 -28 56 56"
        style={{
          position: 'absolute',
          left: '907px',
          top: '200px',
          pointerEvents: 'none',
          zIndex: 3,
          animation: isSleeping ? 'none' : 'averStandbyStarA 3.14s ease-in-out infinite',
        }}
      >
        <path d="M 0 -26 L 5 -5 L 26 0 L 5 5 L 0 26 L -5 5 L -26 0 L -5 -5 Z" fill="#FFFFFF" />
      </svg>
      <svg
        width="40"
        height="40"
        viewBox="-20 -20 40 40"
        style={{
          position: 'absolute',
          left: '1790px',
          top: '335px',
          pointerEvents: 'none',
          zIndex: 3,
          animation: isSleeping ? 'none' : 'averStandbyStarB 3.14s ease-in-out infinite',
        }}
      >
        <path d="M 0 -18 L 4 -4 L 18 0 L 4 4 L 0 18 L -4 4 L -18 0 L -4 -4 Z" fill={BRAND_RED} />
      </svg>

      {/* 60fps 粉雪顆粒感 × 物理落雪累積高度場 Canvas 層 */}
      <StandbySnowAccumulationCanvas
        slashTopX={slashTopX}
        slashBotX={slashBotX}
        isSleeping={isSleeping}
        freeze={t > 0.1}
        resetSeed={snowResetSeed}
        onProgressChange={setSnowFill}
      />

      {/* 左側主舞台核心標語區 */}
      <div
        style={{
          position: 'absolute',
          left: '96px',
          top: '198px',
          zIndex: 5,
        }}
      >
        {/* 頂部活動眉標 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
            marginBottom: '42px',
          }}
        >
          <span style={{ width: '54px', height: '3px', background: '#FFFFFF', display: 'inline-block' }} />
          <span
            style={{
              fontSize: '30px',
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: '0.24em',
            }}
          >
            2026 AVer 耶誕活動
          </span>
        </div>

        {/* 主 Slogan 第一行：聖誕活動 */}
        <div
          style={{
            fontSize: '142px',
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.08,
            letterSpacing: '0.08em',
            textShadow: '0 18px 44px rgba(120, 0, 10, 0.24)',
          }}
        >
          聖誕活動
        </div>

        {/* 主 Slogan 第二行：即將開始（品牌深藍立體襯塊 ＋ 上緣隨時間長厚之粉雪小雪帽） */}
        <div
          style={{
            position: 'relative',
            marginTop: '26px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '26px',
            background: BRAND_BLUE,
            color: '#FFFFFF',
            padding: '16px 48px 22px 44px',
            boxShadow: '0 24px 56px rgba(20, 24, 64, 0.38)',
          }}
        >
          <svg
            viewBox="0 0 660 44"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              left: '-4px',
              top: '-24px',
              width: 'calc(100% + 8px)',
              height: '44px',
              overflow: 'visible',
              pointerEvents: 'none',
              transformOrigin: '50% 60%',
              transform: `scaleY(${capGrow.toFixed(3)})`,
              opacity: clamp((capGrow - 0.08) * 1.35, 0, 1),
              transition: 'transform 0.35s ease-out, opacity 0.35s ease-out',
            }}
          >
            <path
              d="M 8,24 C 36,6 96,4 162,11 C 228,17 290,2 374,8 C 455,14 522,3 590,11 C 625,15 648,18 654,24 C 656,31 644,33 632,29 C 608,22 572,34 532,27 C 482,19 440,35 380,26 C 320,18 265,33 200,26 C 140,19 88,34 40,28 C 20,26 5,30 8,24 Z"
              fill="#FFFFFF"
              style={{ filter: 'drop-shadow(0 3px 5px rgba(17, 21, 66, 0.22))' }}
            />
            {CARD_SNOW_DOTS_LEFT.map((d) =>
              capGrow >= d.threshold ? (
                <circle key={d.id} cx={d.x} cy={d.y} r={d.rad} fill="#FFFFFF" opacity={d.op} />
              ) : null
            )}
          </svg>
          <span
            style={{
              fontSize: '132px',
              fontWeight: 900,
              lineHeight: 1.06,
              letterSpacing: '0.08em',
            }}
          >
            即將開始
          </span>
          <span
            style={{
              width: '18px',
              height: '18px',
              background: BRAND_RED,
              display: 'inline-block',
              animation: isSleeping ? 'none' : 'averStandbyDotPulse 3.14s ease-in-out infinite',
            }}
          />
        </div>

        {/* 底部溫馨副標語（加大字級確保會場後排觀眾一眼清晰閱讀） */}
        <div
          style={{
            marginTop: '58px',
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            color: '#FFFFFF',
            fontSize: '38px',
            fontWeight: 800,
            letterSpacing: '0.1em',
            textShadow: '0 4px 16px rgba(100, 0, 10, 0.25)',
          }}
        >
          <span
            style={{
              background: '#FFFFFF',
              color: BRAND_RED,
              padding: '8px 20px',
              fontSize: '26px',
              fontWeight: 900,
              letterSpacing: '0.14em',
              flexShrink: 0,
              boxShadow: '0 8px 20px rgba(90, 0, 10, 0.2)',
            }}
          >
            歲末歡聚
          </span>
          <span>感恩同行・共度溫暖耶誕時光</span>
        </div>
      </div>

      {/* 右側精品留白舞台：原廠標準藍紅 AVer 標誌懸浮名牌塊 ＋ 上緣冰晶粉雪小雪帽 */}
      <div
        style={{
          position: 'absolute',
          right: '84px',
          top: '435px',
          width: '650px',
          height: '330px',
          background: '#FFFFFF',
          boxShadow: '0 32px 84px rgba(29,32,136,0.10)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '30px',
          zIndex: 5,
        }}
      >
        <svg
          viewBox="0 0 658 40"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            left: '-4px',
            top: '-22px',
            width: '658px',
            height: '40px',
            overflow: 'visible',
            pointerEvents: 'none',
            transformOrigin: '50% 60%',
            transform: `scaleY(${capGrow.toFixed(3)})`,
            opacity: clamp((capGrow - 0.08) * 1.35, 0, 1),
            transition: 'transform 0.35s ease-out, opacity 0.35s ease-out',
          }}
        >
          <path
            d="M 8,22 C 55,6 135,5 215,12 C 300,18 375,2 465,10 C 545,16 610,6 648,20 C 654,28 638,31 620,26 C 578,19 525,31 460,25 C 390,18 320,32 245,25 C 165,18 95,32 32,26 C 14,25 3,28 8,22 Z"
            fill="#E6EFFC"
            stroke="#C5D8F6"
            strokeWidth="1.5"
            style={{ filter: 'drop-shadow(0 4px 8px rgba(29, 32, 136, 0.12))' }}
          />
          {CARD_SNOW_DOTS_RIGHT.map((d) =>
            capGrow >= d.threshold ? (
              <circle
                key={d.id}
                cx={d.x}
                cy={d.y}
                r={d.rad}
                fill={d.blue ? '#B8D0F5' : '#FFFFFF'}
                opacity={d.op}
              />
            ) : null
          )}
        </svg>
        {/* 左側品牌深藍立體飾邊 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '10px',
            background: BRAND_BLUE,
          }}
        />
        {/* 右上角重點紅精緻角標 */}
        <div
          style={{
            position: 'absolute',
            right: '24px',
            top: '22px',
            width: '12px',
            height: '12px',
            background: BRAND_RED,
          }}
        />

        <OfficialAverLogo fillAlpha={1} width={375} />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
            fontSize: '26px',
            fontWeight: 800,
            color: BRAND_BLUE,
            letterSpacing: '0.24em',
          }}
        >
          <span style={{ width: '36px', height: '2.5px', background: BRAND_RED, display: 'inline-block' }} />
          聖誕節特別企劃
          <span style={{ width: '36px', height: '2.5px', background: BRAND_RED, display: 'inline-block' }} />
        </div>
      </div>

      {/* 右下角入座提示標記（大幅加大字級確保會場後排清晰可見，並位於雪丘上方 zIndex: 6 零遮字） */}
      <div
        style={{
          position: 'absolute',
          right: '74px',
          bottom: '64px',
          zIndex: 6,
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          color: BRAND_BLUE,
          fontSize: '30px',
          fontWeight: 800,
          letterSpacing: '0.14em',
          opacity: 0.96,
        }}
      >
        <span style={{ width: '14px', height: '14px', background: BRAND_RED, display: 'inline-block', flexShrink: 0 }} />
        請入座準備・精彩活動即將揭幕
      </div>

      {/* 2.42s ~ 3.00s 俐落橫掃轉入 AVer 標誌外框跑線幕 */}
      {wipeToLogo > 0 && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: `${wipeToLogo * 1920 + 18}px`,
              width: '8px',
              background: BRAND_BLUE,
              zIndex: 24,
              opacity: wipeToLogo > 0.01 && wipeToLogo < 0.99 ? 1 : 0,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: `${wipeToLogo * 1920}px`,
              width: '18px',
              background: BRAND_RED,
              zIndex: 25,
              opacity: wipeToLogo > 0.01 && wipeToLogo < 0.99 ? 1 : 0,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              width: `${wipeToLogo * 1940}px`,
              background: '#F4F3EF',
              zIndex: 22,
            }}
          />
        </>
      )}
    </div>
  );
}

/**
 * 標誌跑線幕（3.00s ~ 5.22s，內部相對時間 t: 0.00s ~ 2.22s）：
 * 緊貼 A-V-e-r 每個字母幾何斜角與圓弧的「銳利文字外框線」從左端順時針一氣呵成跑到尾
 */
function Scene00LogoIntro({ t, isStandbyFrame = false }) {
  const plateReveal = isStandbyFrame ? 1 : easeOutExpo(prog(t, 0.02, 0.48));
  const logoAlpha = isStandbyFrame ? 1 : easeOutCubic(prog(t, 0.14, 0.38));
  const traceP = isStandbyFrame ? 0 : easeInOutQuart(prog(t, 0.48, 1.26));
  const wipeIn = isStandbyFrame ? 0 : easeInOutQuart(prog(t, 1.76, 0.46));
  const axisGrow = isStandbyFrame ? 1 : easeOutExpo(prog(t, 0.08, 0.72));

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F4F3EF', overflow: 'hidden' }}>
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <line x1="510" y1="0" x2="510" y2={1080 * axisGrow} stroke="rgba(29,32,136,0.14)" strokeWidth="1.5" />
        <line x1="0" y1="540" x2={1920 * axisGrow} y2="540" stroke="rgba(29,32,136,0.14)" strokeWidth="1.5" />
      </svg>

      <div
        style={{
          position: 'absolute',
          left: '88px',
          top: '62px',
          fontSize: '16px',
          fontWeight: 700,
          letterSpacing: '0.26em',
          color: BRAND_BLUE,
          opacity: logoAlpha,
        }}
      >
        2026 AVer 耶誕活動
      </div>

      <div
        style={{
          position: 'absolute',
          left: '510px',
          top: '320px',
          width: '900px',
          height: '440px',
          background: '#FFFFFF',
          boxShadow: '0 32px 90px rgba(29,32,136,0.08)',
          clipPath: `inset(0 ${(1 - plateReveal) * 100}% 0 0)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '10px',
            background: BRAND_BLUE,
          }}
        />

        <OfficialAverLogo
          fillAlpha={logoAlpha}
          width={620}
          showLetterOutline={t >= 0.48}
          outlineProgress={traceP}
        />
      </div>

      {t >= 1.72 && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: `${wipeIn * 1920 + 22}px`,
              width: '2px',
              background: BRAND_BLUE,
              opacity: wipeIn > 0.02 && wipeIn < 0.98 ? 1 : 0,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              width: `${wipeIn * 1940}px`,
              background: BRAND_RED,
              zIndex: 20,
            }}
          />
        </>
      )}
    </div>
  );
}

/**
 * 第一幕（5.22s ~ 8.50s，內部相對時間 t: 2.22s ~ 5.50s）：高低錯位六人時尚膠片帶 × 品牌藍字塊
 */
function Scene01StaggeredIntro({ t, executives }) {
  const shrinkP = easeOutExpo(prog(t, 2.22, 0.58));
  const slabW = 1920 - shrinkP * (1920 - 512);
  const slabH = 1080 - shrinkP * (1080 - 790);

  const lineP = easeOutExpo(prog(t, 2.45, 0.55));
  const title1P = easeOutExpo(prog(t, 2.55, 0.52));
  const title2P = easeOutExpo(prog(t, 2.72, 0.54));
  const brandP = easeOutExpo(prog(t, 2.9, 0.5));
  const exitWipe = easeInOutQuart(prog(t, 4.95, 0.55));

  const stripConfigs = [
    { w: 218, h: 790, top: 96, delay: 2.52, fromBottom: true },
    { w: 206, h: 700, top: 215, delay: 2.72, fromBottom: false },
    { w: 214, h: 780, top: 52, delay: 2.92, fromBottom: true },
    { w: 206, h: 690, top: 255, delay: 3.12, fromBottom: false },
    { w: 210, h: 760, top: 105, delay: 3.32, fromBottom: true },
    { w: 210, h: 715, top: 190, delay: 3.52, fromBottom: false },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F4F3EF', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '552px',
          right: '30px',
          top: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'flex-start',
          gap: '14px',
          zIndex: 2,
        }}
      >
        {executives.map((ex, i) => {
          const cfg = stripConfigs[i];
          const sp = easeOutExpo(prog(t, cfg.delay, 0.56));
          const clip = cfg.fromBottom
            ? `inset(${(1 - sp) * 100}% 0 0 0)`
            : `inset(0 0 ${(1 - sp) * 100}% 0)`;
          const imgScale = 1.06 - 0.06 * easeOutCubic(prog(t, cfg.delay, 1.3));

          return (
            <div
              key={ex.id}
              style={{
                position: 'relative',
                width: `${cfg.w}px`,
                height: `${cfg.h}px`,
                marginTop: `${cfg.top}px`,
                background: '#E8E6E1',
                overflow: 'hidden',
                clipPath: clip,
                boxShadow: '0 22px 50px rgba(29,32,136,0.10)',
              }}
            >
              <img
                src={ex.photo}
                alt={ex.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: ex.stripPos || 'center 16%',
                  transform: `scale(${imgScale})`,
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  boxShadow: `inset 0 0 0 2px ${BRAND_BLUE}`,
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: '12px',
                  bottom: '12px',
                  background: BRAND_BLUE,
                  color: '#FFFFFF',
                  padding: '4px 10px',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '15px',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                }}
              >
                {ex.id}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: `${slabW}px`,
          height: `${slabH}px`,
          background: BRAND_RED,
          zIndex: 3,
        }}
      />

      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}
      >
        <line x1="532" y1="0" x2="532" y2={1080 * lineP} stroke={BRAND_BLUE} strokeWidth="2" />
        <line x1="0" y1="790" x2={532 * lineP} y2="790" stroke={BRAND_BLUE} strokeWidth="2" />
      </svg>

      <div style={{ position: 'absolute', left: '54px', top: '215px', zIndex: 6 }}>
        <div
          style={{
            fontSize: '19px',
            fontWeight: 700,
            color: '#FFFFFF',
            letterSpacing: '0.24em',
            marginBottom: '26px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            opacity: title1P,
            transform: `translateY(${(1 - title1P) * 20}px)`,
          }}
        >
          <span style={{ width: '36px', height: '2px', background: '#FFFFFF', display: 'inline-block' }} />
          2026 AVer 耶誕活動
        </div>

        <div style={{ overflow: 'hidden' }}>
          <div
            style={{
              fontSize: '92px',
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1.14,
              letterSpacing: '0.04em',
              transform: `translateY(${(1 - title1P) * 105}%)`,
            }}
          >
            給每一位
          </div>
        </div>

        <div
          style={{
            marginTop: '20px',
            display: 'inline-block',
            background: BRAND_BLUE,
            color: '#FFFFFF',
            padding: '12px 28px 16px 26px',
            fontSize: '74px',
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: '0.04em',
            clipPath: `inset(0 ${(1 - title2P) * 100}% 0 0)`,
            boxShadow: '0 16px 36px rgba(29,32,136,0.28)',
          }}
        >
          AVer 夥伴
        </div>
      </div>

      {/* 左下米白專屬精品聖誕節裝飾物群（純向量高訂聖誕樹、紅藍禮盒、垂掛金鈴冬青與聖誕吊球） */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: '790px',
          width: '532px',
          height: '290px',
          zIndex: 6,
          pointerEvents: 'none',
          opacity: brandP,
          transform: `translateY(${(1 - brandP) * 14}px)`,
        }}
      >
        <svg
          width="532"
          height="290"
          viewBox="0 0 532 290"
          shapeRendering="geometricPrecision"
          style={{ display: 'block', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="s1TreeGradA" x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#267252" />
              <stop offset="55%" stopColor="#164E37" />
              <stop offset="100%" stopColor="#0C3122" />
            </linearGradient>
            <linearGradient id="s1TreeGradB" x1="25%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#2E8560" />
              <stop offset="60%" stopColor="#1B5D42" />
              <stop offset="100%" stopColor="#103B2A" />
            </linearGradient>
            <linearGradient id="s1GoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF5C4" />
              <stop offset="48%" stopColor="#E5B94E" />
              <stop offset="100%" stopColor="#A67418" />
            </linearGradient>
            <radialGradient id="s1RedOrb" cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FF7A85" />
              <stop offset="45%" stopColor="#E60012" />
              <stop offset="100%" stopColor="#8A0510" />
            </radialGradient>
            <radialGradient id="s1GoldOrb" cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFF9D6" />
              <stop offset="48%" stopColor="#E8BD55" />
              <stop offset="100%" stopColor="#9C6B14" />
            </radialGradient>
            <radialGradient id="s1GroundShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#141840" stopOpacity="0.18" />
              <stop offset="65%" stopColor="#141840" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#141840" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 柔和落地陰影 */}
          <ellipse cx="238" cy="248" rx="196" ry="18" fill="url(#s1GroundShadow)" />

          {/* 頂部垂掛 1（左）：細金線 ＋ 流光金立體聖誕吊球 */}
          <g transform={`rotate(${(Math.sin(t * 2.4) * 2.2).toFixed(2)}, 56, 0)`}>
            <line x1="56" y1="0" x2="56" y2="54" stroke="#C99A36" strokeWidth="2" />
            <rect x="49" y="52" width="14" height="7" rx="2" fill="url(#s1GoldGrad)" />
            <circle cx="56" cy="76" r="19" fill="url(#s1GoldOrb)" />
            <path d="M 42 74 Q 56 84 70 74" fill="none" stroke="#FFF6CE" strokeWidth="2" opacity="0.85" />
            <circle cx="50" cy="69" r="3.5" fill="#FFFFFF" opacity="0.65" />
          </g>

          {/* 頂部垂掛 2（中右）：聖誕冬青葉 × 紅果實 × 紅絲絨蝴蝶結 × 雙金鈴鐺 */}
          <g transform={`rotate(${(Math.sin(t * 2.1 + 1.1) * 1.8).toFixed(2)}, 338, 0)`}>
            <line x1="338" y1="0" x2="338" y2="48" stroke="#C99A36" strokeWidth="2.2" />
            {/* 冬青葉 */}
            <path d="M 338 50 C 316 32 292 38 286 56 C 304 60 322 58 338 52 Z" fill="#17543B" />
            <path d="M 338 50 C 360 32 384 38 390 56 C 372 60 354 58 338 52 Z" fill="#1E6A4B" />
            <path d="M 336 52 L 300 49 M 340 52 L 376 49" stroke="#5AA382" strokeWidth="1.2" opacity="0.7" />
            {/* 雙金鈴鐺 */}
            <g transform="translate(324, 68) rotate(16)">
              <path d="M -13 20 C -13 4 -8 -8 0 -8 C 8 -8 13 4 13 20 L 18 27 C 9 31 -9 31 -18 27 Z" fill="url(#s1GoldGrad)" stroke="#8B5E12" strokeWidth="1.6" />
              <circle cx="0" cy="29" r="4.8" fill="#F6D06B" stroke="#8B5E12" strokeWidth="1.4" />
            </g>
            <g transform="translate(352, 68) rotate(-16)">
              <path d="M -13 20 C -13 4 -8 -8 0 -8 C 8 -8 13 4 13 20 L 18 27 C 9 31 -9 31 -18 27 Z" fill="url(#s1GoldGrad)" stroke="#8B5E12" strokeWidth="1.6" />
              <circle cx="0" cy="29" r="4.8" fill="#F6D06B" stroke="#8B5E12" strokeWidth="1.4" />
            </g>
            {/* 品牌重點紅蝴蝶結 */}
            <path d="M 336 56 L 312 72 L 320 77 L 316 85 L 337 64 Z" fill={BRAND_RED} />
            <path d="M 340 56 L 364 72 L 356 77 L 360 85 L 339 64 Z" fill={BRAND_RED} />
            <path d="M 336 52 C 322 36 300 39 304 54 C 307 64 324 63 336 56 Z" fill={BRAND_RED} stroke="#9B0612" strokeWidth="1.4" />
            <path d="M 340 52 C 354 36 376 39 372 54 C 369 64 352 63 340 56 Z" fill={BRAND_RED} stroke="#9B0612" strokeWidth="1.4" />
            <circle cx="338" cy="54" r="6" fill="#C40010" stroke="#9B0612" strokeWidth="1.4" />
            {/* 冬青紅果實 */}
            <circle cx="328" cy="44" r="3.6" fill="#FF384A" />
            <circle cx="348" cy="44" r="3.6" fill="#FF384A" />
            <circle cx="338" cy="40" r="3.8" fill={BRAND_RED} />
          </g>

          {/* 頂部垂掛 3（右）：品牌重點紅立體雪花聖誕吊球 */}
          <g transform={`rotate(${(Math.sin(t * 2.5 + 2.3) * 2.4).toFixed(2)}, 454, 0)`}>
            <line x1="454" y1="0" x2="454" y2="74" stroke="#C99A36" strokeWidth="2" />
            <rect x="446" y="72" width="16" height="8" rx="2.5" fill="url(#s1GoldGrad)" />
            <circle cx="454" cy="102" r="24" fill="url(#s1RedOrb)" />
            {/* 球面精緻金色冰晶雪花 */}
            <g stroke="#FFF4C6" strokeWidth="1.8" strokeLinecap="round" opacity="0.92">
              <line x1="454" y1="90" x2="454" y2="114" />
              <line x1="442" y1="102" x2="466" y2="102" />
              <line x1="446" y1="94" x2="462" y2="110" />
              <line x1="462" y1="94" x2="446" y2="110" />
            </g>
            <circle cx="454" cy="102" r="3" fill="#FFF4C6" />
            <circle cx="446" cy="92" r="4" fill="#FFFFFF" opacity="0.52" />
          </g>

          {/* 主角 1（左）：高訂四層立體松林深綠聖誕樹 */}
          <g transform="translate(136, 246)">
            {/* 胡桃木樹幹 */}
            <path d="M -13 -34 L 13 -34 L 17 0 Q 0 5 -17 0 Z" fill="#683D1F" />
            {/* 四層松葉 */}
            <path d="M 0 -132 Q -46 -84 -92 -30 Q -50 -20 0 -24 Q 50 -20 92 -30 Q 46 -84 0 -132 Z" fill="url(#s1TreeGradA)" />
            <path d="M 0 -158 Q -38 -114 -76 -68 Q -40 -58 0 -62 Q 40 -58 76 -68 Q 38 -114 0 -158 Z" fill="url(#s1TreeGradB)" />
            <path d="M 0 -180 Q -29 -142 -58 -104 Q -30 -96 0 -99 Q 30 -96 58 -104 Q 29 -142 0 -180 Z" fill="url(#s1TreeGradA)" />
            <path d="M 0 -198 Q -18 -168 -36 -138 Q -18 -132 0 -134 Q 18 -132 36 -138 Q 18 -168 0 -198 Z" fill="url(#s1TreeGradB)" />
            {/* 繞樹香檳金燈串 */}
            <path d="M -26 -142 Q 0 -128 30 -140" fill="none" stroke="#F7DE8A" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
            <path d="M -48 -108 Q 2 -88 52 -106" fill="none" stroke="#F7DE8A" strokeWidth="2.6" strokeLinecap="round" opacity="0.92" />
            <path d="M -68 -70 Q 0 -46 70 -68" fill="none" stroke="#F7DE8A" strokeWidth="2.8" strokeLinecap="round" opacity="0.92" />
            {/* 樹上紅金彩球 */}
            <circle cx="-14" cy="-152" r="5" fill={BRAND_RED} />
            <circle cx="16" cy="-144" r="4.5" fill="#F7DE8A" />
            <circle cx="-28" cy="-114" r="5.5" fill="#F7DE8A" />
            <circle cx="12" cy="-106" r="6" fill={BRAND_RED} />
            <circle cx="38" cy="-112" r="5" fill="#FFFFFF" opacity="0.92" />
            <circle cx="-46" cy="-74" r="6.5" fill={BRAND_RED} />
            <circle cx="-6" cy="-66" r="6" fill="#F7DE8A" />
            <circle cx="34" cy="-76" r="6" fill={BRAND_RED} />
            <circle cx="-58" cy="-38" r="6.5" fill="#F7DE8A" />
            <circle cx="-18" cy="-40" r="6.5" fill={BRAND_RED} />
            <circle cx="24" cy="-38" r="6" fill="#F7DE8A" />
            <circle cx="60" cy="-42" r="6.5" fill={BRAND_RED} />
            {/* 樹頂燦爛大金星 */}
            <polygon
              points="0,-220 5,-206 20,-206 8,-197 13,-183 0,-192 -13,-183 -8,-197 -20,-206 -5,-206"
              fill="url(#s1GoldGrad)"
              stroke="#FFF6C9"
              strokeWidth="1.2"
            />
          </g>

          {/* 主角 2（中）：品牌重點紅 × 香檳金緞帶立體禮物盒 */}
          <g transform="translate(226, 174)">
            <rect x="0" y="16" width="84" height="58" rx="4" fill={BRAND_RED} />
            <rect x="-4" y="4" width="92" height="17" rx="3.5" fill="#F51828" />
            <rect x="0" y="21" width="84" height="4" fill="rgba(100,0,10,0.22)" />
            {/* 香檳金直橫緞帶 */}
            <rect x="35" y="4" width="14" height="70" fill="url(#s1GoldGrad)" />
            <rect x="0" y="38" width="84" height="12" fill="url(#s1GoldGrad)" />
            {/* 盒頂立體蝴蝶結 */}
            <path d="M 42 5 C 28 -14 10 -8 18 4 C 24 10 35 8 42 5 Z" fill="url(#s1GoldGrad)" />
            <path d="M 42 5 C 56 -14 74 -8 66 4 C 60 10 49 8 42 5 Z" fill="url(#s1GoldGrad)" />
            <circle cx="42" cy="5" r="5" fill="#FFF3B8" />
          </g>

          {/* 主角 3（中右）：品牌深藍 × 奶油白緞帶精緻小禮盒 */}
          <g transform="translate(318, 196)">
            <rect x="0" y="12" width="66" height="40" rx="3.5" fill={BRAND_BLUE} />
            <rect x="-3" y="3" width="72" height="13" rx="3" fill="#2A2FA6" />
            <rect x="27" y="3" width="12" height="49" fill="#FFFFFF" />
            <rect x="0" y="28" width="66" height="9" fill="#FFFFFF" />
            <path d="M 33 4 C 22 -11 10 -6 16 3 C 20 8 28 6 33 4 Z" fill="#F7DE8A" />
            <path d="M 33 4 C 44 -11 56 -6 50 3 C 46 8 38 6 33 4 Z" fill="#F7DE8A" />
            <circle cx="33" cy="4" r="4" fill="#E60012" />
          </g>

          {/* 主角 4（右前）：經典紅白斜紋聖誕拐杖糖 */}
          <g transform="translate(414, 214) rotate(18)">
            <path
              d="M 0 36 L 0 -18 C 0 -32 22 -32 22 -18"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 0 36 L 0 -18 C 0 -32 22 -32 22 -18"
              fill="none"
              stroke={BRAND_RED}
              strokeWidth="10"
              strokeDasharray="9 10"
              strokeLinecap="butt"
            />
            <path
              d="M 0 36 L 0 -18 C 0 -32 22 -32 22 -18"
              fill="none"
              stroke="rgba(29,32,136,0.16)"
              strokeWidth="12.5"
              strokeLinecap="round"
            />
          </g>

          {/* 散落點綴：四芒香檳金星芒與冬日雪花冰晶 */}
          <path d="M 244 82 L 247 93 L 258 96 L 247 99 L 244 110 L 241 99 L 230 96 L 241 93 Z" fill="#E2B857" />
          <path d="M 488 188 L 490 196 L 498 198 L 490 200 L 488 208 L 486 200 L 478 198 L 486 196 Z" fill={BRAND_RED} opacity="0.82" />
          <path d="M 48 164 L 50 170 L 56 172 L 50 174 L 48 180 L 46 174 L 40 172 L 46 170 Z" fill={BRAND_BLUE} opacity="0.45" />
          <circle cx="282" cy="126" r="3.5" fill="#E2B857" opacity="0.7" />
          <circle cx="404" cy="146" r="3" fill={BRAND_BLUE} opacity="0.32" />
          <circle cx="206" cy="54" r="3" fill={BRAND_RED} opacity="0.45" />
        </svg>
      </div>

      {exitWipe > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: `${exitWipe * 1940}px`,
            background: BRAND_RED,
            zIndex: 25,
          }}
        />
      )}
    </div>
  );
}

/**
 * 第二、三幕（8.50s ~ 41.50s，每位 5.50s）：六位主管個人祝福舞台
 */
function Scene02And03SingleExecutive({ localT, exec, index }) {
  const enterShrink = easeOutExpo(prog(localT, 0.0, 0.64));
  const line1P = easeOutExpo(prog(localT, 0.34, 0.52));
  const line2P = easeOutExpo(prog(localT, 0.48, 0.52));
  const sigP = easeOutExpo(prog(localT, 0.64, 0.48));
  const portraitZoom = 1.035 - 0.035 * easeOutCubic(prog(localT, 0.0, 4.8));

  const exitWipe = easeInOutQuart(prog(localT, 4.98, 0.52));
  const wipeFromRight = index % 2 === 0;

  const renderExitWipe = () => {
    if (exitWipe <= 0) return null;
    return (
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          [wipeFromRight ? 'right' : 'left']: 0,
          width: `${exitWipe * 1940}px`,
          background: BRAND_RED,
          zIndex: 30,
        }}
      />
    );
  };

  if (exec.variant === 'popout-head-left' || exec.variant === 'popout-head-right') {
    const isLeft = exec.variant === 'popout-head-left';
    const bandTop = 300 * enterShrink;
    const bandHeight = 1080 - enterShrink * (1080 - 340);
    const popRise = (1 - easeOutExpo(prog(localT, 0.14, 0.6))) * 44;

    const figLeft = isLeft ? 72 : 1920 - 72 - 710;
    const splitLineX = isLeft ? 830 : 1920 - 830;

    return (
      <div style={{ position: 'absolute', inset: 0, background: '#F5F4F0', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            [isLeft ? 'right' : 'left']: 0,
            top: 0,
            width: `${enterShrink * 450}px`,
            height: `${bandTop}px`,
            background: BRAND_BLUE,
            zIndex: 1,
          }}
        />

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${bandTop}px`,
            height: `${bandHeight}px`,
            background: BRAND_RED,
            zIndex: 2,
          }}
        />

        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          shapeRendering="geometricPrecision"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 4 }}
        >
          <line x1="0" y1={bandTop} x2="1920" y2={bandTop} stroke={BRAND_BLUE} strokeWidth="2.5" opacity={enterShrink} />
          <line x1="0" y1={bandTop + bandHeight} x2="1920" y2={bandTop + bandHeight} stroke={BRAND_BLUE} strokeWidth="2.5" opacity={enterShrink} />
          <line x1={splitLineX} y1="0" x2={splitLineX} y2="1080" stroke="rgba(29,32,136,0.20)" strokeWidth="1.5" opacity={enterShrink} />
          <rect
            x={figLeft}
            y="300"
            width="710"
            height="561"
            fill="none"
            stroke={BRAND_BLUE}
            strokeWidth="2.5"
            opacity={sigP}
          />
        </svg>

        <div
          style={{
            position: 'absolute',
            left: `${figLeft}px`,
            top: '24px',
            width: '710px',
            height: '837px',
            overflow: 'hidden',
            zIndex: 6,
            transform: `translateY(${popRise}px)`,
            opacity: easeOutCubic(prog(localT, 0.08, 0.42)),
          }}
        >
          <img
            src={exec.popoutPhoto}
            alt={exec.name}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              filter: 'drop-shadow(0 20px 38px rgba(29,32,136,0.18))',
            }}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            left: isLeft ? '880px' : '84px',
            width: '964px',
            top: 0,
            bottom: 0,
            zIndex: 7,
          }}
        >
          <div
            style={{
              position: 'absolute',
              [isLeft ? 'left' : 'right']: 0,
              top: '124px',
              display: 'flex',
              alignItems: 'center',
              gap: '18px',
              opacity: line1P,
            }}
          >
            <OfficialAverLogo fillAlpha={1} width={135} />
            <span style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '0.22em', color: BRAND_BLUE }}>
              ── 聖誕親筆祝福
            </span>
          </div>

          <div
            style={{
              position: 'absolute',
              [isLeft ? 'right' : 'left']: isLeft ? 0 : '8px',
              top: '80px',
              color: '#FFFFFF',
              fontFamily: 'Inter, sans-serif',
              fontSize: '96px',
              fontWeight: 900,
              lineHeight: 1,
              opacity: enterShrink,
            }}
          >
            {exec.id}
            <span style={{ fontSize: '32px', fontWeight: 400, color: 'rgba(255,255,255,0.68)', marginLeft: '8px' }}>
              /06
            </span>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              top: '412px',
              fontFamily: exec.isEnglish ? 'Inter, sans-serif' : undefined,
              fontSize: `${exec.fontSize1 || 60}px`,
              fontWeight: 900,
              lineHeight: 1.24,
              color: '#FFFFFF',
              letterSpacing: exec.isEnglish ? '0.02em' : '0.04em',
              whiteSpace: 'pre-line',
              clipPath: `inset(0 ${(1 - line1P) * 100}% 0 0)`,
            }}
          >
            {exec.line1}
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              top: '702px',
              fontFamily: exec.isEnglish ? 'Inter, sans-serif' : undefined,
              fontSize: `${exec.fontSize2 || 56}px`,
              fontWeight: 900,
              lineHeight: 1.24,
              color: INK_NAVY,
              letterSpacing: exec.isEnglish ? '0.02em' : '0.03em',
              whiteSpace: 'pre-line',
              clipPath: `inset(0 ${(1 - line2P) * 100}% 0 0)`,
            }}
          >
            {exec.line2}
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              top: '844px',
              display: 'flex',
              alignItems: 'center',
              gap: '22px',
              opacity: sigP,
              transform: `translateX(${(1 - sigP) * -24}px)`,
            }}
          >
            <div
              style={{
                background: BRAND_BLUE,
                color: '#FFFFFF',
                padding: '10px 30px',
                fontSize: '28px',
                fontWeight: 700,
                letterSpacing: '0.16em',
              }}
            >
              {exec.name}
            </div>
            <svg width="200" height="12" viewBox="0 0 200 12" shapeRendering="geometricPrecision">
              <line x1="0" y1="6" x2={180 * sigP} y2="6" stroke={BRAND_RED} strokeWidth="2.5" />
            </svg>
          </div>
        </div>

        {renderExitWipe()}
      </div>
    );
  }

  if (exec.variant === 'pierce-left' || exec.variant === 'pierce-right') {
    const isLeft = exec.variant === 'pierce-left';
    const bandH = 1080 - enterShrink * (1080 - 330);
    const bandTop = enterShrink * 360;
    const cardSlide = (1 - easeOutExpo(prog(localT, 0.12, 0.58))) * 68;

    return (
      <div style={{ position: 'absolute', inset: 0, background: '#F5F4F0', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${bandTop}px`,
            height: `${bandH}px`,
            background: BRAND_RED,
            zIndex: 2,
          }}
        />

        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          shapeRendering="geometricPrecision"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
        >
          <text
            x={isLeft ? 1832 : 88}
            y="245"
            textAnchor={isLeft ? 'end' : 'start'}
            fill="#F5F4F0"
            stroke="rgba(20, 24, 64, 0.38)"
            strokeWidth="9.0"
            paintOrder="stroke fill"
            strokeLinejoin="round"
            opacity={enterShrink}
            style={{ fontFamily: 'Inter, sans-serif', fontSize: '220px', fontWeight: 900 }}
          >
            {exec.id}
          </text>
          <line x1="0" y1={bandTop} x2="1920" y2={bandTop} stroke={BRAND_BLUE} strokeWidth="2.5" opacity={enterShrink} />
          <line x1="0" y1={bandTop + bandH} x2="1920" y2={bandTop + bandH} stroke={BRAND_BLUE} strokeWidth="2.5" opacity={enterShrink} />
        </svg>

        <div
          style={{
            position: 'absolute',
            [isLeft ? 'left' : 'right']: '88px',
            top: '68px',
            width: '660px',
            height: '944px',
            background: '#E8E6E1',
            boxShadow: '0 30px 70px rgba(29,32,136,0.18)',
            overflow: 'hidden',
            transform: `translateY(${cardSlide}px)`,
            zIndex: 6,
          }}
        >
          <img
            src={exec.photo}
            alt={exec.name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: exec.photoPos || 'center 16%',
              transform: `scale(${portraitZoom})`,
              display: 'block',
            }}
          />
          <div style={{ position: 'absolute', inset: 0, boxShadow: `inset 0 0 0 3px ${BRAND_BLUE}`, pointerEvents: 'none' }} />
        </div>

        <div
          style={{
            position: 'absolute',
            [isLeft ? 'left' : 'right']: '824px',
            width: '1000px',
            top: 0,
            bottom: 0,
            zIndex: 7,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: '172px',
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              opacity: line1P,
            }}
          >
            <OfficialAverLogo fillAlpha={1} width={142} />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '20px', fontWeight: 800, color: BRAND_RED, letterSpacing: '0.18em' }}>
              {exec.id} / 06
            </span>
            <span style={{ fontSize: '18px', fontWeight: 700, color: BRAND_BLUE, letterSpacing: '0.18em' }}>
              ── 聖誕親筆祝福
            </span>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              top: '266px',
              background: BRAND_BLUE,
              color: '#FFFFFF',
              padding: '18px 38px',
              fontSize: `${exec.fontSize1 || 54}px`,
              fontWeight: 800,
              lineHeight: 1.26,
              letterSpacing: '0.03em',
              whiteSpace: 'pre-line',
              clipPath: `inset(0 ${(1 - line1P) * 100}% 0 0)`,
              boxShadow: '0 18px 40px rgba(29,32,136,0.22)',
            }}
          >
            {exec.line1}
          </div>

          <div
            style={{
              position: 'absolute',
              left: '24px',
              top: `${exec.line2Top || 485}px`,
              fontSize: `${exec.fontSize2 || 58}px`,
              fontWeight: 900,
              lineHeight: 1.44,
              color: '#FFFFFF',
              letterSpacing: '0.03em',
              whiteSpace: 'pre-line',
              clipPath: `inset(0 ${(1 - line2P) * 100}% 0 0)`,
            }}
          >
            {exec.line2}
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              top: '765px',
              display: 'flex',
              alignItems: 'center',
              gap: '24px',
              opacity: sigP,
            }}
          >
            <span style={{ fontSize: '32px', fontWeight: 800, color: BRAND_BLUE, letterSpacing: '0.14em' }}>
              {exec.name}
            </span>
            <svg width="240" height="14" viewBox="0 0 240 14" shapeRendering="geometricPrecision">
              <line x1="0" y1="7" x2={220 * sigP} y2="7" stroke={BRAND_BLUE} strokeWidth="2.5" />
              {sigP > 0.05 && <rect x={220 * sigP - 5} y="2" width="10" height="10" fill={BRAND_RED} />}
            </svg>
          </div>
        </div>

        {renderExitWipe()}
      </div>
    );
  }

  const portraitOnRight = exec.variant !== 'fullbleed-left';
  const redStripW = 1920 - enterShrink * (1920 - 116);

  const slashTopX = portraitOnRight ? 880 : 1040;
  const slashBotX = portraitOnRight ? 780 : 1140;
  const redSlashTopX = portraitOnRight ? 895 : 1025;
  const redSlashBotX = portraitOnRight ? 795 : 1125;

  const curLineX2 = slashTopX + (slashBotX - slashTopX) * enterShrink;
  const curLineY2 = 1080 * enterShrink;
  const curRedX2 = redSlashTopX + (redSlashBotX - redSlashTopX) * enterShrink;

  const polyPoints = portraitOnRight
    ? `0,0 ${slashTopX},0 ${slashBotX},1080 0,1080`
    : `${slashTopX},0 1920,0 1920,1080 ${slashBotX},1080`;

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F6F5F1', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          [portraitOnRight ? 'right' : 'left']: 0,
          top: 0,
          width: '1200px',
          height: '1080px',
          overflow: 'hidden',
          zIndex: 1,
        }}
      >
        <img
          src={exec.photo}
          alt={exec.name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: exec.photoPos || (portraitOnRight ? '58% 14%' : '42% 14%'),
            transform: `scale(${portraitZoom})`,
            display: 'block',
          }}
        />
      </div>

      {/* 純 CSS clip-path 斜切米白兜底遮罩：確保影片播映中途進出全螢幕時斜切遮罩絕不閃爍或消失 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#F6F5F1',
          clipPath: portraitOnRight
            ? `polygon(0 0, ${slashTopX}px 0, ${slashBotX}px 1080px, 0 1080px)`
            : `polygon(${slashTopX}px 0, 1920px 0, 1920px 1080px, ${slashBotX}px 1080px)`,
          pointerEvents: 'none',
          zIndex: 2,
        }}
      />

      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <polygon points={polyPoints} fill="#F6F5F1" />

        <text
          x={portraitOnRight ? 154 : 1766}
          y="242"
          textAnchor={portraitOnRight ? 'start' : 'end'}
          fill="#F6F5F1"
          stroke="rgba(20, 24, 64, 0.38)"
          strokeWidth="9.0"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          opacity={enterShrink}
          style={{ fontFamily: 'Inter, sans-serif', fontSize: '215px', fontWeight: 900 }}
        >
          {exec.id}
        </text>

        <line
          x1={slashTopX}
          y1="0"
          x2={curLineX2}
          y2={curLineY2}
          stroke={BRAND_BLUE}
          strokeWidth="3"
        />
        <line
          x1={redSlashTopX}
          y1="0"
          x2={curRedX2}
          y2={curLineY2}
          stroke={BRAND_RED}
          strokeWidth="2"
        />
      </svg>

      <div
        style={{
          position: 'absolute',
          [portraitOnRight ? 'left' : 'right']: '154px',
          top: `${exec.blockTop || 348}px`,
          textAlign: portraitOnRight ? 'left' : 'right',
          zIndex: 6,
        }}
      >
        <div
          style={{
            fontFamily: 'Inter, Noto Sans TC, sans-serif',
            fontSize: '18px',
            fontWeight: 800,
            letterSpacing: '0.22em',
            color: BRAND_RED,
            marginBottom: '24px',
            opacity: line1P,
          }}
        >
          {exec.id} <span style={{ color: BRAND_BLUE }}>/ 06 ── 聖誕親筆祝福</span>
        </div>

        <div>
          <div
            style={{
              background: BRAND_BLUE,
              color: '#FFFFFF',
              padding: '18px 34px',
              display: 'inline-block',
              fontSize: `${exec.fontSize1 || 46}px`,
              fontWeight: 800,
              lineHeight: 1.32,
              letterSpacing: '0.04em',
              whiteSpace: 'pre-line',
              boxShadow: '0 20px 44px rgba(29,32,136,0.22)',
              clipPath: `inset(0 ${(1 - line1P) * 100}% 0 0)`,
            }}
          >
            {exec.line1}
          </div>
        </div>

        <div>
          <div
            style={{
              marginTop: '18px',
              marginLeft: portraitOnRight ? '24px' : 0,
              marginRight: portraitOnRight ? 0 : '24px',
              background: BRAND_RED,
              color: '#FFFFFF',
              padding: '18px 34px',
              display: 'inline-block',
              fontSize: `${exec.fontSize2 || 46}px`,
              fontWeight: 800,
              lineHeight: 1.32,
              letterSpacing: '0.04em',
              whiteSpace: 'pre-line',
              boxShadow: '0 22px 48px rgba(230,0,18,0.24)',
              clipPath: `inset(0 ${(1 - line2P) * 100}% 0 0)`,
            }}
          >
            {exec.line2}
          </div>
        </div>

        <div
          style={{
            marginTop: '56px',
            display: 'flex',
            flexDirection: portraitOnRight ? 'row' : 'row-reverse',
            alignItems: 'center',
            gap: '20px',
            opacity: sigP,
          }}
        >
          <span style={{ fontSize: '30px', fontWeight: 800, color: BRAND_BLUE, letterSpacing: '0.14em' }}>
            {exec.name}
          </span>
          <svg width="220" height="14" viewBox="0 0 220 14" shapeRendering="geometricPrecision">
            <line
              x1={portraitOnRight ? 0 : 220}
              y1="7"
              x2={portraitOnRight ? 205 * sigP : 220 - 205 * sigP}
              y2="7"
              stroke={BRAND_BLUE}
              strokeWidth="2.5"
            />
            {sigP > 0.05 && (
              <rect
                x={portraitOnRight ? 205 * sigP - 5 : 220 - 205 * sigP - 5}
                y="2"
                width="10"
                height="10"
                fill={BRAND_RED}
              />
            )}
          </svg>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          [portraitOnRight ? 'left' : 'right']: 0,
          top: 0,
          bottom: 0,
          width: `${redStripW}px`,
          background: BRAND_RED,
          zIndex: 10,
        }}
      >
        <div style={{ position: 'absolute', left: '16px', top: '68px', opacity: enterShrink }}>
          <OfficialAverLogo fillAlpha={1} whiteMode width={82} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: '22px',
            bottom: '72px',
            color: '#FFFFFF',
            fontFamily: 'Inter, sans-serif',
            fontSize: '20px',
            fontWeight: 800,
            letterSpacing: '0.08em',
            opacity: enterShrink,
          }}
        >
          {exec.id} / 06
        </div>
      </div>

      {renderExitWipe()}
    </div>
  );
}

/**
 * 第四幕（41.50s ~ 46.00s，內部相對時間 t: 38.50s ~ 43.00s）：壓軸感恩同行・共創未來
 */
function Scene04Finale({ t, executives }) {
  const lt = t - 38.5;
  const stageShrink = easeOutExpo(prog(lt, 0.0, 0.68));
  const redW = 1920 - stageShrink * (1920 - 856);
  const redH = 1080 - stageShrink * (1080 - 740);

  const w1P = easeOutExpo(prog(lt, 0.42, 0.56));
  const w2P = easeOutExpo(prog(lt, 0.6, 0.58));
  const logoP = easeOutExpo(prog(lt, 0.72, 0.55));

  const mosaicStyles = [
    { gridColumn: '1 / 2', gridRow: '1 / 2', marginTop: '0px' },
    { gridColumn: '2 / 3', gridRow: '1 / 2', marginTop: '34px' },
    { gridColumn: '3 / 4', gridRow: '1 / 2', marginTop: '0px' },
    { gridColumn: '1 / 2', gridRow: '2 / 3', marginBottom: '0px' },
    { gridColumn: '2 / 3', gridRow: '2 / 3', marginBottom: '34px' },
    { gridColumn: '3 / 4', gridRow: '2 / 3', marginBottom: '0px' },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F6F5F1', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '884px',
          right: '12px',
          top: 0,
          bottom: 0,
          background: '#F6F5F1',
          padding: '14px 4px',
          display: 'grid',
          gridTemplateColumns: '1.1fr 1fr 1.1fr',
          gridTemplateRows: '1.1fr 0.9fr',
          gap: '14px',
          zIndex: 1,
        }}
      >
        {executives.map((ex, idx) => {
          const mp = easeOutExpo(prog(lt, 0.25 + idx * 0.08, 0.55));
          return (
            <div
              key={ex.id}
              style={{
                ...mosaicStyles[idx],
                position: 'relative',
                overflow: 'hidden',
                background: '#E8E6E1',
                clipPath: `inset(${(1 - mp) * 100}% 0 0 0)`,
              }}
            >
              <img
                src={ex.photo}
                alt={ex.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: ex.mosaicPos || 'center 16%',
                  display: 'block',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* 左下米白專屬寬幅聖誕節裝飾物全景群（與第一幕前後呼應，完全移除舊 Logo 與文案） */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: '856px',
          height: '340px',
          background: '#F6F5F1',
          zIndex: 2,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            opacity: logoP,
            transform: `translateY(${(1 - logoP) * 18}px)`,
          }}
        >
          <svg
            width="856"
            height="340"
            viewBox="0 0 856 340"
            shapeRendering="geometricPrecision"
            style={{ display: 'block', overflow: 'visible' }}
          >
            <defs>
              <linearGradient id="s4TreeGradA" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#267252" />
                <stop offset="55%" stopColor="#164E37" />
                <stop offset="100%" stopColor="#0C3122" />
              </linearGradient>
              <linearGradient id="s4TreeGradB" x1="25%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#2E8560" />
                <stop offset="60%" stopColor="#1B5D42" />
                <stop offset="100%" stopColor="#103B2A" />
              </linearGradient>
              <linearGradient id="s4GoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF5C4" />
                <stop offset="48%" stopColor="#E5B94E" />
                <stop offset="100%" stopColor="#A67418" />
              </linearGradient>
              <radialGradient id="s4RedOrb" cx="34%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#FF7A85" />
                <stop offset="45%" stopColor="#E60012" />
                <stop offset="100%" stopColor="#8A0510" />
              </radialGradient>
              <radialGradient id="s4GoldOrb" cx="34%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#FFF9D6" />
                <stop offset="48%" stopColor="#E8BD55" />
                <stop offset="100%" stopColor="#9C6B14" />
              </radialGradient>
              <radialGradient id="s4BlueOrb" cx="34%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#6D75E8" />
                <stop offset="48%" stopColor="#1D2088" />
                <stop offset="100%" stopColor="#0E1152" />
              </radialGradient>
              <radialGradient id="s4GroundShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#141840" stopOpacity="0.18" />
                <stop offset="65%" stopColor="#141840" stopOpacity="0.07" />
                <stop offset="100%" stopColor="#141840" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* 柔和寬幅落地陰影 */}
            <ellipse cx="428" cy="296" rx="350" ry="20" fill="url(#s4GroundShadow)" />

            {/* 頂部垂掛 1（左）：細金線 ＋ 流光金立體聖誕吊球 */}
            <g transform={`rotate(${(Math.sin(t * 2.3) * 2.1).toFixed(2)}, 68, 0)`}>
              <line x1="68" y1="0" x2="68" y2="62" stroke="#C99A36" strokeWidth="2.2" />
              <rect x="60" y="60" width="16" height="8" rx="2.5" fill="url(#s4GoldGrad)" />
              <circle cx="68" cy="88" r="22" fill="url(#s4GoldOrb)" />
              <path d="M 52 86 Q 68 98 84 86" fill="none" stroke="#FFF6CE" strokeWidth="2.2" opacity="0.88" />
              <circle cx="61" cy="79" r="4" fill="#FFFFFF" opacity="0.65" />
            </g>

            {/* 頂部垂掛 2（中左）：聖誕冬青葉 × 紅果實 × 紅絲絨蝴蝶結 × 雙金鈴鐺 */}
            <g transform={`rotate(${(Math.sin(t * 2.0 + 0.9) * 1.7).toFixed(2)}, 338, 0)`}>
              <line x1="338" y1="0" x2="338" y2="52" stroke="#C99A36" strokeWidth="2.4" />
              <path d="M 338 54 C 312 34 285 40 278 60 C 298 65 319 63 338 56 Z" fill="#17543B" />
              <path d="M 338 54 C 364 34 391 40 398 60 C 378 65 357 63 338 56 Z" fill="#1E6A4B" />
              <path d="M 336 56 L 296 52 M 340 56 L 380 52" stroke="#5AA382" strokeWidth="1.3" opacity="0.72" />
              <g transform="translate(322, 74) rotate(16)">
                <path d="M -15 23 C -15 4 -9 -9 0 -9 C 9 -9 15 4 15 23 L 21 31 C 10 35 -10 35 -21 31 Z" fill="url(#s4GoldGrad)" stroke="#8B5E12" strokeWidth="1.7" />
                <circle cx="0" cy="33" r="5.4" fill="#F6D06B" stroke="#8B5E12" strokeWidth="1.5" />
              </g>
              <g transform="translate(354, 74) rotate(-16)">
                <path d="M -15 23 C -15 4 -9 -9 0 -9 C 9 -9 15 4 15 23 L 21 31 C 10 35 -10 35 -21 31 Z" fill="url(#s4GoldGrad)" stroke="#8B5E12" strokeWidth="1.7" />
                <circle cx="0" cy="33" r="5.4" fill="#F6D06B" stroke="#8B5E12" strokeWidth="1.5" />
              </g>
              <path d="M 336 60 L 308 79 L 318 85 L 313 94 L 337 69 Z" fill={BRAND_RED} />
              <path d="M 340 60 L 368 79 L 358 85 L 363 94 L 339 69 Z" fill={BRAND_RED} />
              <path d="M 336 56 C 320 38 295 42 300 58 C 304 69 322 68 336 60 Z" fill={BRAND_RED} stroke="#9B0612" strokeWidth="1.5" />
              <path d="M 340 56 C 356 38 381 42 376 58 C 372 69 354 68 340 60 Z" fill={BRAND_RED} stroke="#9B0612" strokeWidth="1.5" />
              <circle cx="338" cy="58" r="6.8" fill="#C40010" stroke="#9B0612" strokeWidth="1.5" />
              <circle cx="327" cy="47" r="4" fill="#FF384A" />
              <circle cx="349" cy="47" r="4" fill="#FF384A" />
              <circle cx="338" cy="42" r="4.2" fill={BRAND_RED} />
            </g>

            {/* 頂部垂掛 3（中右）：精緻立體聖誕松葉花圈（附紅蝴蝶結與暖金果實） */}
            <g transform={`rotate(${(Math.sin(t * 1.9 + 2.0) * 1.6).toFixed(2)}, 558, 0)`}>
              <line x1="558" y1="0" x2="558" y2="54" stroke="#C99A36" strokeWidth="2.2" />
              <g transform="translate(558, 102)">
                <circle cx="0" cy="0" r="40" fill="none" stroke="#154D36" strokeWidth="18" />
                <circle cx="0" cy="0" r="40" fill="none" stroke="#247251" strokeWidth="10" strokeDasharray="12 8" />
                <circle cx="0" cy="0" r="40" fill="none" stroke="#E5B94E" strokeWidth="2.4" strokeDasharray="4 14" opacity="0.9" />
                {/* 花圈彩果 */}
                <circle cx="-36" cy="-14" r="4.5" fill={BRAND_RED} />
                <circle cx="36" cy="-12" r="4.5" fill={BRAND_RED} />
                <circle cx="-32" cy="24" r="4.5" fill="#F7DE8A" />
                <circle cx="32" cy="24" r="4.5" fill="#F7DE8A" />
                <circle cx="0" cy="40" r="5" fill={BRAND_RED} />
                {/* 頂部紅絲絨小蝴蝶結 */}
                <path d="M -2 -38 L -20 -24 L -13 -20 L -16 -14 L -1 -32 Z" fill={BRAND_RED} />
                <path d="M 2 -38 L 20 -24 L 13 -20 L 16 -14 L 1 -32 Z" fill={BRAND_RED} />
                <path d="M -2 -40 C -14 -54 -30 -50 -26 -38 C -23 -30 -11 -31 -2 -37 Z" fill={BRAND_RED} />
                <path d="M 2 -40 C 14 -54 30 -50 26 -38 C 23 -30 11 -31 2 -37 Z" fill={BRAND_RED} />
                <circle cx="0" cy="-39" r="5" fill="#B5000E" />
              </g>
            </g>

            {/* 頂部垂掛 4（右）：品牌重點紅雪花吊球 ＋ 深藍金星小吊球 */}
            <g transform={`rotate(${(Math.sin(t * 2.4 + 3.1) * 2.2).toFixed(2)}, 774, 0)`}>
              <line x1="774" y1="0" x2="774" y2="66" stroke="#C99A36" strokeWidth="2.2" />
              <rect x="765" y="64" width="18" height="8" rx="2.5" fill="url(#s4GoldGrad)" />
              <circle cx="774" cy="96" r="26" fill="url(#s4RedOrb)" />
              <g stroke="#FFF4C6" strokeWidth="2" strokeLinecap="round" opacity="0.92">
                <line x1="774" y1="83" x2="774" y2="109" />
                <line x1="761" y1="96" x2="787" y2="96" />
                <line x1="765" y1="87" x2="783" y2="105" />
                <line x1="783" y1="87" x2="765" y2="105" />
              </g>
              <circle cx="774" cy="96" r="3.4" fill="#FFF4C6" />
              <circle cx="765" cy="85" r="4.5" fill="#FFFFFF" opacity="0.52" />
            </g>
            <g transform={`rotate(${(Math.sin(t * 2.6 + 1.7) * 2.5).toFixed(2)}, 698, 0)`}>
              <line x1="698" y1="0" x2="698" y2="40" stroke="#C99A36" strokeWidth="1.8" />
              <rect x="692" y="38" width="12" height="6" rx="2" fill="url(#s4GoldGrad)" />
              <circle cx="698" cy="58" r="15" fill="url(#s4BlueOrb)" />
              <circle cx="693" cy="52" r="3" fill="#FFFFFF" opacity="0.55" />
              <path d="M 698 51 L 700 56 L 705 58 L 700 60 L 698 65 L 696 60 L 691 58 L 696 56 Z" fill="#F7DE8A" />
            </g>

            {/* 主角 1（左）：高訂四層立體松林深綠主聖誕樹 */}
            <g transform="translate(174, 294)">
              <path d="M -15 -40 L 15 -40 L 20 0 Q 0 6 -20 0 Z" fill="#683D1F" />
              <path d="M 0 -152 Q -54 -96 -108 -34 Q -58 -22 0 -28 Q 58 -22 108 -34 Q 54 -96 0 -152 Z" fill="url(#s4TreeGradA)" />
              <path d="M 0 -184 Q -44 -132 -88 -78 Q -46 -66 0 -72 Q 46 -66 88 -78 Q 44 -132 0 -184 Z" fill="url(#s4TreeGradB)" />
              <path d="M 0 -210 Q -34 -164 -68 -120 Q -35 -110 0 -114 Q 35 -110 68 -120 Q 34 -164 0 -210 Z" fill="url(#s4TreeGradA)" />
              <path d="M 0 -232 Q -21 -196 -42 -160 Q -21 -153 0 -156 Q 21 -153 42 -160 Q 21 -196 0 -232 Z" fill="url(#s4TreeGradB)" />
              <path d="M -30 -164 Q 0 -148 34 -162" fill="none" stroke="#F7DE8A" strokeWidth="2.8" strokeLinecap="round" opacity="0.92" />
              <path d="M -56 -124 Q 2 -102 60 -122" fill="none" stroke="#F7DE8A" strokeWidth="3" strokeLinecap="round" opacity="0.92" />
              <path d="M -80 -80 Q 0 -52 82 -78" fill="none" stroke="#F7DE8A" strokeWidth="3.2" strokeLinecap="round" opacity="0.94" />
              <circle cx="-16" cy="-176" r="5.5" fill={BRAND_RED} />
              <circle cx="18" cy="-168" r="5" fill="#F7DE8A" />
              <circle cx="-34" cy="-132" r="6" fill="#F7DE8A" />
              <circle cx="14" cy="-122" r="6.8" fill={BRAND_RED} />
              <circle cx="44" cy="-130" r="5.5" fill="#FFFFFF" opacity="0.92" />
              <circle cx="-54" cy="-86" r="7.5" fill={BRAND_RED} />
              <circle cx="-6" cy="-76" r="6.8" fill="#F7DE8A" />
              <circle cx="40" cy="-88" r="7" fill={BRAND_RED} />
              <circle cx="-68" cy="-44" r="7.5" fill="#F7DE8A" />
              <circle cx="-20" cy="-46" r="7.5" fill={BRAND_RED} />
              <circle cx="28" cy="-44" r="7" fill="#F7DE8A" />
              <circle cx="70" cy="-48" r="7.5" fill={BRAND_RED} />
              <polygon
                points="0,-256 6,-240 23,-240 9,-230 15,-214 0,-224 -15,-214 -9,-230 -23,-240 -6,-240"
                fill="url(#s4GoldGrad)"
                stroke="#FFF6C9"
                strokeWidth="1.4"
              />
            </g>

            {/* 主角 2（中左）：品牌重點紅 × 香檳金緞帶大禮物盒 */}
            <g transform="translate(284, 208)">
              <rect x="0" y="18" width="102" height="68" rx="4.5" fill={BRAND_RED} />
              <rect x="-5" y="4" width="112" height="20" rx="4" fill="#F51828" />
              <rect x="0" y="24" width="102" height="4.5" fill="rgba(100,0,10,0.22)" />
              <rect x="43" y="4" width="16" height="82" fill="url(#s4GoldGrad)" />
              <rect x="0" y="45" width="102" height="14" fill="url(#s4GoldGrad)" />
              <path d="M 51 5 C 34 -17 12 -10 22 4 C 29 11 43 9 51 5 Z" fill="url(#s4GoldGrad)" />
              <path d="M 51 5 C 68 -17 90 -10 80 4 C 73 11 59 9 51 5 Z" fill="url(#s4GoldGrad)" />
              <circle cx="51" cy="5" r="6" fill="#FFF3B8" />
            </g>

            {/* 主角 3（正中）：品牌深藍 × 奶油白緞帶方禮盒 */}
            <g transform="translate(396, 232)">
              <rect x="0" y="14" width="78" height="48" rx="4" fill={BRAND_BLUE} />
              <rect x="-4" y="3" width="86" height="15" rx="3.5" fill="#2A2FA6" />
              <rect x="32" y="3" width="14" height="59" fill="#FFFFFF" />
              <rect x="0" y="32" width="78" height="11" fill="#FFFFFF" />
              <path d="M 39 4 C 26 -13 11 -7 19 3 C 24 9 33 7 39 4 Z" fill="#F7DE8A" />
              <path d="M 39 4 C 52 -13 67 -7 59 3 C 54 9 45 7 39 4 Z" fill="#F7DE8A" />
              <circle cx="39" cy="4" r="4.8" fill={BRAND_RED} />
            </g>

            {/* 主角 4（中右）：松林綠 × 暖金緞帶精緻禮盒 ＋ 紅白拐杖糖 */}
            <g transform="translate(486, 222)">
              <rect x="0" y="16" width="86" height="56" rx="4" fill="#17543B" />
              <rect x="-4" y="4" width="94" height="16" rx="3.5" fill="#1E6B4B" />
              <rect x="36" y="4" width="14" height="68" fill="url(#s4GoldGrad)" />
              <rect x="0" y="38" width="86" height="11" fill="url(#s4GoldGrad)" />
              <path d="M 43 4 C 30 -14 14 -8 22 4 C 28 10 37 8 43 4 Z" fill={BRAND_RED} />
              <path d="M 43 4 C 56 -14 72 -8 64 4 C 58 10 49 8 43 4 Z" fill={BRAND_RED} />
              <circle cx="43" cy="4" r="5" fill="#F7DE8A" />
            </g>
            <g transform="translate(604, 250) rotate(18)">
              <path d="M 0 42 L 0 -22 C 0 -38 26 -38 26 -22" fill="none" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
              <path d="M 0 42 L 0 -22 C 0 -38 26 -38 26 -22" fill="none" stroke={BRAND_RED} strokeWidth="11.5" strokeDasharray="10 11" strokeLinecap="butt" />
              <path d="M 0 42 L 0 -22 C 0 -38 26 -38 26 -22" fill="none" stroke="rgba(29,32,136,0.16)" strokeWidth="14.5" strokeLinecap="round" />
            </g>

            {/* 主角 5（右側呼應）：精緻小巧三層立體聖誕樹（與左側主樹大小雙樹呼應） */}
            <g transform="translate(716, 294)">
              <path d="M -10 -28 L 10 -28 L 13 0 Q 0 4 -13 0 Z" fill="#683D1F" />
              <path d="M 0 -106 Q -36 -66 -72 -24 Q -38 -16 0 -20 Q 38 -16 72 -24 Q 36 -66 0 -106 Z" fill="url(#s4TreeGradA)" />
              <path d="M 0 -132 Q -28 -96 -56 -56 Q -28 -48 0 -52 Q 28 -48 56 -56 Q 28 -96 0 -132 Z" fill="url(#s4TreeGradB)" />
              <path d="M 0 -154 Q -18 -126 -36 -94 Q -18 -88 0 -90 Q 18 -88 36 -94 Q 18 -126 0 -154 Z" fill="url(#s4TreeGradA)" />
              <path d="M -24 -98 Q 0 -86 26 -96" fill="none" stroke="#F7DE8A" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M -44 -58 Q 0 -42 46 -56" fill="none" stroke="#F7DE8A" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="-12" cy="-104" r="4.5" fill={BRAND_RED} />
              <circle cx="16" cy="-98" r="4.2" fill="#F7DE8A" />
              <circle cx="-26" cy="-64" r="5" fill="#F7DE8A" />
              <circle cx="18" cy="-62" r="5" fill={BRAND_RED} />
              <circle cx="-38" cy="-32" r="5.2" fill={BRAND_RED} />
              <circle cx="4" cy="-30" r="5" fill="#F7DE8A" />
              <circle cx="38" cy="-34" r="5.2" fill={BRAND_RED} />
              <polygon
                points="0,-172 4.5,-160 17,-160 7,-152 11,-140 0,-148 -11,-140 -7,-152 -17,-160 -4.5,-160"
                fill="url(#s4GoldGrad)"
                stroke="#FFF6C9"
                strokeWidth="1.1"
              />
            </g>

            {/* 散落點綴：四芒香檳金星芒與細雪晶 */}
            <path d="M 264 114 L 267 126 L 279 129 L 267 132 L 264 144 L 261 132 L 249 129 L 261 126 Z" fill="#E2B857" />
            <path d="M 454 96 L 456 105 L 465 107 L 456 109 L 454 118 L 452 109 L 443 107 L 452 105 Z" fill={BRAND_RED} opacity="0.82" />
            <path d="M 812 224 L 814 233 L 823 235 L 814 237 L 812 246 L 810 237 L 801 235 L 810 233 Z" fill="#E2B857" />
            <path d="M 52 198 L 54 205 L 61 207 L 54 209 L 52 216 L 50 209 L 43 207 L 50 205 Z" fill={BRAND_BLUE} opacity="0.45" />
            <circle cx="426" cy="166" r="3.5" fill="#E2B857" opacity="0.75" />
            <circle cx="644" cy="156" r="3.2" fill={BRAND_BLUE} opacity="0.35" />
            <circle cx="238" cy="68" r="3.2" fill={BRAND_RED} opacity="0.45" />
          </svg>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: `${redW}px`,
          height: `${redH}px`,
          background: BRAND_RED,
          zIndex: 4,
        }}
      />

      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
      >
        <line x1="870" y1="0" x2="870" y2={1080 * stageShrink} stroke={BRAND_BLUE} strokeWidth="2.5" />
        <line x1="0" y1="740" x2={870 * stageShrink} y2="740" stroke={BRAND_BLUE} strokeWidth="2.5" />
      </svg>

      <div style={{ position: 'absolute', left: '72px', top: '148px', zIndex: 7 }}>
        <div
          style={{
            fontSize: '20px',
            fontWeight: 700,
            letterSpacing: '0.3em',
            color: 'rgba(255,255,255,0.92)',
            marginBottom: '34px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            opacity: w1P,
          }}
        >
          <span style={{ width: '42px', height: '2px', background: '#FFFFFF', display: 'inline-block' }} />
          2026 AVer 耶誕活動
        </div>

        <div style={{ overflow: 'hidden' }}>
          <div
            style={{
              fontSize: '118px',
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1.08,
              letterSpacing: '0.08em',
              transform: `translateY(${(1 - w1P) * 105}%)`,
            }}
          >
            感恩同行
          </div>
        </div>

        <div
          style={{
            marginTop: '22px',
            display: 'inline-block',
            background: BRAND_BLUE,
            color: '#FFFFFF',
            padding: '12px 38px 18px 38px',
            fontSize: '108px',
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: '0.08em',
            clipPath: `inset(0 ${(1 - w2P) * 100}% 0 0)`,
            boxShadow: '0 20px 44px rgba(29,32,136,0.32)',
          }}
        >
          共創未來
        </div>
      </div>
    </div>
  );
}

export default function OpeningVideoApp() {
  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isRenderMode = urlParams?.get('render') === '1';
  const isEmbedMode = urlParams?.get('embed') === '1';
  const viewMode = urlParams?.get('view') || 'full'; // 'standby'（純首頁防誤觸）｜'video'（純46秒祝福影片）｜'full'（單頁完整版）
  const isStandbyOnly = viewMode === 'standby';
  const isVideoOnly = viewMode === 'video';
  const videoStartSec = OPENING_OFFSET; // 純影片模式一律直接由 3.00s Logo 描邊進場，絕不先顯示待機雪花頁！

  const [currentTime, setCurrentTime] = useState(isVideoOnly ? videoStartSec : 0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSleeping, setIsSleeping] = useState(isEmbedMode && isVideoOnly);
  const [snowResetSeed, setSnowResetSeed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [bgmVolume, setBgmVolume] = useState(0.75);
  const [standbyAudioBlocked, setStandbyAudioBlocked] = useState(false);
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoverBottomBar, setHoverBottomBar] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [executives, setExecutives] = useState(DEFAULT_EXECUTIVES);

  const audioRef = useRef(null);
  const standbyAudioRef = useRef(null);
  const rafRef = useRef(null);
  const lastFrameTsRef = useRef(null);
  const stageContainerRef = useRef(null);
  const currentTimeRef = useRef(isVideoOnly ? videoStartSec : 0);
  currentTimeRef.current = currentTime;
  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;
  const bgmVolumeRef = useRef(bgmVolume);
  bgmVolumeRef.current = bgmVolume;

  // 同步 46 秒影片配樂音量與外層導播台音量滑桿連動
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = clamp(bgmVolume * 0.9, 0, 1);
    }
  }, [bgmVolume]);

  useEffect(() => {
    window.__setVideoTime = (sec) => {
      setIsPlaying(false);
      setCurrentTime(clamp(Number(sec) || 0, 0, TOTAL_DURATION));
    };
    window.__videoReady = true;
    return () => {
      delete window.__setVideoTime;
    };
  }, []);

  // 在嵌入導播系統模式下，將首頁播放狀態即時同步給外層 DirectorApp，由外層單一控管暖場音樂（絕無雙軌重疊！）
  useEffect(() => {
    if (!isEmbedMode || isRenderMode) return;
    try {
      window.parent?.postMessage(
        {
          type: 'OPENING_PLAY_STATE',
          isPlaying,
          inStandby: !isPlaying && currentTime < 0.15,
        },
        '*'
      );
    } catch {
      // 忽略跨窗傳訊錯誤
    }
  }, [isEmbedMode, isRenderMode, isPlaying, currentTime < 0.15]);

  // 開場待機首頁專屬暖場聖誕配樂控制（僅於獨立開啟 opening.html 時啟動；嵌入導播系統時交由外層 DirectorApp 統一單一發聲！）
  useEffect(() => {
    const el = standbyAudioRef.current;
    if (!el || isRenderMode) return;
    if (isEmbedMode) {
      if (!el.paused) el.pause();
      setStandbyAudioBlocked(false);
      return;
    }
    const shouldPlayStandby = !isSleeping && !isPlaying && currentTime < 0.15 && !isMuted && bgmVolume > 0.01;
    el.volume = clamp(bgmVolume * 0.85, 0, 1);

    if (shouldPlayStandby) {
      if (el.paused) {
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => setStandbyAudioBlocked(false)).catch((err) => {
            if (err && err.name === 'NotAllowedError') setStandbyAudioBlocked(true);
          });
        }
      }
    } else {
      if (!el.paused) el.pause();
      setStandbyAudioBlocked(false);
    }
  }, [isEmbedMode, isRenderMode, isSleeping, isPlaying, currentTime, isMuted, bgmVolume]);

  // 若瀏覽器尚未互動阻擋首頁自動播放，於任一次點擊或按鍵即刻解鎖暖場聖誕音樂
  useEffect(() => {
    if (!standbyAudioBlocked) return;
    const unlock = () => {
      const el = standbyAudioRef.current;
      if (!el || isSleeping || isPlayingRef.current || currentTimeRef.current >= 0.15 || isMuted) return;
      el.volume = clamp(bgmVolume * 0.85, 0, 1);
      el.play()
        .then(() => setStandbyAudioBlocked(false))
        .catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [standbyAudioBlocked, isSleeping, isMuted, bgmVolume]);

  // 監聽全螢幕狀態與調整最佳投影縮放比例（含 ResizeObserver + fullscreenchange + 120ms 二次校準，杜絕進出全螢幕回彈錯位）
  useEffect(() => {
    if (isRenderMode) {
      setScale(1);
      return;
    }
    let timerId = null;
    let rafId = null;
    const applyScale = () => {
      const fs = Boolean(document.fullscreenElement) || isEmbedMode;
      setIsFullscreen(fs);
      const vw = window.innerWidth;
      const vh = fs ? window.innerHeight : window.innerHeight - 86;
      const s = fs ? Math.min(vw / 1920, vh / 1080) : Math.min(vw / 1920, vh / 1080) * 0.96;
      setScale(Math.max(0.2, s));
    };
    const updateScale = () => {
      applyScale();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyScale);
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(applyScale, 120);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    document.addEventListener('fullscreenchange', updateScale);
    document.addEventListener('webkitfullscreenchange', updateScale);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && stageContainerRef.current) {
      ro = new ResizeObserver(updateScale);
      ro.observe(stageContainerRef.current);
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateScale);
      document.removeEventListener('fullscreenchange', updateScale);
      document.removeEventListener('webkitfullscreenchange', updateScale);
    };
  }, [isRenderMode, isEmbedMode]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameTsRef.current = null;
      return;
    }

    let lastAudioTime = -1;
    let audioStallFrames = 0;

    const tick = (now) => {
      if (lastFrameTsRef.current == null) lastFrameTsRef.current = now;
      const dt = Math.min(0.1, Math.max(0, (now - lastFrameTsRef.current) / 1000));
      lastFrameTsRef.current = now;

      const audio = audioRef.current;
      const audioPlayable =
        audio &&
        !audio.paused &&
        audio.readyState >= 2 &&
        !Number.isNaN(audio.currentTime);

      let useAudioClock = false;
      if (audioPlayable) {
        const at = audio.currentTime;
        if (lastAudioTime >= 0 && Math.abs(at - lastAudioTime) < 0.0005) {
          audioStallFrames += 1;
        } else {
          audioStallFrames = 0;
        }
        lastAudioTime = at;
        // 僅在音訊時鐘確實穩定推進時採信 audio.currentTime；若尚在緩衝或無音訊裝置則自動以 wall-clock 平滑播放，絕不卡白屏！
        if (audioStallFrames < 4 && at > 0) {
          useAudioClock = true;
        }
      } else {
        audioStallFrames = 0;
        lastAudioTime = -1;
      }

      if (useAudioClock) {
        const at = audio.currentTime;
        if (at >= TOTAL_DURATION) {
          setCurrentTime(TOTAL_DURATION);
          setIsPlaying(false);
          audio.pause();
          return;
        }
        setCurrentTime(at);
      } else {
        setCurrentTime((prev) => {
          const next = prev + dt;
          if (next >= TOTAL_DURATION) {
            setIsPlaying(false);
            return TOTAL_DURATION;
          }
          return next;
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const seekTo = useCallback((targetSec, autoPlay = false) => {
    const clamped = clamp(targetSec, 0, TOTAL_DURATION);
    setCurrentTime(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped;
      if (autoPlay) {
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    } else if (autoPlay) {
      setIsPlaying(true);
    }
  }, []);

  const togglePlay = useCallback(() => {
    // 純首頁待機模式（鍵 1）：完全鎖定防止任何點擊／按鍵誤觸播放影片！
    if (isStandbyOnly) return;

    if (isPlaying) {
      setIsPlaying(false);
      if (audioRef.current) audioRef.current.pause();
    } else {
      let startAt = currentTime;
      if (isVideoOnly) {
        if (currentTime < videoStartSec || currentTime >= TOTAL_DURATION - 0.05) {
          startAt = videoStartSec;
        }
      } else {
        // 單頁完整模式：停留在 0.00s 待機主視覺時由 2.38s 橫掃進正片
        if (currentTime >= TOTAL_DURATION - 0.05) {
          startAt = 0;
        } else if (currentTime < 0.15) {
          startAt = 2.38;
        }
      }
      setCurrentTime(startAt);
      if (audioRef.current) {
        audioRef.current.volume = clamp(bgmVolumeRef.current * 0.9, 0, 1);
        audioRef.current.currentTime = startAt;
        audioRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
    }
  }, [isStandbyOnly, isVideoOnly, videoStartSec, isPlaying, currentTime]);

  const toggleFullscreen = useCallback(() => {
    // 嵌入導播系統時，全螢幕統一委派給外層 DirectorApp 控管，杜絕 iframe 單獨全螢幕蓋住導播選單與轉場！
    if (isEmbedMode) {
      try {
        window.parent?.postMessage({ type: 'DIRECTOR_TOGGLE_FULLSCREEN' }, '*');
      } catch {
        // 忽略跨窗錯誤
      }
      return;
    }
    const el = stageContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [isEmbedMode]);

  // 支援現場控台鍵盤快捷鍵：純首頁模式（isStandbyOnly）完全禁用空白鍵與 Enter，100% 杜絕開頭誤觸播片！
  // 嵌入導播系統時若焦點落入 iframe，自動將數字鍵 0~9、-、M 與 F 鍵轉交外層導播系統，保證切景與全螢幕永不失靈！
  useEffect(() => {
    if (isRenderMode) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (isEmbedMode && (/^[0-9=\\-]$/.test(e.key) || e.key === 'm' || e.key === 'M' || e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        try {
          window.parent?.postMessage({ type: 'DIRECTOR_HOTKEY', key: e.key }, '*');
        } catch {
          // 忽略跨窗錯誤
        }
        return;
      }
      if (!isStandbyOnly && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRenderMode, isEmbedMode, isStandbyOnly, togglePlay, toggleFullscreen]);

  // 監聽來自雙螢幕專業導播系統 (DirectorApp) 的即時遠端控制指令
  useEffect(() => {
    const onMessage = (e) => {
      const data = e.data;
      if (!data || data.type !== 'DIRECTOR_OPENING_CMD') return;
      if (typeof data.muted === 'boolean') setIsMuted(data.muted);
      if (typeof data.volume === 'number') setBgmVolume(clamp(data.volume, 0, 1));

      if (data.cmd === 'play-main') {
        if (isStandbyOnly) return; // 純首頁嚴禁觸發播片！
        setIsSleeping(false);
        const minStart = isVideoOnly ? videoStartSec : 2.38;
        const startAt =
          data.fromStart || currentTimeRef.current < minStart || currentTimeRef.current >= TOTAL_DURATION - 0.05
            ? minStart
            : currentTimeRef.current;
        setCurrentTime(startAt);
        if (audioRef.current) {
          if (typeof data.volume === 'number') {
            audioRef.current.volume = clamp(data.volume * 0.9, 0, 1);
          }
          audioRef.current.currentTime = startAt;
          audioRef.current.play().catch(() => {});
        }
        setIsPlaying(true);
      } else if (data.cmd === 'prepare-video') {
        if (!isVideoOnly) return;
        setIsSleeping(false);
        setIsPlaying(false);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = videoStartSec;
        }
        setCurrentTime(videoStartSec);
      } else if (data.cmd === 'reset-standby') {
        if (isVideoOnly) return;
        setIsSleeping(false);
        setIsPlaying(false);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        setCurrentTime(0);
        setSnowResetSeed((s) => s + 1);
      } else if (data.cmd === 'sleep') {
        const hadPlayedVideo = currentTimeRef.current > (isVideoOnly ? videoStartSec + 0.08 : 0.08) || isPlayingRef.current;
        setIsPlaying(false);
        setIsSleeping(true);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = isVideoOnly ? videoStartSec : 0;
        }
        if (standbyAudioRef.current) {
          standbyAudioRef.current.pause();
        }
        if (isVideoOnly) {
          setCurrentTime(videoStartSec);
        } else if (hadPlayedVideo) {
          setCurrentTime(0);
          setSnowResetSeed((s) => s + 1);
        }
      } else if (data.cmd === 'wake') {
        setIsSleeping(false);
        if (isStandbyOnly) {
          setIsPlaying(false);
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          setCurrentTime(0);
        } else if (!isVideoOnly && currentTimeRef.current > 0.08) {
          setIsPlaying(false);
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          setCurrentTime(0);
          setSnowResetSeed((s) => s + 1);
        }
      } else if (data.cmd === 'set-audio') {
        // 已於上方統一同步 muted 與 bgmVolume
      } else if (data.cmd === 'pause') {
        setIsPlaying(false);
        if (audioRef.current) audioRef.current.pause();
      } else if (data.cmd === 'toggle-play') {
        if (isStandbyOnly) return;
        setIsSleeping(false);
        togglePlay();
      } else if (data.cmd === 'toggle-mute') {
        setIsMuted((m) => !m);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isStandbyOnly, isVideoOnly, videoStartSec, togglePlay]);

  // 僅於元件首次掛載時通知外層導播系統一次 READY，避免隨 currentTime 重送導致影片歸零重播！
  useEffect(() => {
    if (!isEmbedMode || isRenderMode) return;
    try {
      window.parent?.postMessage({ type: 'OPENING_READY', viewMode }, '*');
    } catch {
      // 忽略跨窗錯誤
    }
  }, [isEmbedMode, isRenderMode, viewMode]);

  const handleUpdateExec = (idx, field, val) => {
    setExecutives((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
  };

  const handlePhotoUpload = (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    handleUpdateExec(idx, 'photo', url);
  };

  const renderCurrentScene = () => {
    if (currentTime < OPENING_OFFSET) {
      return (
        <SceneStandbyOpening
          t={currentTime}
          isSleeping={isSleeping}
          snowResetSeed={snowResetSeed}
        />
      );
    }
    const relT = currentTime - OPENING_OFFSET;
    if (relT < 2.22) {
      return <Scene00LogoIntro t={relT} isStandbyFrame={!isRenderMode && !isPlaying && relT < 0.02} />;
    }
    if (relT < 5.5) {
      return <Scene01StaggeredIntro t={relT} executives={executives} />;
    }
    if (relT < 38.5) {
      const idx = Math.min(5, Math.floor((relT - 5.5) / 5.5));
      const localT = relT - (5.5 + idx * 5.5);
      return <Scene02And03SingleExecutive localT={localT} exec={executives[idx]} index={idx} />;
    }
    return <Scene04Finale t={relT} executives={executives} />;
  };

  if (isRenderMode) {
    return (
      <div
        style={{
          width: '1920px',
          height: '1080px',
          position: 'fixed',
          left: 0,
          top: 0,
          overflow: 'hidden',
          fontFamily: "'Noto Sans TC', sans-serif",
        }}
      >
        {renderCurrentScene()}
      </div>
    );
  }

  const hideBarInFs = isEmbedMode || (isFullscreen && !hoverBottomBar && !showEditor);

  return (
    <div
      ref={stageContainerRef}
      onMouseMove={(e) => {
        if (!isFullscreen) return;
        const nearBottom = window.innerHeight - e.clientY <= 96;
        setHoverBottomBar(nearBottom);
      }}
      style={{
        width: '100vw',
        height: '100vh',
        background: '#0C0D16',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontFamily: "'Noto Sans TC', sans-serif",
        userSelect: 'none',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <audio
        ref={audioRef}
        src={withBase('assets/opening/christmas_runway_bgm.mp3?v=8')}
        muted={isMuted}
        preload="auto"
      />
      <audio
        ref={standbyAudioRef}
        src={withBase('assets/audio/standby_christmas_bgm.mp3?v=2')}
        loop
        muted={isMuted}
        preload="auto"
      />
      {standbyAudioBlocked && !isSleeping && !isPlaying && currentTime < 0.15 && !isMuted && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            const el = standbyAudioRef.current;
            if (el) {
              el.volume = clamp(bgmVolume * 0.85, 0, 1);
              el.play().then(() => setStandbyAudioBlocked(false)).catch(() => {});
            }
          }}
          style={{
            position: 'fixed',
            right: '24px',
            bottom: '22px',
            zIndex: 120,
            background: 'linear-gradient(90deg, rgba(17,21,66,0.92), rgba(29,32,136,0.92))',
            color: '#FEF3C7',
            border: '1.5px solid #E2B857',
            borderRadius: '999px',
            padding: '10px 20px',
            fontSize: '14px',
            fontWeight: 800,
            letterSpacing: '0.06em',
            cursor: 'pointer',
            boxShadow: '0 10px 28px rgba(0,0,0,0.42)',
          }}
        >
          🔊 點擊啟用首頁聖誕暖場音樂
        </button>
      )}

      <div
        style={{
          flex: 1,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          onClick={isStandbyOnly ? undefined : togglePlay}
          title={isStandbyOnly ? undefined : '點擊畫面或按空白鍵即可播放／暫停長官祝福影片'}
          style={{
            width: '1920px',
            height: '1080px',
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
            position: 'relative',
            boxShadow: isFullscreen ? 'none' : '0 30px 100px rgba(0,0,0,0.75)',
            cursor: isStandbyOnly ? 'default' : isFullscreen && isPlaying ? 'none' : 'pointer',
            flexShrink: 0,
          }}
        >
          {renderCurrentScene()}
        </div>
      </div>

      {/* 底部繁體中文導播驗收控制列（全螢幕投影時自動隱藏，滑鼠移至底部才浮現） */}
      <div
        style={{
          width: '100%',
          background: 'rgba(18, 19, 32, 0.96)',
          borderTop: '1px solid #2A2C40',
          padding: '10px 24px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          zIndex: 90,
          position: isFullscreen ? 'fixed' : 'relative',
          left: 0,
          bottom: 0,
          transform: hideBarInFs ? 'translateY(110%)' : 'translateY(0)',
          transition: 'transform 0.28s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span
            style={{
              color: '#FFFFFF',
              fontFamily: 'Inter, monospace',
              fontSize: '14px',
              fontWeight: 700,
              minWidth: '116px',
            }}
          >
            {currentTime.toFixed(2)}秒 / {TOTAL_DURATION.toFixed(2)}秒
          </span>
          <input
            type="range"
            min={0}
            max={TOTAL_DURATION}
            step={0.01}
            value={currentTime}
            onChange={(e) => seekTo(parseFloat(e.target.value), false)}
            style={{ flex: 1, accentColor: BRAND_RED, cursor: 'pointer', height: '6px' }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={togglePlay}
              style={{
                background: BRAND_RED,
                color: '#FFFFFF',
                border: 'none',
                padding: '7px 18px',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                letterSpacing: '0.08em',
              }}
            >
              {isPlaying ? '⏸ 暫停' : currentTime < 0.15 ? '▶ 點擊開始活動正片' : '▶ 繼續播放'}
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                if (audioRef.current) {
                  audioRef.current.pause();
                  audioRef.current.currentTime = 0;
                }
                setCurrentTime(0);
                setSnowResetSeed((s) => s + 1);
              }}
              style={{
                background: '#222438',
                color: '#FFFFFF',
                border: '1px solid #383B5A',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ⌂ 回到開場待機畫面
            </button>
            <button
              onClick={() => seekTo(0, true)}
              style={{
                background: '#222438',
                color: '#FFFFFF',
                border: '1px solid #383B5A',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ↺ 含開場完整播放
            </button>
            <button
              onClick={() => setIsMuted((m) => !m)}
              style={{
                background: '#222438',
                color: '#FFFFFF',
                border: '1px solid #383B5A',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isMuted ? '🔇 已靜音' : '🔊 聖誕配樂開'}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => setShowEditor((s) => !s)}
              style={{
                background: '#222438',
                color: '#FFFFFF',
                border: '1px solid #383B5A',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ✎ 替換主管照片與祝福詞
            </button>
            <button
              onClick={toggleFullscreen}
              style={{
                background: '#222438',
                color: '#FFFFFF',
                border: '1px solid #383B5A',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isFullscreen ? '⛶ 退出全螢幕' : '⛶ 全螢幕大螢幕待機'}
            </button>
            <a
              href={withBase('assets/opening/2026_AVer_耶誕活動_主管祝福開場影片.mp4?v=7')}
              download="2026_AVer_耶誕活動_主管祝福開場影片.mp4"
              style={{
                background: BRAND_BLUE,
                color: '#FFFFFF',
                textDecoration: 'none',
                padding: '7px 16px',
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              ⬇ 下載正式影片檔
            </a>
          </div>
        </div>
      </div>

      {showEditor && (
        <div
          style={{
            position: 'fixed',
            right: 0,
            top: 0,
            bottom: '88px',
            width: '400px',
            background: '#161826',
            borderLeft: '1px solid #2E314A',
            color: '#FFFFFF',
            padding: '20px',
            overflowY: 'auto',
            zIndex: 95,
            boxShadow: '-16px 0 40px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>替換正式版照片與祝福文字</h3>
            <button
              onClick={() => setShowEditor(false)}
              style={{ background: 'transparent', color: '#AAA', border: 'none', fontSize: '18px', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          {executives.map((ex, idx) => (
            <div
              key={ex.id}
              style={{
                background: '#1F2236',
                padding: '12px',
                marginBottom: '12px',
                borderLeft: `3px solid ${BRAND_RED}`,
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', marginBottom: '8px' }}>
                第 {ex.id} 位主管
              </div>
              <input
                type="text"
                value={ex.name}
                onChange={(e) => handleUpdateExec(idx, 'name', e.target.value)}
                placeholder="姓名與職稱"
                style={{ width: '100%', marginBottom: '6px', padding: '6px 8px', background: '#121320', color: '#FFF', border: '1px solid #353855' }}
              />
              <input
                type="text"
                value={ex.line1}
                onChange={(e) => handleUpdateExec(idx, 'line1', e.target.value)}
                placeholder="第一行祝福"
                style={{ width: '100%', marginBottom: '6px', padding: '6px 8px', background: '#121320', color: '#FFF', border: '1px solid #353855' }}
              />
              <input
                type="text"
                value={ex.line2}
                onChange={(e) => handleUpdateExec(idx, 'line2', e.target.value)}
                placeholder="第二行祝福"
                style={{ width: '100%', marginBottom: '8px', padding: '6px 8px', background: '#121320', color: '#FFF', border: '1px solid #353855' }}
              />
              <label style={{ fontSize: '12px', color: '#CCC', display: 'block' }}>
                更換持卡實拍照：
                <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(idx, e)} style={{ marginTop: '4px', width: '100%' }} />
              </label>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
