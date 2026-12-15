import React, { useEffect, useState } from 'react';

const BRAND_RED = '#E60012';
const BRAND_BLUE = '#1D2088';
const INK_NAVY = '#111542';
const PINE_DEEP = '#0D3326';
const PINE_DARK = '#134232';
const PINE_MID = '#1F654C';
const PINE_LIGHT = '#358969';
const CREAM_WHITE = '#F6F1E7';
const CHAMPAGNE_GOLD = '#E2B857';
const GOLD_BRIGHT = '#F7DE8A';

const AVER_PATH_A =
  'M 163.341 -331.537 L 160.335 -366.992 L 160.087 -366.992 L 143.337 -331.537 Z M 196.104 -294.924 L 166.600 -294.924 L 165.256 -310.870 L 133.517 -310.870 L 125.941 -294.924 L 93.509 -294.924 L 148.533 -392.316 L 180.627 -392.316 Z';
const AVER_PATH_R =
  'M 395.256 -372.906 C 391.132 -372.906 387.342 -371.758 383.887 -369.454 C 380.444 -367.160 376.436 -362.626 371.895 -355.869 L 371.605 -356.148 L 374.975 -371.174 L 347.598 -371.174 L 344.849 -358.231 C 349.780 -350.966 352.679 -342.196 352.679 -332.742 C 352.679 -316.950 344.621 -303.053 332.379 -294.914 L 360.677 -294.914 L 366.722 -323.448 C 368.629 -332.306 371.343 -338.763 374.843 -342.799 C 378.336 -346.806 382.896 -348.817 388.507 -348.817 C 390.263 -348.817 392.291 -348.567 394.536 -348.029 L 405.320 -370.602 C 401.721 -372.138 398.365 -372.906 395.256 -372.906';
const AVER_PATH_V =
  'M 261.850 -332.742 C 261.850 -352.757 274.789 -369.737 292.747 -375.786 L 302.036 -392.316 L 269.417 -392.316 L 234.941 -322.952 L 234.683 -322.952 L 225.981 -392.316 L 196.075 -392.316 L 214.811 -294.924 L 247.372 -294.924 L 262.969 -322.727 C 262.250 -325.956 262.250 -329.300 261.850 -332.742';
const AVER_PATH_E =
  'M 278.831 -334.398 C 278.798 -334.349 278.763 -334.300 278.733 -334.262 L 278.727 -334.229 C 278.704 -334.629 278.727 -335.010 278.733 -335.397 C 278.704 -347.098 287.817 -357.582 300.558 -359.710 C 301.150 -359.809 301.733 -359.883 302.325 -359.944 C 302.900 -359.982 303.464 -360.020 304.035 -360.020 C 309.660 -360.069 314.482 -358.085 317.960 -354.711 C 320.047 -352.921 321.541 -350.412 322.037 -347.465 C 323.138 -340.872 319.131 -335.864 312.625 -334.776 C 310.203 -334.355 306.352 -335.427 304.094 -337.314 C 303.891 -337.468 303.510 -337.782 303.510 -337.782 C 303.144 -338.169 302.771 -338.511 302.374 -338.820 C 299.280 -342.303 294.546 -344.139 289.633 -343.324 C 284.519 -342.469 280.518 -338.926 278.831 -334.398 M 341.683 -318.107 C 336.408 -309.949 327.173 -304.143 316.272 -303.199 C 302.374 -302.002 289.819 -309.025 284.131 -319.928 C 283.460 -321.053 282.925 -322.222 282.699 -323.545 C 282.638 -323.885 282.575 -324.216 282.548 -324.567 L 282.548 -324.604 C 282.548 -324.654 282.537 -324.683 282.524 -324.712 C 282.061 -330.195 286.116 -335.010 291.591 -335.495 C 295.266 -335.796 298.650 -334.058 300.617 -331.213 C 300.692 -331.090 300.772 -330.973 300.856 -330.857 C 300.894 -330.768 300.955 -330.691 301.000 -330.614 L 301.000 -330.623 C 305.390 -324.226 313.010 -320.288 321.311 -321.018 C 333.559 -322.065 342.635 -332.861 341.577 -345.115 C 341.427 -346.865 341.072 -348.547 340.542 -350.141 C 340.542 -350.167 340.516 -350.199 340.516 -350.229 C 340.425 -350.469 340.347 -350.694 340.260 -350.939 C 340.151 -351.239 340.035 -351.541 339.934 -351.832 C 339.900 -351.853 339.900 -351.882 339.900 -351.908 C 339.524 -352.795 339.102 -353.660 338.599 -354.497 C 337.959 -355.597 337.200 -356.648 336.381 -357.608 L 336.381 -357.619 C 328.668 -366.732 316.795 -372.109 303.978 -371.002 C 283.015 -369.190 267.474 -350.714 269.280 -329.747 C 271.100 -308.849 289.446 -293.350 310.318 -295.042 C 324.821 -296.307 336.660 -305.710 341.865 -318.388 C 341.805 -318.291 341.749 -318.196 341.683 -318.107';

/**
 * 原廠 1_AVer Standard Logo.ai 純向量標誌元件（抗鋸齒幾何精準呈現）
 */
export function AverBrandSvg({ whiteMode = false, width = 220 }) {
  const blueColor = whiteMode ? '#FFFFFF' : BRAND_BLUE;
  const redColor = whiteMode ? '#FFFFFF' : BRAND_RED;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="74 -412 352 138"
      shapeRendering="geometricPrecision"
      style={{ width: `${width}px`, height: 'auto', display: 'block', overflow: 'visible' }}
    >
      <path fill={blueColor} d={AVER_PATH_A} />
      <path fill={blueColor} d={AVER_PATH_V} />
      <path fill={redColor} d={AVER_PATH_E} />
      <path fill={blueColor} d={AVER_PATH_R} />
    </svg>
  );
}

/**
 * 企劃簡報升級版純向量聖誕裝飾（一）：
 * 雙面全對稱零裁切「完整立於地面立體聖誕樹」
 * 含雙層柔和落地陰影、溫潤胡桃木樹幹、五層上窄下寬立體松葉、五道繞樹暖金燈串、
 * 立體彩球、冬青紅果、樹頂大金星，以及五組微晃經典垂釣（紅金雪花球、暖金八角星與三組紅絲絨雙金鈴鐺）
 */
export function StandingChristmasTreeSvg({ x = 1686, y = 854, scale = 0.78, idPrefix = 'tree', animate = true }) {
  const shadowId = `${idPrefix}-treeShadow`;
  const trunkId = `${idPrefix}-trunkGrad`;
  const bellId = `${idPrefix}-goldBell`;
  const swayCls = animate ? 'anim-sway-gentle' : undefined;

  const renderVelvetBellCluster = (bellScale = 0.58) => (
    <g transform={`translate(0, 42) scale(${bellScale})`}>
      <g transform="translate(-14, 16) rotate(16)">
        <path
          d="M -16 24 C -16 4 -10 -10 0 -10 C 10 -10 16 4 16 24 L 22 32 C 12 37 -12 37 -22 32 Z"
          fill={`url(#${bellId})`}
          stroke="#7A520D"
          strokeWidth="2.3"
        />
        <circle cx="0" cy="34" r="6" fill="#F4CC68" stroke="#7A520D" strokeWidth="1.8" />
      </g>
      <g transform="translate(14, 16) rotate(-16)">
        <path
          d="M -16 24 C -16 4 -10 -10 0 -10 C 10 -10 16 4 16 24 L 22 32 C 12 37 -12 37 -22 32 Z"
          fill={`url(#${bellId})`}
          stroke="#7A520D"
          strokeWidth="2.3"
        />
        <circle cx="0" cy="34" r="6" fill="#F4CC68" stroke="#7A520D" strokeWidth="1.8" />
      </g>
      <path d="M -6 2 L -44 22 L -34 28 L -40 38 L -4 14 Z" fill={BRAND_RED} stroke="#66050D" strokeWidth="2.2" />
      <path d="M 6 2 L 44 22 L 34 28 L 40 38 L 4 14 Z" fill={BRAND_RED} stroke="#66050D" strokeWidth="2.2" />
      <path d="M -2 -2 C -20 -20 -46 -18 -42 2 C -38 16 -16 14 -2 4 Z" fill={BRAND_RED} stroke="#66050D" strokeWidth="2.3" />
      <path d="M 2 -2 C 20 -20 46 -18 42 2 C 38 16 16 14 2 4 Z" fill={BRAND_RED} stroke="#66050D" strokeWidth="2.3" />
      <circle cx="0" cy="0" r="8" fill="#D40010" stroke="#66050D" strokeWidth="2" />
    </g>
  );

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <defs>
        <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#070B1F" stopOpacity="0.44" />
          <stop offset="55%" stopColor="#070B1F" stopOpacity="0.20" />
          <stop offset="100%" stopColor="#070B1F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={trunkId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#482712" />
          <stop offset="48%" stopColor="#7E4D2B" />
          <stop offset="100%" stopColor="#3A1F0D" />
        </linearGradient>
        <linearGradient id={bellId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2B8" />
          <stop offset="48%" stopColor="#E5B74B" />
          <stop offset="100%" stopColor="#9A6814" />
        </linearGradient>
      </defs>

      {/* 1. 雙層柔和落地橢圓地面陰影 */}
      <ellipse cx="0" cy="6" rx="236" ry="34" fill={`url(#${shadowId})`} />
      <ellipse cx="0" cy="1" rx="112" ry="15" fill="rgba(8, 12, 34, 0.30)" />

      {/* 2. 溫潤立體胡桃木樹幹（紮根於地面陰影中央） */}
      <path
        d="M -36 -112 L 36 -112 L 46 -2 Q 0 12 -46 -2 Z"
        fill={`url(#${trunkId})`}
        stroke="#2C1609"
        strokeWidth="2.4"
      />
      <path d="M -14 -106 L -18 -6" stroke="rgba(255,220,180,0.24)" strokeWidth="4.5" strokeLinecap="round" />

      {/* 3. 第 5 層（最寬飽滿底擺松葉：±272） */}
      <path
        d="M 0 -326 Q -134 -236 -272 -116 Q -200 -82 -136 -108 Q -150 -68 -50 -78 Q 0 -60 50 -78 Q 150 -68 136 -108 Q 200 -82 272 -116 Q 134 -236 0 -326 Z"
        fill="#0A2B20"
      />
      <path
        d="M 0 -320 Q -124 -234 -252 -124 Q -180 -96 -120 -118 Q -130 -82 -42 -90 Q 0 -76 42 -90 Q 130 -82 120 -118 Q 180 -96 252 -124 Q 124 -234 0 -320 Z"
        fill={PINE_DARK}
      />
      <path
        d="M 0 -312 Q -98 -236 -188 -144 Q -122 -126 -64 -140 Q 0 -122 64 -140 Q 122 -126 188 -144 Q 98 -236 0 -312 Z"
        fill={PINE_MID}
        opacity="0.92"
      />

      {/* 4. 第 4 層（中下層傘狀松葉：±230） */}
      <path
        d="M 0 -448 Q -112 -360 -230 -248 Q -168 -218 -112 -242 Q -124 -206 -42 -216 Q 0 -202 42 -216 Q 124 -206 112 -242 Q 168 -218 230 -248 Q 112 -360 0 -448 Z"
        fill="#0B2E22"
      />
      <path
        d="M 0 -442 Q -102 -360 -212 -256 Q -150 -230 -96 -250 Q -106 -218 -34 -226 Q 0 -214 34 -226 Q 106 -218 96 -250 Q 150 -230 212 -256 Q 102 -360 0 -442 Z"
        fill="#154B38"
      />
      <path
        d="M 0 -434 Q -80 -360 -158 -274 Q -100 -258 -52 -270 Q 0 -254 52 -270 Q 100 -258 158 -274 Q 80 -360 0 -434 Z"
        fill="#226E53"
        opacity="0.92"
      />

      {/* 5. 第 3 層（中層傘狀松葉：±188） */}
      <path
        d="M 0 -562 Q -92 -478 -188 -378 Q -136 -352 -90 -372 Q -98 -340 -32 -350 Q 0 -338 32 -350 Q 98 -340 90 -372 Q 136 -352 188 -378 Q 92 -478 0 -562 Z"
        fill="#0C3124"
      />
      <path
        d="M 0 -556 Q -84 -478 -172 -386 Q -122 -362 -78 -380 Q -84 -352 -26 -360 Q 0 -348 26 -360 Q 84 -352 78 -380 Q 122 -362 172 -386 Q 84 -478 0 -556 Z"
        fill="#18543F"
      />
      <path
        d="M 0 -548 Q -64 -478 -128 -402 Q -80 -388 -40 -398 Q 0 -384 40 -398 Q 80 -388 128 -402 Q 64 -478 0 -548 Z"
        fill="#277C5D"
        opacity="0.92"
      />

      {/* 6. 第 2 層（中上層傘狀松葉：±146） */}
      <path
        d="M 0 -664 Q -70 -594 -146 -504 Q -104 -482 -68 -498 Q -74 -472 -22 -480 Q 0 -470 22 -480 Q 74 -472 68 -498 Q 104 -482 146 -504 Q 70 -594 0 -664 Z"
        fill="#0E3629"
      />
      <path
        d="M 0 -658 Q -64 -594 -132 -512 Q -92 -492 -58 -506 Q -62 -482 -18 -490 Q 0 -480 18 -490 Q 62 -482 58 -506 Q 92 -492 132 -512 Q 64 -594 0 -658 Z"
        fill="#1C5F47"
      />
      <path
        d="M 0 -650 Q -50 -594 -98 -526 Q -60 -514 -28 -522 Q 0 -510 28 -522 Q 60 -514 98 -526 Q 50 -594 0 -650 Z"
        fill="#2D8B68"
        opacity="0.92"
      />

      {/* 7. 第 1 層（最窄樹頂冠層松葉：±104） */}
      <path
        d="M 0 -758 Q -52 -704 -104 -630 Q -70 -614 -40 -626 Q -38 -608 0 -614 Q 38 -608 40 -626 Q 70 -614 104 -630 Q 52 -704 0 -758 Z"
        fill="#103C2D"
      />
      <path
        d="M 0 -752 Q -46 -704 -92 -638 Q -58 -624 -30 -634 Q 0 -624 30 -634 Q 58 -624 92 -638 Q 46 -704 0 -752 Z"
        fill="#206B50"
      />
      <path
        d="M 0 -744 Q -30 -704 -62 -650 Q -30 -642 0 -648 Q 30 -642 62 -650 Q 30 -704 0 -744 Z"
        fill="#349A74"
        opacity="0.92"
      />

      {/* 8. 雙側對稱精緻松針亮脈線條 */}
      <g stroke="#58B690" strokeWidth="2.1" strokeLinecap="round" opacity="0.56">
        <line x1="-2" y1="-724" x2="-66" y2="-648" />
        <line x1="2" y1="-724" x2="66" y2="-648" />
        <line x1="-2" y1="-630" x2="-104" y2="-526" />
        <line x1="2" y1="-630" x2="104" y2="-526" />
        <line x1="-2" y1="-522" x2="-144" y2="-402" />
        <line x1="2" y1="-522" x2="144" y2="-402" />
        <line x1="-2" y1="-406" x2="-182" y2="-272" />
        <line x1="2" y1="-406" x2="182" y2="-272" />
        <line x1="-2" y1="-282" x2="-216" y2="-142" />
        <line x1="2" y1="-282" x2="216" y2="-142" />
      </g>

      {/* 9. 五道橫貫全樹身的暖金燈串與發光微燈泡 */}
      <g fill="none" stroke={GOLD_BRIGHT} strokeWidth="2.5" strokeLinecap="round" opacity="0.88">
        <path d="M -82 -634 Q 0 -610 82 -634" />
        <path d="M -120 -510 Q 0 -468 120 -510" />
        <path d="M -162 -386 Q 0 -334 162 -386" />
        <path d="M -202 -258 Q 0 -198 202 -258" />
        <path d="M -240 -126 Q 0 -64 240 -126" />
      </g>
      <g fill="#FFF7D0">
        <circle cx="-54" cy="-625" r="3.6" /><circle cx="0" cy="-618" r="4.2" /><circle cx="54" cy="-625" r="3.6" />
        <circle cx="-86" cy="-498" r="3.8" /><circle cx="-32" cy="-484" r="4.2" /><circle cx="32" cy="-484" r="4.2" /><circle cx="86" cy="-498" r="3.8" />
        <circle cx="-118" cy="-372" r="4.0" /><circle cx="-56" cy="-354" r="4.2" /><circle cx="0" cy="-348" r="4.5" /><circle cx="56" cy="-354" r="4.2" /><circle cx="118" cy="-372" r="4.0" />
        <circle cx="-154" cy="-242" r="4.2" /><circle cx="-84" cy="-222" r="4.2" /><circle cx="0" cy="-214" r="4.6" /><circle cx="84" cy="-222" r="4.2" /><circle cx="154" cy="-242" r="4.2" />
        <circle cx="-186" cy="-110" r="4.2" /><circle cx="-106" cy="-90" r="4.4" /><circle cx="0" cy="-82" r="4.8" /><circle cx="106" cy="-90" r="4.4" /><circle cx="186" cy="-110" r="4.2" />
      </g>

      {/* 10. 雙側樹身立體裝飾彩球與冬青紅莓果 */}
      <g>
        <circle cx="-36" cy="-540" r="11.5" fill={BRAND_RED} stroke={CHAMPAGNE_GOLD} strokeWidth="2" />
        <circle cx="-39.5" cy="-543.5" r="2.8" fill="#FFFFFF" opacity="0.65" />
        <circle cx="48" cy="-534" r="12" fill={CHAMPAGNE_GOLD} stroke="#FFF3C4" strokeWidth="2" />
        <circle cx="44.5" cy="-537.5" r="2.8" fill="#FFFFFF" opacity="0.72" />

        <circle cx="-62" cy="-444" r="13" fill={CHAMPAGNE_GOLD} stroke="#FFF3C4" strokeWidth="2" />
        <circle cx="-66" cy="-448" r="3.0" fill="#FFFFFF" opacity="0.72" />
        <circle cx="-8" cy="-412" r="13.5" fill={BRAND_RED} stroke={CHAMPAGNE_GOLD} strokeWidth="2.2" />
        <path d="M -8 -420 L -8 -404 M -16 -412 L 0 -412" stroke="rgba(255,255,255,0.75)" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="-12.5" cy="-416.5" r="3.0" fill="#FFFFFF" opacity="0.6" />

        <circle cx="-74" cy="-332" r="14.5" fill={BRAND_RED} stroke={CHAMPAGNE_GOLD} strokeWidth="2.2" />
        <path d="M -74 -341 L -74 -323 M -83 -332 L -65 -332" stroke="rgba(255,255,255,0.75)" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="-79" cy="-337" r="3.0" fill="#FFFFFF" opacity="0.6" />
        <circle cx="82" cy="-336" r="14.5" fill={BRAND_BLUE} stroke={GOLD_BRIGHT} strokeWidth="2.2" />
        <circle cx="77.5" cy="-340.5" r="3.0" fill="#FFFFFF" opacity="0.72" />

        <circle cx="-112" cy="-168" r="14.5" fill={BRAND_BLUE} stroke={GOLD_BRIGHT} strokeWidth="2.0" />
        <circle cx="-116" cy="-172" r="3.0" fill="#FFFFFF" opacity="0.7" />
        <circle cx="14" cy="-146" r="15.5" fill={BRAND_RED} stroke={CHAMPAGNE_GOLD} strokeWidth="2.2" />
        <path
          d="M 14 -156 L 14 -136 M 4 -146 L 24 -146 M 7 -153 L 21 -139 M 21 -153 L 7 -139"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="9" cy="-151" r="3.2" fill="#FFFFFF" opacity="0.58" />
        <circle cx="122" cy="-166" r="14" fill={CHAMPAGNE_GOLD} stroke="#FFF3C4" strokeWidth="2.0" />
        <circle cx="118" cy="-170" r="3.0" fill="#FFFFFF" opacity="0.72" />

        <circle cx="16" cy="-680" r="6.0" fill={BRAND_RED} />
        <circle cx="25" cy="-673" r="5.5" fill="#B91C1C" />
        <circle cx="14" cy="-668" r="5.5" fill={BRAND_RED} />
        <circle cx="14" cy="-682" r="1.6" fill="#FFFFFF" opacity="0.78" />
        <circle cx="-22" cy="-352" r="6.5" fill={BRAND_RED} />
        <circle cx="-32" cy="-344" r="5.8" fill="#B91C1C" />
        <circle cx="-20" cy="-339" r="5.8" fill={BRAND_RED} />
        <circle cx="-24" cy="-354" r="1.7" fill="#FFFFFF" opacity="0.78" />
        <circle cx="90" cy="-374" r="6.5" fill={BRAND_RED} />
        <circle cx="100" cy="-366" r="5.8" fill="#B91C1C" />
        <circle cx="88" cy="-361" r="5.8" fill={BRAND_RED} />
        <circle cx="88" cy="-376" r="1.7" fill="#FFFFFF" opacity="0.78" />
      </g>

      {/* 11. 經典垂釣一（頂冠左側）：原版紅金雪花聖誕球 */}
      <g transform="translate(-26, -674)">
        <g className={swayCls}>
          <line x1="0" y1="0" x2="0" y2="24" stroke={CHAMPAGNE_GOLD} strokeWidth="2.2" />
          <rect x="-6.5" y="20" width="13" height="8" rx="2" fill={CHAMPAGNE_GOLD} />
          <circle cx="0" cy="44" r="18" fill={BRAND_RED} stroke={CHAMPAGNE_GOLD} strokeWidth="2.4" />
          <path
            d="M 0 33 L 0 55 M -11 44 L 11 44 M -7.5 36.5 L 7.5 51.5 M 7.5 36.5 L -7.5 51.5"
            stroke="rgba(255,255,255,0.84)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="-5.5" cy="37" r="3.0" fill="#FFFFFF" opacity="0.55" />
        </g>
      </g>

      {/* 12. 經典垂釣二（頂冠右側）：暖金八角星 */}
      <g transform="translate(56, -666)">
        <g className={swayCls} style={animate ? { animationDelay: '0.4s' } : undefined}>
          <line x1="0" y1="0" x2="0" y2="26" stroke={CHAMPAGNE_GOLD} strokeWidth="2.0" />
          <path
            d="M 0 14 L 5.0 27 L 18 32 L 5.0 37 L 0 50 L -5.0 37 L -18 32 L -5.0 27 Z"
            fill={GOLD_BRIGHT}
            stroke="#C58E22"
            strokeWidth="1"
          />
        </g>
      </g>

      {/* 13. 經典垂釣三（中左樹身）：經典紅絲絨蝴蝶結雙金鈴鐺 */}
      <g transform="translate(-118, -488)">
        <g className={swayCls} style={animate ? { animationDelay: '0.75s' } : undefined}>
          <line x1="0" y1="0" x2="0" y2="34" stroke={CHAMPAGNE_GOLD} strokeWidth="2.2" />
          {renderVelvetBellCluster(0.58)}
        </g>
      </g>

      {/* 14. 經典垂釣四（中下樹身，精準落於卡片底邊以下）：經典紅絲絨蝴蝶結雙金鈴鐺 */}
      <g transform="translate(20, -250)">
        <g className={swayCls} style={animate ? { animationDelay: '1.1s' } : undefined}>
          <line x1="0" y1="0" x2="0" y2="34" stroke={CHAMPAGNE_GOLD} strokeWidth="2.2" />
          {renderVelvetBellCluster(0.58)}
        </g>
      </g>

      {/* 15. 經典垂釣五（底擺最右梢，與右畫框保持呼吸距零裁切）：經典紅絲絨蝴蝶結雙金鈴鐺 */}
      <g transform="translate(242, -120)">
        <g className={swayCls} style={animate ? { animationDelay: '0.85s' } : undefined}>
          <line x1="0" y1="0" x2="0" y2="42" stroke={CHAMPAGNE_GOLD} strokeWidth="2.2" />
          <g transform="translate(0, 8)">{renderVelvetBellCluster(0.58)}</g>
        </g>
      </g>

      {/* 16. 閃耀暖金樹頂大星 */}
      <g transform="translate(0, -768)">
        <circle cx="0" cy="0" r="36" fill={GOLD_BRIGHT} opacity="0.28" />
        <polygon
          points="0,-28 7.5,-8 28,-8 11.5,4 17.5,24 0,12 -17.5,24 -11.5,4 -28,-8 -7.5,-8"
          fill={GOLD_BRIGHT}
          stroke="#B7791F"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="0" r="6" fill="#FFFFFF" opacity="0.94" />
      </g>
    </g>
  );
}

/**
 * 企劃簡報同款純向量精繪（二）：
 * 立體紅絲絨大蝴蝶結 × 鋸齒冬青葉 × 晶瑩紅莓果 × 金色雙鈴鐺（參考圖 3 精細重繪！）
 */
export function VelvetRibbonBells({ x = 0, y = 0, scale = 1, animate = true, idPrefix = '' }) {
  const goldId = `${idPrefix}velvetBellGold`;
  const redId = `${idPrefix}velvetRibbonRed`;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF0B3" />
          <stop offset="45%" stopColor="#E5B74B" />
          <stop offset="100%" stopColor="#A87418" />
        </linearGradient>
        <linearGradient id={redId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F02430" />
          <stop offset="55%" stopColor="#C40D1B" />
          <stop offset="100%" stopColor="#7F0711" />
        </linearGradient>
      </defs>

      {/* 上方兩片立體鋸齒冬青綠葉 */}
      <g stroke={PINE_DEEP} strokeWidth="1.8" strokeLinejoin="round">
        <path
          d="M 0 -6 C -10 -16 -24 -22 -26 -38 C -16 -34 -8 -36 -4 -44 C 0 -30 4 -18 0 -6 Z"
          fill={PINE_MID}
        />
        <path
          d="M 0 -6 C 10 -16 24 -22 26 -38 C 16 -34 8 -36 4 -44 C 0 -30 -4 -18 0 -6 Z"
          fill="#267355"
        />
        <path d="M -2 -10 L -16 -32 M 2 -10 L 16 -32" stroke="#62B390" strokeWidth="1.4" />
      </g>

      {/* 下方成對立體金色雙鈴鐺（內帶金屬光澤、鈴口深影與金鈴舌，微幅輕擺） */}
      <g className={animate ? 'anim-sway-gentle' : ''}>
        {/* 左金鈴 */}
        <g transform="translate(-14, 18) rotate(18)">
          <path
            d="M -16 24 C -16 4 -10 -10 0 -10 C 10 -10 16 4 16 24 L 22 32 C 12 37 -12 37 -22 32 Z"
            fill={`url(#${goldId})`}
            stroke="#7A520D"
            strokeWidth="2"
          />
          <ellipse cx="0" cy="32" rx="19" ry="5.5" fill="#5E3C06" />
          <circle cx="0" cy="34" r="6" fill="#F4CC68" stroke="#7A520D" strokeWidth="1.6" />
          <path d="M -8 2 C -9 10 -11 18 -13 24" stroke="#FFF8D6" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
        </g>

        {/* 右金鈴 */}
        <g transform="translate(14, 18) rotate(-18)">
          <path
            d="M -16 24 C -16 4 -10 -10 0 -10 C 10 -10 16 4 16 24 L 22 32 C 12 37 -12 37 -22 32 Z"
            fill={`url(#${goldId})`}
            stroke="#7A520D"
            strokeWidth="2"
          />
          <ellipse cx="0" cy="32" rx="19" ry="5.5" fill="#5E3C06" />
          <circle cx="0" cy="34" r="6" fill="#F4CC68" stroke="#7A520D" strokeWidth="1.6" />
          <path d="M -6 0 C -7 8 -9 16 -10 23" stroke="#FFF8D6" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
        </g>
      </g>

      {/* 下方兩片小冬青托葉 */}
      <path d="M 0 2 L -14 14 L -4 20 Z" fill={PINE_DARK} stroke={PINE_DEEP} strokeWidth="1.4" />
      <path d="M 0 2 L 14 14 L 4 20 Z" fill={PINE_MID} stroke={PINE_DEEP} strokeWidth="1.4" />

      {/* 雙側紅絲絨燕尾飄帶 */}
      <path
        d="M -6 2 L -46 22 L -36 28 L -42 38 L -4 14 Z"
        fill={`url(#${redId})`}
        stroke="#66050D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M 6 2 L 46 22 L 36 28 L 42 38 L 4 14 Z"
        fill={`url(#${redId})`}
        stroke="#66050D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* 雙層立體飽滿紅絲絨蝴蝶結耳 */}
      <path
        d="M -2 -2 C -20 -20 -46 -18 -42 2 C -38 16 -16 14 -2 4 Z"
        fill={`url(#${redId})`}
        stroke="#66050D"
        strokeWidth="2"
      />
      <path
        d="M 2 -2 C 20 -20 46 -18 42 2 C 38 16 16 14 2 4 Z"
        fill={`url(#${redId})`}
        stroke="#66050D"
        strokeWidth="2"
      />
      {/* 絲絨亮紅摺皺高光 */}
      <path d="M -8 -3 C -20 -12 -33 -10 -34 0" fill="none" stroke="#FF7A84" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      <path d="M 8 -3 C 20 -12 33 -10 34 0" fill="none" stroke="#FF7A84" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />

      {/* 蝴蝶結中央三顆晶瑩紅莓果 */}
      <circle cx="-6" cy="-4" r="6.5" fill="#E60012" stroke="#66050D" strokeWidth="1.5" />
      <circle cx="6" cy="-3" r="6.5" fill="#D40010" stroke="#66050D" strokeWidth="1.5" />
      <circle cx="0" cy="-12" r="6.8" fill="#F01828" stroke="#66050D" strokeWidth="1.5" />
      <circle cx="-8" cy="-6" r="2" fill="#FFFFFF" opacity="0.8" />
      <circle cx="4" cy="-5" r="2" fill="#FFFFFF" opacity="0.8" />
      <circle cx="-2" cy="-14" r="2.2" fill="#FFFFFF" opacity="0.85" />
    </g>
  );
}

/**
 * 企劃簡報純向量精繪（三）：
 * 奢華立體聖誕花圈 × 暖金絲帶 × 紅果金飾球 × 頂部/底部紅絲絨大蝴蝶結金鈴
 */
export function ChristmasWreathSvg({ x = 0, y = 0, scale = 1, animate = true, idPrefix = '' }) {
  const leafAngles = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const berryAngles = [20, 75, 130, 195, 250, 315];

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      style={{ filter: 'drop-shadow(0 8px 12px rgba(17, 21, 66, 0.22))' }}
    >
      {/* 花圈底層深松綠冬青葉環 */}
      {leafAngles.map((deg, i) => (
        <g key={`d-${i}`} transform={`rotate(${deg}) translate(0, -84)`}>
          <path
            d="M 0 -20 C 16 -12 24 4 12 20 C 0 14 -12 20 -18 6 C -22 -6 -10 -16 0 -20 Z"
            fill={i % 2 === 0 ? PINE_DEEP : PINE_DARK}
            stroke="#08241A"
            strokeWidth="1.4"
          />
        </g>
      ))}

      {/* 花圈前層交錯翠綠鋸齒葉環 */}
      {leafAngles.map((deg, i) => (
        <g key={`f-${i}`} transform={`rotate(${deg + 11}) translate(0, -82)`}>
          <path
            d="M 0 -18 C 12 -10 18 4 8 16 C 0 10 -8 16 -14 4 C -16 -6 -8 -14 0 -18 Z"
            fill={i % 2 === 0 ? PINE_MID : PINE_LIGHT}
            stroke={PINE_DEEP}
            strokeWidth="1.2"
          />
          <line x1="0" y1="-12" x2="0" y2="10" stroke="#75C9A5" strokeWidth="1.1" opacity="0.6" />
        </g>
      ))}

      {/* 繞圈暖金光帶點綴 */}
      <circle
        cx="0"
        cy="0"
        r="82"
        fill="none"
        stroke={GOLD_BRIGHT}
        strokeWidth="3.2"
        strokeDasharray="18 22"
        strokeLinecap="round"
        opacity="0.88"
      />

      {/* 花圈上的紅亮冬青莓果與暖金飾球 */}
      {berryAngles.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const bx = Math.cos(rad) * 82;
        const by = Math.sin(rad) * 82;
        return (
          <g key={`b-${i}`} transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)})`}>
            {i % 2 === 0 ? (
              <>
                <circle cx="-5" cy="-3" r="6" fill={BRAND_RED} stroke="#7A0610" strokeWidth="1.2" />
                <circle cx="5" cy="-2" r="5.5" fill="#C40D1B" stroke="#7A0610" strokeWidth="1.2" />
                <circle cx="0" cy="5" r="5.8" fill={BRAND_RED} stroke="#7A0610" strokeWidth="1.2" />
                <circle cx="-6.5" cy="-4.5" r="1.8" fill="#FFFFFF" opacity="0.8" />
              </>
            ) : (
              <>
                <circle cx="0" cy="0" r="9.5" fill={CHAMPAGNE_GOLD} stroke="#8F6213" strokeWidth="1.5" />
                <circle cx="-3" cy="-3" r="2.8" fill="#FFF8D6" opacity="0.85" />
              </>
            )}
          </g>
        );
      })}

      {/* 花圈底部主角：立體紅絲絨大蝴蝶結 × 金色雙鈴鐺 */}
      <VelvetRibbonBells x={0} y={76} scale={0.95} animate={animate} idPrefix={`${idPrefix}wr-`} />
    </g>
  );
}

/**
 * 企劃簡報純向量原創精繪（四）：
 * 【戴聖誕帽的 AVer PTZ 攝影機吉祥物】
 * 支援 3 種專屬場景表情與活潑動態：
 * - mood="celebrate"（頒獎時刻）：歡呼彈跳 ＋ 金色開心星星笑眼 ＋ 頭頂三道慶祝光線
 * - mood="record"（長官致詞）：左右溫柔擺頭對焦 ＋ 專注微笑閃亮眼 ＋ 紅色 REC 錄影燈閃爍
 * - mood="chill"（中場休息）：悠閒輕晃 ＋ 定時俏皮眨眼微笑
 */
export function AverSantaCamSvg({ x = 0, y = 0, scale = 1, mood = 'celebrate', idPrefix = '' }) {
  const bodyAnimClass =
    mood === 'celebrate'
      ? 'anim-cam-cheer'
      : mood === 'chill'
      ? 'anim-cam-chill'
      : '';
  const pid = `${idPrefix}${mood}`;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`camBody-${pid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4A4E5C" />
          <stop offset="48%" stopColor="#2B2E38" />
          <stop offset="100%" stopColor="#171920" />
        </linearGradient>
        <linearGradient id={`camArm-${pid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#585D6E" />
          <stop offset="35%" stopColor="#323540" />
          <stop offset="100%" stopColor="#1B1D24" />
        </linearGradient>
        <radialGradient id={`camLens-${pid}`} cx="48%" cy="48%" r="54%">
          <stop offset="0%" stopColor="#141326" />
          <stop offset="46%" stopColor="#1A1836" />
          <stop offset="72%" stopColor="#463082" />
          <stop offset="88%" stopColor="#5D3D99" />
          <stop offset="100%" stopColor="#262E66" />
        </radialGradient>
        <radialGradient id={`camStarGlow-${pid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF5B8" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#E2B857" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#E2B857" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`santaHatRed-${pid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF3342" />
          <stop offset="55%" stopColor="#E60012" />
          <stop offset="100%" stopColor="#99000C" />
        </linearGradient>
      </defs>

      {/* 柔和地面橢圓陰影 */}
      <ellipse cx="0" cy="96" rx="76" ry="13" fill="rgba(12, 16, 42, 0.34)" />

      <g className={bodyAnimClass}>
        {/* 1. AVer 攝影機立體圓弧梯形底座 */}
        <path
          d="M -68 38 L -54 24 L 54 24 L 68 38 L 68 82 C 68 88 63 92 56 92 L -56 92 C -63 92 -68 88 -68 82 Z"
          fill={`url(#camBody-${pid})`}
          stroke="#101218"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* 底座頂面與前稜高光線 */}
        <path d="M -64 40 L 64 40" stroke="rgba(255,255,255,0.22)" strokeWidth="2.2" />
        <path d="M -52 28 L 52 28" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />

        {/* 底座正面清晰純白原廠 AVer 品牌向量標誌（全站攝影機機身 Logo 統一純白色） */}
        <g transform="translate(0, 52.5) scale(0.172) translate(-249.4, 343.6)" fill="#FFFFFF">
          <path d={AVER_PATH_A} />
          <path d={AVER_PATH_V} />
          <path d={AVER_PATH_E} />
          <path d={AVER_PATH_R} />
        </g>

        {/* 正面三排散熱格柵孔 */}
        <g fill="#0E1016" opacity="0.88">
          {[-24, -6, 12].map((gx) =>
            [66, 73, 80].map((gy) => (
              <rect key={`${gx}-${gy}`} x={gx} y={gy} width="12" height="3.6" rx="1.6" />
            ))
          )}
        </g>

        {/* 右下經典發光亮藍電源指示鍵 */}
        <rect x="34" y="65" width="22" height="16" rx="4" fill="#101420" stroke="#4D5468" strokeWidth="1.6" />
        <rect x="38" y="69" width="14" height="8" rx="2" fill="#38BDF8" />
        <rect x="40" y="70.5" width="7" height="2.6" rx="1" fill="#E0F2FE" opacity="0.85" />

        {/* 2. U 型雲台雙臂支架 */}
        <path
          d="M -52 26 L -54 -36 C -54 -48 -44 -54 -34 -52 L -28 -48 L -28 8 C -28 16 -20 20 -10 20 L 14 20 C 24 20 30 15 30 6 L 30 -48 L 36 -52 C 46 -54 54 -46 54 -34 L 52 26 Z"
          fill={`url(#camArm-${pid})`}
          stroke="#101218"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* 支架左側立體金屬高光與軸蓋 */}
        <path d="M -46 -32 L -46 18" stroke="rgba(255,255,255,0.22)" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="-46" cy="-24" rx="5.5" ry="9" fill="#232630" stroke="#5E6478" strokeWidth="1.5" />

        {/* 3. PTZ 圓球鏡頭主體（依場景微擺頭對焦） */}
        <g className={mood === 'record' ? 'anim-cam-pan' : ''}>
          {/* 攝影機圓球外殼 */}
          <circle
            cx="4"
            cy="-34"
            r="44"
            fill={`url(#camBody-${pid})`}
            stroke="#101218"
            strokeWidth="3.2"
          />
          {/* 頂部經典紅色 REC 狀態燈（長官致詞時閃爍錄影！） */}
          <rect
            x="-3"
            y="-71"
            width="18"
            height="6.5"
            rx="3.2"
            fill="#FF2E3D"
            className={mood === 'record' ? 'anim-rec-pulse' : ''}
          />

          {/* 多層精密金屬鏡頭環 ＋ 參考圖 2 同款深藍紫光學鍍膜鏡頭眼（移除淺黃色瞇瞇眼！） */}
          <circle cx="8" cy="-34" r="34" fill="#181A22" stroke="#5A6072" strokeWidth="2.4" />
          {/* 鏡頭外環柔和金屬高光弧 */}
          <path d="M -20 -46 A 30 30 0 0 1 28 -55" fill="none" stroke="rgba(246, 241, 231, 0.55)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M -16 -14 A 30 30 0 0 0 22 -8" fill="none" stroke="rgba(246, 241, 231, 0.4)" strokeWidth="2" strokeLinecap="round" />

          {/* 多層紫藍光學鏡片主體 */}
          <circle cx="8" cy="-34" r="26" fill={`url(#camLens-${pid})`} stroke="#2B2E3D" strokeWidth="2" />
          {/* 內層深邃光學鏡頭瞳孔 */}
          <circle cx="8" cy="-34" r="14.5" fill="#10101D" stroke="rgba(125, 114, 210, 0.35)" strokeWidth="1.4" />
          {/* 左下經典淡紫玻璃反光弧 */}
          <path
            d="M -10 -22 A 21 21 0 0 0 4 -14"
            fill="none"
            stroke="#C79BF2"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* 靈動光學反光點（中場版帶俏皮眨眼，其餘清澈閃亮鏡頭眼神光！） */}
          <g className={mood === 'chill' ? 'anim-cam-blink' : ''}>
            {/* 右上晶瑩冰藍主光點 */}
            <circle cx="14.5" cy="-40.5" r="5" fill="#BAE6FD" />
            {/* 左下柔粉紫次光點 */}
            <circle cx="0.5" cy="-27" r="2.9" fill="#F2B8FF" />
            {/* 右上耀眼金暈四芒星光（參考圖 2 經典鏡頭閃光！） */}
            <circle cx="23" cy="-49" r="13" fill={`url(#camStarGlow-${pid})`} />
            <g className="anim-spark-pop">
              <path
                d="M 23 -60 L 25.8 -51.8 L 34 -49 L 25.8 -46.2 L 23 -38 L 20.2 -46.2 L 12 -49 L 20.2 -51.8 Z"
                fill="#FFF4B8"
              />
            </g>
          </g>

          {/* 4. 斜戴於鏡頭頂部左側的蓬鬆紅白聖誕帽 */}
          <g className={mood === 'celebrate' ? 'anim-hat-bob' : ''}>
            {/* 鮮紅尖頂垂帽身 */}
            <path
              d="M -38 -62 C -48 -98 -18 -118 14 -102 C 26 -96 34 -84 36 -76 L -18 -56 C -30 -54 -44 -48 -58 -40 C -54 -54 -46 -62 -38 -62 Z"
              fill={`url(#santaHatRed-${pid})`}
              stroke="#5A0008"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* 帽頂高光弧線 */}
            <path
              d="M -26 -92 C -12 -106 8 -104 22 -92"
              fill="none"
              stroke="#FF8A93"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.72"
            />
            {/* 蓬鬆奶油白絨毛帽沿 */}
            <path
              d="M -40 -54 C -36 -76 22 -94 42 -78 C 48 -72 46 -60 36 -58 C 12 -64 -16 -54 -30 -42 C -38 -36 -44 -44 -40 -54 Z"
              fill="#FFF8EE"
              stroke="#5A3E36"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* 左下大顆蓬鬆奶油白毛球 */}
            <circle cx="-60" cy="-38" r="17" fill="#FFF8EE" stroke="#5A3E36" strokeWidth="2.8" />
            <circle cx="-65" cy="-43" r="5" fill="#FFFFFF" opacity="0.9" />
          </g>
        </g>

        {/* 右上俏皮動態發光線條（參考圖同款三道金黃動作線！） */}
        <g
          stroke={GOLD_BRIGHT}
          strokeWidth="5.2"
          strokeLinecap="round"
          className="anim-spark-pop"
        >
          <line x1="48" y1="-92" x2="54" y2="-112" />
          <line x1="64" y1="-82" x2="78" y2="-98" />
          <line x1="72" y1="-64" x2="90" y2="-72" />
        </g>
      </g>
    </g>
  );
}

/**
 * 眉標專用迷你紅結金鈴圖示
 */
export function MiniBellsBadge({ size = 38 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-52 -46 104 96"
      shapeRendering="geometricPrecision"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <VelvetRibbonBells x={0} y={0} scale={0.95} animate={false} />
    </svg>
  );
}

/**
 * 企劃簡報同款純向量聖誕裝飾：經典聖誕松綠盒身 × 暖金緞帶蝴蝶結禮物盒
 */
export function FestiveGiftBoxArt({ x = 1485, y = 465, scale = 1, animate = true, idPrefix = '' }) {
  const bodyId = `${idPrefix}giftGreenBody`;
  const lidId = `${idPrefix}giftGreenLid`;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={bodyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1F7557" />
          <stop offset="55%" stopColor="#14563F" />
          <stop offset="100%" stopColor="#0D3B2B" />
        </linearGradient>
        <linearGradient id={lidId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#2A8E6B" />
          <stop offset="100%" stopColor="#165C43" />
        </linearGradient>
      </defs>
      <g className={animate ? 'anim-float-slow' : undefined}>
        <ellipse cx="120" cy="242" rx="116" ry="16" fill="rgba(17, 21, 66, 0.30)" />
        {/* 聖誕松綠盒身 */}
        <rect
          x="24"
          y="76"
          width="192"
          height="156"
          rx="8"
          fill={`url(#${bodyId})`}
          stroke="#08241A"
          strokeWidth="3.5"
        />
        {/* 翡翠綠立體盒蓋 */}
        <rect
          x="12"
          y="46"
          width="216"
          height="38"
          rx="6"
          fill={`url(#${lidId})`}
          stroke="#08241A"
          strokeWidth="3.5"
        />
        {/* 盒身立體亮綠高光細條 */}
        <line x1="34" y1="88" x2="34" y2="220" stroke="rgba(255,255,255,0.18)" strokeWidth="4" strokeLinecap="round" />
        {/* 十字璀璨暖金＋奶油白雙層高級緞帶 */}
        <rect x="102" y="46" width="36" height="186" fill={CHAMPAGNE_GOLD} />
        <rect x="114" y="46" width="12" height="186" fill="#FFF4C2" />
        <rect x="24" y="138" width="192" height="32" fill={CHAMPAGNE_GOLD} />
        <rect x="24" y="148" width="192" height="12" fill="#FFF4C2" />
        {/* 頂部立體暖金蝴蝶結 */}
        <path
          d="M 120 46 C 90 4 50 12 62 38 C 68 50 100 48 120 46 Z"
          fill={GOLD_BRIGHT}
          stroke="#8A5E10"
          strokeWidth="3"
        />
        <path
          d="M 120 46 C 150 4 190 12 178 38 C 172 50 140 48 120 46 Z"
          fill={GOLD_BRIGHT}
          stroke="#8A5E10"
          strokeWidth="3"
        />
        <circle cx="120" cy="44" r="11" fill={CHAMPAGNE_GOLD} stroke="#FFF4C2" strokeWidth="3" />
      </g>
    </g>
  );
}

/**
 * =====================================================================
 * 場景一：【長官祝福】
 * - 轉場接棒錯落插接編舞：左紅條切入 → 右深藍巨塊 840px 由右插入 → 午夜藍二層疊插 → 中下跨界紅塊由下破格頂入！
 * - 立體紅結金鈴聖誕花圈改掛於左側「2026 AVer」文字正下方暖白留白處！
 * =====================================================================
 */
export function SpeechStageScene({ config, animKey, entryDelay = 0 }) {
  const title = config?.title || '長官祝福';
  const speaker = config?.speaker || '2026 AVer 耶誕活動・感恩與展望';
  const subtitle = config?.subtitle || '攜手並肩・迎向全新里程碑';
  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  return (
    <div
      key={`speech-${animKey}`}
      className="intermission-canvas"
      style={{ background: CREAM_WHITE }}
    >
      {/* 純 CSS 穩態底層防線（於進場插接完成後無縫就位，杜絕全螢幕切換時大 SVG 偶發丟塊） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          animation: `bpFadeIn 0.01s linear ${d(1.0)} both`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: BRAND_BLUE, clipPath: 'polygon(1265px 0, 1920px 0, 1920px 1080px, 1095px 1080px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: INK_NAVY, clipPath: 'polygon(1465px 420px, 1920px 420px, 1920px 1080px, 1320px 1080px)' }} />
        <div style={{ position: 'absolute', left: 0, top: 0, width: '76px', height: '1080px', background: BRAND_RED }} />
        <div style={{ position: 'absolute', inset: 0, background: BRAND_RED, clipPath: 'polygon(945px 688px, 1438px 688px, 1384px 910px, 890px 910px)' }} />
      </div>
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
      >
        {/* 層次一：右側品牌深藍巨塊由右至左 840px 高速插入定位（右側出血至 2980 絕不露白！） */}
        <polygon
          className="anim-slab-from-right"
          style={{ animationDelay: d(0.02) }}
          points="1265,-40 2980,-40 2980,1120 1095,1120"
          fill={BRAND_BLUE}
        />

        {/* 層次二：右下午夜藍二層空間色塊由右二次錯速疊插 */}
        <polygon
          className="anim-slab-from-right"
          style={{ animationDelay: d(0.13) }}
          points="1465,420 2980,420 2980,1120 1320,1120"
          fill={INK_NAVY}
        />

        {/* 層次三：左側重點紅建築巨條由左高速切入（左側出血至 -1080） */}
        <rect
          className="anim-slab-from-left"
          style={{ animationDelay: d(0.0) }}
          x="-1080"
          y="-40"
          width="1156"
          height="1160"
          fill={BRAND_RED}
        />

        {/* 建築點綴細線群（避開右上松枝吊飾區，快進緩出劃出） */}
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.18) }}
          x1="1244"
          y1="0"
          x2="1074"
          y2="1080"
          stroke={BRAND_RED}
          strokeWidth="3.2"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.24) }}
          x1="1286"
          y1="0"
          x2="1116"
          y2="1080"
          stroke={CHAMPAGNE_GOLD}
          strokeWidth="2.2"
          opacity="0.72"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.24) }}
          x1="76"
          y1="215"
          x2="1520"
          y2="215"
          stroke="rgba(29,32,136,0.16)"
          strokeWidth="1.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.28) }}
          x1="76"
          y1="910"
          x2="1920"
          y2="910"
          stroke="rgba(29,32,136,0.18)"
          strokeWidth="1.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.26) }}
          x1="205"
          y1="0"
          x2="205"
          y2="1080"
          stroke="rgba(29,32,136,0.12)"
          strokeWidth="1.5"
        />

        {/* 層次四：中下跨界重點紅厚色塊由下往上 360px 破格插入鎖位！ */}
        <polygon
          className="anim-slab-from-bottom"
          style={{ animationDelay: d(0.22) }}
          points="945,688 1438,688 1384,910 890,910"
          fill={BRAND_RED}
        />

        {/* 座標十字準星 */}
        <g opacity="0.72" className="anim-fade-scale" style={{ animationDelay: d(0.32) }}>
          <line x1="193" y1="215" x2="217" y2="215" stroke={BRAND_RED} strokeWidth="2.5" />
          <line x1="205" y1="203" x2="205" y2="227" stroke={BRAND_RED} strokeWidth="2.5" />
        </g>

        {/* 左上零交叉純淨空心年份 2026 */}
        <text
          x="228"
          y="186"
          fill={CREAM_WHITE}
          stroke={INK_NAVY}
          strokeWidth="6.5"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          opacity="0.32"
          className="anim-fade-scale"
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '146px',
            fontWeight: 900,
            animationDelay: d(0.24),
          }}
        >
          2026
        </text>

        {/* 右側完整零裁切落地立體聖誕樹（三頁統一座標 1686, 854, scale=0.78） */}
        <g className="anim-fade-scale" style={{ animationDelay: d(0.30) }}>
          <StandingChristmasTreeSvg x={1686} y={854} scale={0.78} idPrefix="speech" />
        </g>
      </svg>

      {/* 左側主視覺文字層 */}
      <div style={{ position: 'absolute', left: '205px', top: '286px', maxWidth: '830px', zIndex: 5 }}>
        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.24),
            display: 'inline-flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '28px',
          }}
        >
          <MiniBellsBadge size={40} />
          <span
            style={{
              background: PINE_DARK,
              color: '#FFFFFF',
              padding: '6px 18px',
              fontSize: '18px',
              fontWeight: 800,
              letterSpacing: '0.22em',
            }}
          >
            耶誕祝福
          </span>
          <span
            style={{
              fontSize: '22px',
              fontWeight: 800,
              color: BRAND_BLUE,
              letterSpacing: '0.24em',
            }}
          >
            2026 AVer 耶誕活動
          </span>
        </div>

        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.32),
            fontSize: '146px',
            fontWeight: 900,
            color: INK_NAVY,
            lineHeight: 1.06,
            letterSpacing: '0.08em',
          }}
        >
          {title}
        </div>

        {/* 致詞名牌塊 ＋ 立體聖誕花圈以暖金細線垂掛於「2026 AVer」文字正下方！ */}
        <div
          className="anim-block-up"
          style={{
            animationDelay: d(0.40),
            marginTop: '42px',
            position: 'relative',
            background: '#FFFFFF',
            padding: '26px 42px 26px 34px',
            borderLeft: `10px solid ${BRAND_BLUE}`,
            boxShadow: '0 26px 64px rgba(17, 21, 66, 0.14)',
            display: 'inline-flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: '560px',
            maxWidth: '790px',
          }}
        >
          <div
            style={{
              fontSize: '40px',
              fontWeight: 900,
              color: BRAND_BLUE,
              letterSpacing: '0.06em',
            }}
          >
            {speaker}
          </div>
          <div
            style={{
              fontSize: '21px',
              fontWeight: 700,
              color: '#5A607E',
              letterSpacing: '0.18em',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <span style={{ width: '32px', height: '3px', background: BRAND_RED, display: 'inline-block' }} />
            {subtitle}
          </div>

          {/* 垂掛於「2026 AVer」文字正下方暖白留白處的立體紅結金鈴聖誕花圈 */}
          <svg
            width="206"
            height="250"
            viewBox="-120 -175 240 325"
            shapeRendering="geometricPrecision"
            style={{
              position: 'absolute',
              left: '58px',
              top: '100%',
              pointerEvents: 'none',
              filter: 'drop-shadow(0 14px 24px rgba(17, 21, 66, 0.18))',
              overflow: 'visible',
            }}
          >
            <g className="anim-sway-gentle">
              <line x1="0" y1="-175" x2="0" y2="-92" stroke={CHAMPAGNE_GOLD} strokeWidth="3.2" />
              <circle cx="0" cy="-173" r="4.5" fill={GOLD_BRIGHT} />
              <ChristmasWreathSvg x={0} y={-8} scale={0.92} />
            </g>
          </svg>
        </div>
      </div>

      {/* 右側跨層純白高訂品牌名牌卡 */}
      <div
        className="anim-fade-scale"
        style={{
          animationDelay: d(0.34),
          position: 'absolute',
          right: '120px',
          top: '396px',
          width: '485px',
          height: '236px',
          background: '#FFFFFF',
          boxShadow: '0 32px 80px rgba(0, 0, 0, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '20px',
          zIndex: 6,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '8px',
            background: BRAND_RED,
          }}
        />
        <AverBrandSvg width={285} />
        <div
          style={{
            fontSize: '16px',
            fontWeight: 800,
            color: PINE_DARK,
            letterSpacing: '0.28em',
          }}
        >
          一起開心過聖誕・感恩同行
        </div>
      </div>

      {/* 紫藍光學大眼 AVer 聖誕攝影機：俏皮站在純白名牌卡左上角對焦錄影！ */}
      <svg
        width="260"
        height="260"
        viewBox="-130 -130 260 260"
        shapeRendering="geometricPrecision"
        className="anim-fade-scale"
        style={{
          position: 'absolute',
          right: '458px',
          top: '234px',
          zIndex: 8,
          pointerEvents: 'none',
          animationDelay: d(0.44),
        }}
      >
        <AverSantaCamSvg x={0} y={10} scale={0.96} mood="record" />
      </svg>

      {/* 跨色塊紅塊標語 */}
      <div
        className="anim-block-up"
        style={{
          animationDelay: d(0.44),
          position: 'absolute',
          left: '968px',
          top: '780px',
          zIndex: 6,
          color: '#FFFFFF',
          fontSize: '26px',
          fontWeight: 800,
          letterSpacing: '0.2em',
        }}
      >
        歲末歡聚・點亮 2026
      </div>
    </div>
  );
}

/**
 * =====================================================================
 * 場景二：【祝福卡抽獎・頒獎時刻】
 * - 轉場接棒錯落插接編舞：
 *   +0.00s 深藍大色塊由左→右 860px 高速插入定位（底布為極深午夜藍，插入感極鮮明且絕不露白！）
 *   +0.10s 慶典重點紅塊由右→左 840px 對插咬合
 *   +0.20s 流光金線劃開 ＋ 底部暖白斜切台座由下→上強勢頂入鎖位
 *   +0.30s 文字與祝福卡下方花圈、右側 AVer 聖誕攝影機＋綠禮物盒依序落位！
 * =====================================================================
 */
export function AwardStageScene({ config, animKey, entryDelay = 0 }) {
  const title = config?.title || '頒獎時刻';
  const badge = config?.badge || '幸運頒獎';
  const awardName = config?.awardName || '恭喜幸運得主・請上台領獎';
  const subtitle = config?.subtitle || '掌聲獻給幸運得主・把耶誕好禮與祝福帶回家';
  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  return (
    <div
      key={`award-${animKey}`}
      className="intermission-canvas"
      style={{ background: '#090C24' }}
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
        <div style={{ position: 'absolute', inset: 0, background: BRAND_BLUE, clipPath: 'polygon(0 0, 1330px 0, 1130px 1080px, 0 1080px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: BRAND_RED, clipPath: 'polygon(1352px 0, 1920px 0, 1920px 1080px, 1152px 1080px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: CREAM_WHITE, clipPath: 'polygon(0 872px, 1178px 872px, 1140px 1080px, 0 1080px)' }} />
      </div>
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
      >
        {/* 層次一：左側品牌深藍建築巨塊由左至右 860px 高速插入定位（左側超寬出血至 -1120 零露白！） */}
        <polygon
          className="anim-slab-from-left"
          style={{ animationDelay: d(0.0) }}
          points="-1120,-60 1330,-60 1130,1140 -1120,1140"
          fill={BRAND_BLUE}
        />

        {/* 層次二：右側重點紅慶典大色塊由右至左 840px 對插咬合（右側超寬出血至 3020） */}
        <polygon
          className="anim-slab-from-right"
          style={{ animationDelay: d(0.10) }}
          points="1352,-60 3020,-60 3020,1140 1152,1140"
          fill={BRAND_RED}
        />

        {/* 層次三：底部奶油暖白斜切台座由下往上 360px 頂入鎖位（底出血至 1520、右緣 100% 平行斜切！） */}
        <polygon
          className="anim-slab-from-bottom"
          style={{ animationDelay: d(0.22) }}
          points="-360,872 1178.5,872 1058,1520 -360,1520"
          fill={CREAM_WHITE}
        />

        {/* 建築對角流光雙線與網格 */}
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.18) }}
          x1="1340"
          y1="0"
          x2="1140"
          y2="1080"
          stroke={CHAMPAGNE_GOLD}
          strokeWidth="4.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.22) }}
          x1="1318"
          y1="0"
          x2="1118"
          y2="1080"
          stroke="rgba(255,255,255,0.48)"
          strokeWidth="1.6"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.26) }}
          x1="115"
          y1="148"
          x2="1320"
          y2="148"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.28) }}
          x1="115"
          y1="0"
          x2="115"
          y2="872"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
        />

        {/* 零交叉純淨空心巨字 CONGRATS（全活動賓果／幸運卡／加碼獎通用頒獎視覺） */}
        <text
          x="138"
          y="246"
          fill={BRAND_BLUE}
          stroke="rgba(255, 255, 255, 0.42)"
          strokeWidth="5.8"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          className="anim-fade-scale"
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '142px',
            fontWeight: 900,
            letterSpacing: '0.05em',
            animationDelay: d(0.28),
          }}
        >
          CONGRATS
        </text>

        {/* 右側完整零裁切落地立體聖誕樹（三頁統一座標 1686, 854, scale=0.78） */}
        <g className="anim-fade-scale" style={{ animationDelay: d(0.34) }}>
          <StandingChristmasTreeSvg x={1686} y={854} scale={0.78} idPrefix="award" />
        </g>

        {/* 樹下左側溫馨合照：經典松綠暖金禮物盒 ＋ 歡呼紫藍光學大眼 AVer 聖誕攝影機！ */}
        <g className="anim-fade-scale" style={{ animationDelay: d(0.42) }}>
          <FestiveGiftBoxArt x={1486} y={706} scale={0.69} />
          <AverSantaCamSvg x={1366} y={778} scale={1.15} mood="celebrate" />
        </g>
      </svg>

      {/* 左側安全區文字排版 */}
      <div style={{ position: 'absolute', left: '140px', top: '286px', maxWidth: '940px', zIndex: 5 }}>
        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.30),
            display: 'inline-flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '26px',
          }}
        >
          <MiniBellsBadge size={42} />
          <span
            style={{
              background: CHAMPAGNE_GOLD,
              color: INK_NAVY,
              padding: '6px 20px',
              fontSize: '18px',
              fontWeight: 900,
              letterSpacing: '0.22em',
            }}
          >
            {badge}
          </span>
          <span
            style={{
              color: 'rgba(255,255,255,0.94)',
              fontSize: '22px',
              fontWeight: 700,
              letterSpacing: '0.24em',
            }}
          >
            2026 AVer 耶誕活動
          </span>
        </div>

        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.36),
            fontSize: '150px',
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.05,
            letterSpacing: '0.08em',
            textShadow: '0 22px 54px rgba(0,0,0,0.34)',
          }}
        >
          {title}
        </div>

        {/* 祝福卡得獎焦點紅金立體色塊 ＋ 專屬立體聖誕花圈垂掛於「祝福卡」三字正下方！ */}
        <div
          className="anim-block-up"
          style={{
            animationDelay: d(0.44),
            marginTop: '34px',
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '20px',
            background: BRAND_RED,
            color: '#FFFFFF',
            padding: '20px 44px',
            borderLeft: `10px solid ${CHAMPAGNE_GOLD}`,
            boxShadow: '0 24px 56px rgba(0, 0, 0, 0.34)',
          }}
        >
          <span style={{ fontSize: '44px', fontWeight: 900, letterSpacing: '0.06em' }}>
            {awardName}
          </span>
          <svg
            width="196"
            height="236"
            viewBox="-120 -168 240 315"
            shapeRendering="geometricPrecision"
            style={{
              position: 'absolute',
              left: '18px',
              top: '100%',
              pointerEvents: 'none',
              filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.34))',
              overflow: 'visible',
            }}
          >
            <g className="anim-sway-gentle">
              <line x1="0" y1="-168" x2="0" y2="-92" stroke={CHAMPAGNE_GOLD} strokeWidth="3.2" />
              <circle cx="0" cy="-166" r="4.5" fill={GOLD_BRIGHT} />
              <ChristmasWreathSvg x={0} y={-8} scale={0.86} />
            </g>
          </svg>
        </div>
      </div>

      {/* 底部安全區台座 */}
      <div
        className="anim-block-up"
        style={{
          animationDelay: d(0.46),
          position: 'absolute',
          left: '140px',
          bottom: '56px',
          width: '890px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
          zIndex: 6,
        }}
      >
        <AverBrandSvg width={196} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            color: PINE_DARK,
            fontSize: '25px',
            fontWeight: 900,
            letterSpacing: '0.12em',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: '32px', height: '3px', background: BRAND_RED, display: 'inline-block' }} />
          {subtitle}
        </div>
      </div>

      {/* 右下標記 */}
      <div
        className="anim-fade-scale"
        style={{
          animationDelay: d(0.48),
          position: 'absolute',
          right: '86px',
          bottom: '62px',
          zIndex: 6,
          textAlign: 'right',
          color: '#FFFFFF',
        }}
      >
        <div style={{ fontFamily: 'Inter, sans-serif', fontSize: '74px', fontWeight: 900, lineHeight: 1 }}>
          2026
        </div>
        <div style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '0.26em', opacity: 0.92, marginTop: '8px' }}>
          MERRY CHRISTMAS
        </div>
      </div>
    </div>
  );
}

/**
 * =====================================================================
 * 場景三：【中場休息 / 倒數計時】
 * - 轉場接棒錯落插接編舞：左側重點紅大斜塊由左→右 860px 插入 → 藍金斜線劃開 → 右側純白倒數色塊由右→左滑入鎖位！
 * =====================================================================
 */
export function BreakStageScene({ config, countdownSec, animKey, entryDelay = 0 }) {
  const title = config?.title || '中場休息';
  const subtitle = config?.subtitle || '稍作休息・精彩抽獎與活動即將繼續';
  const mins = Math.floor(Math.max(0, countdownSec) / 60);
  const secs = Math.floor(Math.max(0, countdownSec) % 60);
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  return (
    <div
      key={`break-${animKey}`}
      className="intermission-canvas"
      style={{ background: CREAM_WHITE }}
    >
      {/* 純 CSS 左紅斜塊穩態底層防線（於進場插接完成後無縫就位，杜絕全螢幕切換紅底消失） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: BRAND_RED,
          clipPath: 'polygon(0 0, 1020px 0, 880px 1080px, 0 1080px)',
          pointerEvents: 'none',
          zIndex: 0,
          animation: `bpFadeIn 0.01s linear ${d(1.0)} both`,
        }}
      />
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
      >
        {/* 左側重點紅大斜塊由左至右 860px 高速插入定位（左側超寬出血至 -1120 零露白！） */}
        <polygon
          className="anim-slab-from-left"
          style={{ animationDelay: d(0.0) }}
          points="-1120,-60 1020,-60 880,1140 -1120,1140"
          fill={BRAND_RED}
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.14) }}
          x1="1020"
          y1="0"
          x2="880"
          y2="1080"
          stroke={BRAND_BLUE}
          strokeWidth="4"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.20) }}
          x1="1038"
          y1="0"
          x2="898"
          y2="1080"
          stroke={CHAMPAGNE_GOLD}
          strokeWidth="2.5"
        />
        <line x1="940" y1="260" x2="1530" y2="260" stroke="rgba(29,32,136,0.14)" strokeWidth="1.5" />
        <line x1="900" y1="885" x2="1920" y2="885" stroke="rgba(29,32,136,0.14)" strokeWidth="1.5" />

        {/* 右側完整零裁切落地立體聖誕樹（三頁統一座標 1686, 854, scale=0.78） */}
        <g className="anim-fade-scale" style={{ animationDelay: d(0.28) }}>
          <StandingChristmasTreeSvg x={1686} y={854} scale={0.78} idPrefix="break" />
        </g>
      </svg>

      <div style={{ position: 'absolute', left: '108px', top: '215px', maxWidth: '750px', zIndex: 5 }}>
        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.20),
            display: 'inline-flex',
            alignItems: 'center',
            gap: '14px',
            fontSize: '24px',
            fontWeight: 800,
            color: 'rgba(255,255,255,0.95)',
            letterSpacing: '0.26em',
            marginBottom: '26px',
          }}
        >
          <MiniBellsBadge size={38} />
          2026 AVer 耶誕活動
        </div>
        <div
          className="anim-clip-reveal"
          style={{
            animationDelay: d(0.28),
            fontSize: '138px',
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.08,
            letterSpacing: '0.08em',
          }}
        >
          {title}
        </div>
        <div
          className="anim-block-up"
          style={{
            animationDelay: d(0.36),
            marginTop: '34px',
            position: 'relative',
            background: PINE_DARK,
            color: '#FFFFFF',
            padding: '16px 34px',
            fontSize: '26px',
            fontWeight: 800,
            letterSpacing: '0.14em',
            display: 'inline-block',
          }}
        >
          {subtitle}

          {/* 與長官致詞、頒獎時刻一致：立體聖誕花圈以暖金細吊繩垂掛於「稍作休息」文字正下方紅底留白處 */}
          <svg
            width="206"
            height="260"
            viewBox="-120 -180 240 330"
            shapeRendering="geometricPrecision"
            style={{
              position: 'absolute',
              left: '8px',
              top: '100%',
              pointerEvents: 'none',
              filter: 'drop-shadow(0 14px 24px rgba(100, 0, 10, 0.34))',
              overflow: 'visible',
            }}
          >
            <g className="anim-sway-gentle">
              <line x1="0" y1="-180" x2="0" y2="-92" stroke={CHAMPAGNE_GOLD} strokeWidth="3.4" />
              <circle cx="0" cy="-178" r="4.8" fill={GOLD_BRIGHT} />
              <ChristmasWreathSvg x={0} y={-8} scale={0.92} />
            </g>
          </svg>
        </div>
      </div>

      {/* 右側高訂橫向雙欄倒數計時器色塊（與長官名牌卡高度與右緣優雅齊平，完整展開右側聖誕樹上下雙景！） */}
      <div
        className="anim-slab-from-right"
        style={{
          animationDelay: d(0.22),
          position: 'absolute',
          right: '120px',
          top: '388px',
          width: '708px',
          height: '234px',
          background: '#FFFFFF',
          borderLeft: `12px solid ${BRAND_BLUE}`,
          boxShadow: '0 32px 84px rgba(29,32,136,0.12)',
          padding: '26px 44px 26px 56px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
          zIndex: 5,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            flex: 1,
          }}
        >
          <div style={{ fontSize: '18px', fontWeight: 800, color: BRAND_RED, letterSpacing: '0.28em' }}>
            距離下一階段開始
          </div>
          <div
            style={{
              fontFamily: 'Inter, monospace',
              fontSize: '124px',
              fontWeight: 900,
              color: INK_NAVY,
              lineHeight: 1,
              letterSpacing: '0.04em',
            }}
          >
            {timeStr}
          </div>
        </div>
        <div
          style={{
            width: '2px',
            height: '124px',
            background: 'rgba(29,32,136,0.14)',
            flexShrink: 0,
          }}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <AverBrandSvg width={196} />
          <div
            style={{
              fontSize: '14px',
              fontWeight: 800,
              color: PINE_DARK,
              letterSpacing: '0.24em',
              whiteSpace: 'nowrap',
            }}
          >
            敬請準時回到座位
          </div>
        </div>
      </div>

      {/* 紫藍光學大眼 AVer 聖誕攝影機：俏皮坐在橫向倒數卡片左上角！ */}
      <svg
        width="240"
        height="240"
        viewBox="-130 -130 260 260"
        shapeRendering="geometricPrecision"
        className="anim-fade-scale"
        style={{
          position: 'absolute',
          right: '692px',
          top: '226px',
          zIndex: 8,
          pointerEvents: 'none',
          animationDelay: d(0.42),
        }}
      >
        <AverSantaCamSvg x={0} y={10} scale={0.94} mood="chill" />
      </svg>
    </div>
  );
}

/**
 * =====================================================================
 * 場景四：【福委主持人依序登場秀：Ken & Candy】
 * 電影級分段出場編舞（每次切換至此頁皆從頭依序華麗登場！）：
 *   +0.00s 品牌幾何舞台與流光金線插接定位，上方「今日主持人」標題拉幕登場
 *   +0.55s 第一位登場：左舞台深藍聚光拱門展開 → +0.82s 福委 Ken 彈性躍升現身 ＋ 星芒閃耀 ＋ 名牌滑出
 *   +1.75s 中央香檳金「&」光徽彈跳綻放，牽引全場視線移至右側
 *   +1.95s 第二位依序登場：右舞台聖誕松綠聚光拱門展開 → +2.22s 副主持人 Candy 優雅躍升現身 ＋ 星芒閃耀 ＋ 名牌滑出
 *   +3.00s 底部歡迎宣言與雙人合體持續微呼吸星光待機！
 * =====================================================================
 */
export function HostsStageScene({ config, animKey, entryDelay = 0 }) {
  const title = config?.title || '今日主持人';
  const kenRole = config?.kenRole || '主持人';
  const kenName = config?.kenName || '福委 Ken';
  const kenTag = config?.kenTag || '熱情帶動全場・歡笑氣氛製造機';
  const candyRole = config?.candyRole || '副主持人';
  const candyName = config?.candyName || 'Candy';
  const candyTag = config?.candyTag || '溫馨節奏掌舵・好禮驚喜送不停';
  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  // 兩位純向量 SVG 主持人的即時動作狀態（'A' / 'B'），隨進場編舞與合體循環自動切換！
  const [kenPose, setKenPose] = useState('A');
  const [candyPose, setCandyPose] = useState('A');

  useEffect(() => {
    const baseMs = Math.round(entryDelay * 1000);
    setKenPose('A');
    setCandyPose('A');

    // 階段性進場與合體後錯峰動作切換排程
    const timers = [];
    let loopTimer = null;

    // 1.75s：Ken 率先切換為「動作 B：舉麥克風熱情邀請」，引導右側 Candy 登場！
    timers.push(
      setTimeout(() => {
        setKenPose('B');
      }, baseMs + 1750)
    );

    // 5.25s：Candy 以招牌優雅扶鏡亮相 3.2 秒後，切換為「動作 B：燦笑高舉揮手＋手持聖誕手卡」！
    timers.push(
      setTimeout(() => {
        setCandyPose('B');
      }, baseMs + 5250)
    );

    // 8.80s 起：每 3.8 秒於四種生動雙人互動組合間循環切換動作，常保大螢幕活力！
    const cyclePattern = [
      ['A', 'B'],
      ['B', 'A'],
      ['B', 'B'],
      ['A', 'A'],
    ];
    let stepIdx = 0;

    timers.push(
      setTimeout(() => {
        const [kp, cp] = cyclePattern[stepIdx % cyclePattern.length];
        setKenPose(kp);
        setCandyPose(cp);
        stepIdx += 1;

        loopTimer = setInterval(() => {
          const [nextK, nextC] = cyclePattern[stepIdx % cyclePattern.length];
          setKenPose(nextK);
          setCandyPose(nextC);
          stepIdx += 1;
        }, 3800);
      }, baseMs + 8800)
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
      if (loopTimer) clearInterval(loopTimer);
    };
  }, [animKey, entryDelay]);

  const sparkles = [
    { x: 138, y: 422, r: 11, delay: '0.2s', color: GOLD_BRIGHT },
    { x: 856, y: 258, r: 12, delay: '0.6s', color: GOLD_BRIGHT },
    { x: 1084, y: 264, r: 12, delay: '1.0s', color: GOLD_BRIGHT },
    { x: 1796, y: 378, r: 10, delay: '0.4s', color: '#FFFFFF' },
    { x: 842, y: 742, r: 8, delay: '1.3s', color: '#93C5FD' },
    { x: 1036, y: 780, r: 9, delay: '0.8s', color: GOLD_BRIGHT },
  ];

  return (
    <div
      key={`hosts-${animKey}`}
      className="intermission-canvas"
      style={{ background: '#14186B' }}
    >
      {/* 純 CSS 紅藍滿版穩態底層防線（於進場插接完成後無縫就位） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          animation: `bpFadeIn 0.01s linear ${d(1.0)} both`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #252BA6 0%, #181C7A 52%, #0C0F45 100%)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #BA0E29 0%, #8A081C 52%, #520410 100%)', clipPath: 'polygon(1042px 0, 1920px 0, 1920px 1080px, 878px 1080px)' }} />
      </div>
      {/* 底層：一條建築流光金斜線 × 紅藍雙滿版高訂底色（左 AVer 皇家深藍 × 右耶誕絲絨深紅！） */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
      >
        <defs>
          {/* 左半滿版：AVer 皇家品牌深藍高訂漸層 */}
          <linearGradient id="hostsRbBlueBg" x1="10%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor="#252BA6" />
            <stop offset="52%" stopColor="#181C7A" />
            <stop offset="100%" stopColor="#0C0F45" />
          </linearGradient>

          {/* 右半滿版：高訂耶誕絲絨深紅漸層（搭配柔金背光讓紅毛衣與白雪花層次立體分明！） */}
          <linearGradient id="hostsRbRedBg" x1="15%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor="#BA0E29" />
            <stop offset="52%" stopColor="#8A081C" />
            <stop offset="100%" stopColor="#520410" />
          </linearGradient>

          {/* 左側 Ken 柔藍白舞台聚光背光 */}
          <radialGradient id="hostsRbKenGlow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.34" />
            <stop offset="52%" stopColor="#3B82F6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#181C7A" stopOpacity="0" />
          </radialGradient>

          {/* 右側 Candy 暖香檳金舞台聚光背光（於深紅底上優雅托出紅毛衣、白領與深棕捲髮！） */}
          <radialGradient id="hostsRbCandyGlow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#FFF4D1" stopOpacity="0.36" />
            <stop offset="50%" stopColor="#E2B857" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#8A081C" stopOpacity="0" />
          </radialGradient>

          {/* 中央流光香檳金大斜線漸層 */}
          <linearGradient id="hostsRbGoldLine" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF4C8" />
            <stop offset="50%" stopColor="#E2B857" />
            <stop offset="100%" stopColor="#B88322" />
          </linearGradient>
        </defs>

        {/* 左半滿版底色：AVer 皇家品牌深藍 */}
        <rect x="-20" y="-20" width="1140" height="1120" fill="url(#hostsRbBlueBg)" />

        {/* 右半滿版底色：耶誕絲絨深紅大斜塊由右高速切入（右側出血至 2980 絕不露縫！） */}
        <polygon
          className="anim-slab-from-right"
          style={{ animationDelay: d(0.02) }}
          points="1042,-40 2980,-40 2980,1120 878,1120"
          fill="url(#hostsRbRedBg)"
        />

        {/* 兩側高雅細建築水平線與雜誌空心字浮水印 */}
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.18) }}
          x1="0"
          y1="208"
          x2="1010"
          y2="208"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.22) }}
          x1="1016"
          y1="208"
          x2="1920"
          y2="208"
          stroke="rgba(247,222,138,0.16)"
          strokeWidth="1.5"
        />

        <text
          x="64"
          y="346"
          fill="none"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="3.2"
          className="anim-fade-scale"
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '148px',
            fontWeight: 900,
            letterSpacing: '0.06em',
            animationDelay: d(0.18),
          }}
        >
          HOST 01
        </text>
        <text
          x="1126"
          y="346"
          fill="none"
          stroke="rgba(247,222,138,0.12)"
          strokeWidth="3.2"
          className="anim-fade-scale"
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '148px',
            fontWeight: 900,
            letterSpacing: '0.06em',
            animationDelay: d(0.24),
          }}
        >
          HOST 02
        </text>

        {/* 兩位快滿版主角背後舞台聚光背光 */}
        <circle
          cx="540"
          cy="590"
          r="385"
          fill="url(#hostsRbKenGlow)"
          className="anim-fade-scale"
          style={{ animationDelay: d(0.32) }}
        />
        <circle
          cx="1385"
          cy="590"
          r="395"
          fill="url(#hostsRbCandyGlow)"
          className="anim-fade-scale"
          style={{ animationDelay: d(1.88) }}
        />

        {/* 中央貫穿全場的一條建築流光香檳金＋柔白星絲大斜線 */}
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.12) }}
          x1="1042"
          y1="0"
          x2="878"
          y2="1080"
          stroke="url(#hostsRbGoldLine)"
          strokeWidth="7.5"
        />
        <line
          className="anim-line-draw"
          style={{ animationDelay: d(0.16) }}
          x1="1026"
          y1="0"
          x2="862"
          y2="1080"
          stroke="rgba(255,255,255,0.48)"
          strokeWidth="2.2"
        />

        {/* 舞台四週璀璨香檳金八角星塵 */}
        {sparkles.map((sp, i) => (
          <g key={i} transform={`translate(${sp.x}, ${sp.y})`}>
            <path
              className="anim-host-star-burst"
              style={{ animationDelay: sp.delay }}
              d={`M 0 ${-sp.r} L ${sp.r * 0.28} ${-sp.r * 0.28} L ${sp.r} 0 L ${sp.r * 0.28} ${sp.r * 0.28} L 0 ${sp.r} L ${-sp.r * 0.28} ${sp.r * 0.28} L ${-sp.r} 0 L ${-sp.r * 0.28} ${-sp.r * 0.28} Z`}
              fill={sp.color}
            />
          </g>
        ))}
      </svg>

      {/* 左上純淨節目主標題（高對比純白主標＋紅標＋香檳金副標，於皇家深藍底上超醒目！） */}
      <div
        className="anim-clip-reveal"
        style={{
          animationDelay: d(0.14),
          position: 'absolute',
          left: '64px',
          top: '46px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          zIndex: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span
            style={{
              background: BRAND_RED,
              color: '#FFFFFF',
              padding: '5px 16px',
              fontSize: '15px',
              fontWeight: 900,
              letterSpacing: '0.22em',
              boxShadow: '0 6px 16px rgba(230, 0, 18, 0.35)',
            }}
          >
            MC SHOWTIME
          </span>
          <span
            style={{
              fontSize: '18px',
              fontWeight: 800,
              color: GOLD_BRIGHT,
              letterSpacing: '0.2em',
            }}
          >
            2026 AVer 耶誕活動
          </span>
        </div>
        <div
          style={{
            fontSize: '66px',
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.06,
            letterSpacing: '0.1em',
            textShadow: '0 8px 26px rgba(6, 10, 42, 0.45)',
          }}
        >
          {title}
        </div>
      </div>

      {/* 右上純白官方 AVer 標誌 */}
      <div
        className="anim-fade-scale"
        style={{
          animationDelay: d(0.22),
          position: 'absolute',
          right: '64px',
          top: '54px',
          zIndex: 8,
        }}
      >
        <AverBrandSvg whiteMode={true} width={186} />
      </div>

      {/* =========================================================
          第一位依序登場：左側快滿版半身純向量 SVG 主持人「福委 Ken」
          （預載雙姿勢 .svg 零閃爍交叉切換：動作 A 抱胸 ↔ 動作 B 舉麥邀請）
          ========================================================= */}
      <div
        className="anim-host-enter-left"
        style={{
          animationDelay: d(0.42),
          position: 'absolute',
          left: '188px',
          bottom: '-10px',
          width: '710px',
          height: '956px',
          zIndex: 4,
          pointerEvents: 'none',
        }}
      >
        <div className="anim-host-breath-ken" style={{ position: 'relative', width: '100%', height: '100%' }}>
          <img
            src={`${import.meta.env.BASE_URL}assets/hosts/host_ken_poseA.svg?v=4`}
            alt={`${kenName} 動作A`}
            className={`host-svg-pose ${kenPose === 'A' ? 'is-active' : 'is-hidden'}`}
            style={{
              filter: 'drop-shadow(0 20px 38px rgba(6, 9, 36, 0.46))',
            }}
          />
          <img
            src={`${import.meta.env.BASE_URL}assets/hosts/host_ken_poseB.svg?v=4`}
            alt={`${kenName} 動作B`}
            className={`host-svg-pose ${kenPose === 'B' ? 'is-active' : 'is-hidden'}`}
            style={{
              filter: 'drop-shadow(0 20px 38px rgba(6, 9, 36, 0.46))',
            }}
          />

          {/* 動作 B（舉麥克風邀請）專屬動態香檳金聲波與邀請指尖星芒 */}
          <svg
            viewBox="0 0 710 956"
            className={`host-fx-layer ${kenPose === 'B' ? 'is-active' : ''}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
            }}
          >
            <g className="anim-host-wave-pulse" stroke={GOLD_BRIGHT} strokeLinecap="round" fill="none">
              <path d="M 398 358 Q 416 374 398 390" strokeWidth="4.4" />
              <path d="M 412 348 Q 436 374 412 400" strokeWidth="3.0" opacity="0.68" />
            </g>
            <path
              className="anim-host-star-burst"
              d="M 642 368 L 647 383 L 662 388 L 647 393 L 642 408 L 637 393 L 622 388 L 637 383 Z"
              fill={GOLD_BRIGHT}
            />
          </svg>
        </div>
      </div>

      {/* =========================================================
          中央斜線璀璨香檳金「&」光徽（承接 Ken 邀請手勢、引導 Candy 出場！）
          ========================================================= */}
      <div
        className="anim-host-amp-pop"
        style={{
          animationDelay: d(1.88),
          position: 'absolute',
          left: '906px',
          top: '526px',
          width: '94px',
          height: '94px',
          borderRadius: '50%',
          background: `linear-gradient(135deg, ${GOLD_BRIGHT} 0%, ${CHAMPAGNE_GOLD} 58%, #B88322 100%)`,
          border: '4px solid #FFFFFF',
          boxShadow: '0 18px 42px rgba(0, 0, 0, 0.42)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Inter, Georgia, serif',
          fontSize: '48px',
          fontWeight: 900,
          color: INK_NAVY,
          zIndex: 9,
        }}
      >
        &amp;
      </div>

      {/* =========================================================
          第二位依序登場：右側快滿版半身純向量 SVG 副主持人「Candy」
          （預載雙姿勢 .svg 零閃爍交叉切換：動作 A 優雅扶鏡 ↔ 動作 B 揮手托手卡）
          ========================================================= */}
      <div
        className="anim-host-enter-right"
        style={{
          animationDelay: d(2.05),
          position: 'absolute',
          right: '186px',
          bottom: '-10px',
          width: '710px',
          height: '956px',
          zIndex: 4,
          pointerEvents: 'none',
        }}
      >
        <div className="anim-host-breath-candy" style={{ position: 'relative', width: '100%', height: '100%' }}>
          <img
            src={`${import.meta.env.BASE_URL}assets/hosts/host_candy_poseA.svg?v=4`}
            alt={`${candyName} 動作A`}
            className={`host-svg-pose ${candyPose === 'A' ? 'is-active' : 'is-hidden'}`}
            style={{
              filter: 'drop-shadow(0 22px 44px rgba(34, 2, 10, 0.56))',
            }}
          />
          <img
            src={`${import.meta.env.BASE_URL}assets/hosts/host_candy_poseB.svg?v=4`}
            alt={`${candyName} 動作B`}
            className={`host-svg-pose ${candyPose === 'B' ? 'is-active' : 'is-hidden'}`}
            style={{
              filter: 'drop-shadow(0 22px 44px rgba(34, 2, 10, 0.56))',
            }}
          />

          {/* 動作 B（揮手致意）專屬暖金動感揮手雙弧線與背景星芒 */}
          <svg
            viewBox="0 0 710 956"
            className={`host-fx-layer ${candyPose === 'B' ? 'is-active' : ''}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
            }}
          >
            <g className="anim-host-wave-pulse" stroke={GOLD_BRIGHT} strokeLinecap="round" fill="none">
              <path d="M 632 238 Q 652 262 636 286" strokeWidth="4.6" />
              <path d="M 648 248 Q 666 266 654 284" strokeWidth="3.2" opacity="0.7" />
            </g>
            <path
              className="anim-host-star-burst"
              d="M 118 366 L 122 379 L 135 383 L 122 387 L 118 400 L 114 387 L 101 383 L 114 379 Z"
              fill={GOLD_BRIGHT}
            />
          </svg>
        </div>
      </div>

      {/* 左下角：福委 Ken 俐落高訂名牌塊（加大介紹字級確保會場後排清晰閱讀！） */}
      <div
        className="anim-block-up"
        style={{
          animationDelay: d(0.76),
          position: 'absolute',
          left: '48px',
          bottom: '44px',
          background: 'rgba(255, 255, 255, 0.97)',
          borderLeft: `10px solid ${BRAND_RED}`,
          padding: '22px 34px',
          boxShadow: '0 24px 56px rgba(6, 9, 36, 0.42)',
          zIndex: 8,
          minWidth: '460px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '8px' }}>
          <span
            style={{
              background: BRAND_RED,
              color: '#FFFFFF',
              padding: '5px 16px',
              fontSize: '20px',
              fontWeight: 900,
              letterSpacing: '0.18em',
            }}
          >
            {kenRole}
          </span>
          <span
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '17px',
              fontWeight: 900,
              color: BRAND_BLUE,
              letterSpacing: '0.16em',
              opacity: 0.78,
            }}
          >
            HOST 01
          </span>
        </div>
        <div
          style={{
            fontSize: '54px',
            fontWeight: 900,
            color: INK_NAVY,
            letterSpacing: '0.05em',
            lineHeight: 1.08,
          }}
        >
          {kenName}
        </div>
        <div
          style={{
            marginTop: '10px',
            fontSize: '26px',
            fontWeight: 800,
            color: '#2D3554',
            letterSpacing: '0.06em',
          }}
        >
          — {kenTag}
        </div>
      </div>

      {/* 右下角：副主持人 Candy 俐落高訂名牌塊（加大介紹字級確保會場後排清晰閱讀！） */}
      <div
        className="anim-block-up"
        style={{
          animationDelay: d(2.38),
          position: 'absolute',
          right: '48px',
          bottom: '44px',
          background: 'rgba(255, 255, 255, 0.97)',
          borderRight: `10px solid ${CHAMPAGNE_GOLD}`,
          padding: '22px 34px',
          boxShadow: '0 24px 56px rgba(34, 2, 10, 0.48)',
          zIndex: 8,
          minWidth: '460px',
          textAlign: 'right',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '14px',
            marginBottom: '8px',
          }}
        >
          <span
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '17px',
              fontWeight: 900,
              color: '#8A081C',
              letterSpacing: '0.16em',
              opacity: 0.82,
            }}
          >
            HOST 02
          </span>
          <span
            style={{
              background: BRAND_BLUE,
              color: GOLD_BRIGHT,
              padding: '5px 16px',
              fontSize: '20px',
              fontWeight: 900,
              letterSpacing: '0.18em',
            }}
          >
            {candyRole}
          </span>
        </div>
        <div
          style={{
            fontSize: '54px',
            fontWeight: 900,
            color: INK_NAVY,
            letterSpacing: '0.05em',
            lineHeight: 1.08,
          }}
        >
          {candyName}
        </div>
        <div
          style={{
            marginTop: '10px',
            fontSize: '26px',
            fontWeight: 800,
            color: '#2D3554',
            letterSpacing: '0.06em',
          }}
        >
          {candyTag} —
        </div>
      </div>
    </div>
  );
}

/**
 * =====================================================================
 * 場景二之二（鍵 3）：【聖誕拍拍印介紹】高仿真正面特寫半身會動的純向量 SVG 實景舞台
 * - 100% 致敬正面中景特寫構圖：頂部松林深綠高訂橫幅 ＋ 下方 1920x962 全動態純向量 SVG 打卡場景
 * - 6 大即時會動機關（9.6s 自動循環演繹）：
 *   1. 右側發光聖誕樹暖金小燈泡交錯呼吸閃爍
 *   2. 左下編織竹籃內聖誕帽／鹿角／星星眼鏡道具棒輕柔搖曳
 *   3. 中央超大滿版半身三人組 Pose 1 ↔ Pose 2 雙層預載零閃爍切換＋柔和呼吸律動
 *   4. 左右斜角大棚拍 LED 補光燈 ＋ 機頭單眼大鏡頭快門同步「喀嚓」高能爆閃
 *   5. 右下圓潤奶白特寫拍拍印觸控螢幕即時倒數 3 → 2 → 1 → SMILE! → 列印中 → ✓ 列印完成！
 *   6. 螢幕下方出片縫口透過 clipPath 真實「刷——」向下滑出超大清晰 AVer XMAS 2026 四格相片條！
 * =====================================================================
 */
export function PhotoBoothStageScene({ config, animKey, entryDelay = 0 }) {
  const title = config?.title || '聖誕拍拍印';
  const tagline = config?.tagline || '戴上聖誕小道具，和同事一起合照留念！';
  const openTime = config?.openTime || '13:00 – 18:00';
  const location = config?.location || '3F 員工餐廳';
  const d = (sec) => `${(entryDelay + sec).toFixed(2)}s`;

  // 狀態機：'count3' | 'count2' | 'count1' | 'flash1' | 'flash2' | 'printing' | 'done'
  const [phase, setPhase] = useState('count3');
  const [pose, setPose] = useState('1');
  const [cycleId, setCycleId] = useState(0);

  useEffect(() => {
    const baseMs = Math.round(entryDelay * 1000);
    const timers = [];
    let cancelled = false;

    const runCycle = (delayStartMs) => {
      if (cancelled) return;
      const schedule = (offsetMs, fn) => {
        const id = setTimeout(() => {
          if (!cancelled) fn();
        }, delayStartMs + offsetMs);
        timers.push(id);
      };

      schedule(0, () => {
        setPose('1');
        setPhase('count3');
        setCycleId((c) => c + 1);
      });
      schedule(1100, () => setPhase('count2'));
      schedule(2100, () => setPhase('count1'));
      // 3.1s：第一下補光燈爆閃連拍（Pose 1 俏皮舉翹鬍子揮手）
      schedule(3100, () => setPhase('flash1'));
      // 4.3s：三位同事無縫切換 Pose 2（比 YA＋比讚＋眨眼舉金星）並觸發第二次補光燈爆閃！
      schedule(4300, () => {
        setPose('2');
        setPhase('flash2');
      });
      // 5.65s：開始列印，出片槽啟動吐片動畫
      schedule(5650, () => setPhase('printing'));
      // 6.85s：列印完成 ✓，超大四格相片條完整呈現於出片槽下方
      schedule(6850, () => setPhase('done'));
      // 9.8s：自動進入下一輪歡樂連拍循環
      schedule(9800, () => runCycle(0));
    };

    runCycle(baseMs + 350);

    return () => {
      cancelled = true;
      timers.forEach((id) => clearTimeout(id));
    };
  }, [animKey, entryDelay]);

  const isCountdown = phase === 'count3' || phase === 'count2' || phase === 'count1';
  const countdownNum = phase === 'count3' ? '3' : phase === 'count2' ? '2' : '1';
  const isFlash = phase === 'flash1' || phase === 'flash2';
  const isPrinting = phase === 'printing';
  const isDone = phase === 'done';
  const showStrip = isPrinting || isDone;

  const treeLights = [
    { x: 1855, y: 215, r: 7, delay: '0.0s' },
    { x: 1810, y: 290, r: 6.5, delay: '0.6s' },
    { x: 1880, y: 315, r: 7, delay: '1.2s' },
    { x: 1792, y: 385, r: 6, delay: '0.3s' },
    { x: 1858, y: 412, r: 7.5, delay: '0.9s' },
    { x: 1896, y: 488, r: 6.5, delay: '1.5s' },
    { x: 1825, y: 515, r: 7, delay: '0.4s' },
    { x: 1876, y: 588, r: 7, delay: '1.1s' },
    { x: 1806, y: 610, r: 6, delay: '0.7s' },
  ];

  return (
    <div
      key={`photobooth-${animKey}`}
      className="intermission-canvas"
      style={{ background: '#0E3A2A' }}
    >
      {/* =========================================================
          頂部精煉高訂標題橫幅（118px）：零遮下方整個正面特寫動態大舞台
          ========================================================= */}
      <div
        className="anim-block-down"
        style={{
          animationDelay: d(0.02),
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: '118px',
          background: 'linear-gradient(90deg, #0A2E21 0%, #134534 52%, #0D3527 100%)',
          borderBottom: `4px solid ${CHAMPAGNE_GOLD}`,
          padding: '0 54px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 20,
          boxShadow: '0 12px 34px rgba(0, 0, 0, 0.32)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
          <span
            style={{
              background: BRAND_RED,
              color: '#FFFFFF',
              padding: '6px 18px',
              fontSize: '16px',
              fontWeight: 900,
              letterSpacing: '0.2em',
              boxShadow: '0 6px 16px rgba(230, 0, 18, 0.35)',
            }}
          >
            PHOTO BOOTH
          </span>
          <div
            style={{
              fontSize: '50px',
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: '0.08em',
              lineHeight: 1,
            }}
          >
            {title}
          </div>
          <span style={{ width: '2px', height: '38px', background: 'rgba(247,222,138,0.45)', display: 'inline-block' }} />
          <div
            style={{
              fontSize: '21px',
              fontWeight: 700,
              color: GOLD_BRIGHT,
              letterSpacing: '0.08em',
            }}
          >
            {tagline}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1.5px solid rgba(247, 222, 138, 0.65)',
              borderRadius: '10px',
              padding: '9px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              color: '#FFFFFF',
            }}
          >
            <div>
              <span style={{ fontSize: '13px', fontWeight: 800, color: GOLD_BRIGHT, letterSpacing: '0.14em', display: 'block' }}>
                12/16（三）開放時間
              </span>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '24px', fontWeight: 900, letterSpacing: '0.03em' }}>
                {openTime}
              </span>
            </div>
            <span style={{ width: '1.5px', height: '34px', background: 'rgba(255, 255, 255, 0.28)' }} />
            <div>
              <span style={{ fontSize: '13px', fontWeight: 800, color: GOLD_BRIGHT, letterSpacing: '0.14em', display: 'block' }}>
                活動地點
              </span>
              <span style={{ fontSize: '24px', fontWeight: 900, letterSpacing: '0.06em' }}>{location}</span>
            </div>
          </div>
          <AverBrandSvg whiteMode width={142} />
        </div>
      </div>

      {/* =========================================================
          圖層 1：溫馨 3F 員工餐廳柔焦純向量背景（左餐廳暖陽窗景散景｜右高訂多層蓬鬆立體聖誕樹）
          ========================================================= */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
      >
        <defs>
          <linearGradient id="pbFrontWarmRoom" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FAF0E2" />
            <stop offset="48%" stopColor="#EED9BF" />
            <stop offset="100%" stopColor="#DFC09E" />
          </linearGradient>
          <linearGradient id="pbFrontSunBeam" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.62" />
            <stop offset="60%" stopColor="#FFF4D6" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#FFF4D6" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="pbFrontGoldBulb" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
            <stop offset="45%" stopColor="#F7DE8A" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#E2B857" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="pbFrontBokeh" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF8DE" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FFF8DE" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="pbFrontPendantGlow" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#FFF9DF" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#F7DE8A" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F7DE8A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pbFrontTreeTier1" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#267353" />
            <stop offset="55%" stopColor="#165038" />
            <stop offset="100%" stopColor="#0D3625" />
          </linearGradient>
          <linearGradient id="pbFrontTreeTier2" x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#1E6346" />
            <stop offset="60%" stopColor="#12422E" />
            <stop offset="100%" stopColor="#09291C" />
          </linearGradient>
          <radialGradient id="pbFrontBaubleRed" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FF6B78" />
            <stop offset="45%" stopColor="#D9162E" />
            <stop offset="100%" stopColor="#7C0917" />
          </radialGradient>
          <radialGradient id="pbFrontBaubleGold" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FFF6CC" />
            <stop offset="50%" stopColor="#E2B857" />
            <stop offset="100%" stopColor="#9A6D14" />
          </radialGradient>
          {/* 單眼大光圈散景柔焦濾鏡（讓左側遠景餐廳真實退後，凸顯前景補光燈與人物！） */}
          <filter id="pbFrontDepthBlur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>

        {/* 溫暖奶油木質調室內牆面基底 */}
        <rect x="0" y="118" width="1920" height="962" fill="url(#pbFrontWarmRoom)" />

        {/* 左側柔焦 3F 員工餐廳景深空間（落地窗斜陽、北歐暖光吊燈、溫潤木桌、柔焦散景光斑） */}
        <g filter="url(#pbFrontDepthBlur)">
          {/* 落地窗格與自然冬日窗光 */}
          <rect x="-12" y="128" width="152" height="585" fill="#FBF7F0" opacity="0.72" />
          <rect x="-12" y="128" width="152" height="585" fill="none" stroke="#D2B495" strokeWidth="14" />
          <line x1="-12" y1="325" x2="140" y2="325" stroke="#D2B495" strokeWidth="10" />
          <line x1="-12" y1="520" x2="140" y2="520" stroke="#D2B495" strokeWidth="10" />
          <line x1="62" y1="128" x2="62" y2="713" stroke="#D2B495" strokeWidth="9" />
          {/* 溫潤斜射陽光光束 */}
          <polygon points="0,150 296,350 296,790 0,680" fill="url(#pbFrontSunBeam)" />

          {/* 質感淺木壁面腰板線 */}
          <rect x="140" y="118" width="154" height="962" fill="#EBD3B8" opacity="0.62" />
          <line x1="140" y1="712" x2="294" y2="712" stroke="#CAA884" strokeWidth="4" />

          {/* 頂部垂掛北歐暖金球形餐廳吊燈 */}
          <line x1="214" y1="118" x2="214" y2="214" stroke="#8C6D4F" strokeWidth="3" />
          <circle cx="214" cy="242" r="88" fill="url(#pbFrontPendantGlow)" />
          <circle cx="214" cy="236" r="24" fill="#FFFDF4" stroke="#DFC498" strokeWidth="3" />

          {/* 柔焦前景淺橡木餐廳圓桌與溫馨桌花 */}
          <ellipse cx="96" cy="792" rx="185" ry="26" fill="#C29162" opacity="0.88" />
          <rect x="-60" y="792" width="315" height="18" rx="9" fill="#B07D4F" opacity="0.88" />
          <rect x="84" y="810" width="24" height="260" fill="#9A6B40" opacity="0.78" />
          {/* 柔美散景光斑 Bokeh */}
          <circle cx="52" cy="246" r="36" fill="url(#pbFrontBokeh)" />
          <circle cx="242" cy="610" r="44" fill="url(#pbFrontBokeh)" opacity="0.65" />
          <circle cx="118" cy="654" r="26" fill="url(#pbFrontBokeh)" opacity="0.58" />
        </g>

        {/* 右側遠景暖金散景光暈 ＋ 直接沿用本網頁長官致詞／頒獎／中場休息同款的高訂純向量立體聖誕樹！ */}
        <circle cx="1825" cy="280" r="210" fill="url(#pbFrontBokeh)" opacity="0.72" />
        <StandingChristmasTreeSvg x={1828} y={1028} scale={1.06} idPrefix="photobooth" />

        {/* 正面背板雙側消光黑鋁合金立架主柱 */}
        <rect x="292" y="118" width="22" height="962" fill="#171A21" />
        <rect x="298" y="118" width="5" height="962" fill="#333B4A" />
        <rect x="1606" y="118" width="22" height="962" fill="#171A21" />
        <rect x="1612" y="118" width="5" height="962" fill="#333B4A" />
      </svg>

      {/* =========================================================
          圖層 2：100% 正面平視高仿真純向量「AVer MERRY CHRISTMAS」聖誕大背板（零色塊無損保留全松枝！）
          ========================================================= */}
      <div
        className="anim-fade-scale"
        style={{
          animationDelay: d(0.06),
          position: 'absolute',
          left: '314px',
          top: '118px',
          width: '1292px',
          height: '962px',
          overflow: 'hidden',
          zIndex: 2,
          boxShadow: '0 0 42px rgba(0, 0, 0, 0.34)',
        }}
      >
        <img
          src={`${import.meta.env.BASE_URL}assets/photobooth/pb_front_backdrop_clean.svg?v=4`}
          alt="正面聖誕大背板"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', display: 'block' }}
        />
        {/* 頂端刀鋒銳利原廠純白 AVer 向量標誌 ＋ 燙金襯線大字 MERRY CHRISTMAS */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            pointerEvents: 'none',
          }}
        >
          <AverBrandSvg whiteMode width={156} />
          <div
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: '48px',
              fontWeight: 700,
              color: '#F2D27C',
              letterSpacing: '0.06em',
              lineHeight: 1.05,
              textShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
            }}
          >
            MERRY CHRISTMAS
          </div>
        </div>
      </div>

      {/* =========================================================
          圖層 3：正中央「超大滿版半身」三位高仿真純向量合照同事
          （頭身比例 1:1 鎖定對齊 ＋ 0px 白邊 ＋ 雙層預載零閃爍切換！）
          ========================================================= */}
      <div
        className="anim-pb-people-enter"
        style={{
          animationDelay: d(0.22),
          position: 'absolute',
          left: '188px',
          bottom: '-8px',
          width: '1444px',
          height: '762px',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      >
        <div className="anim-pb-people-breath" style={{ position: 'relative', width: '100%', height: '100%' }}>
          <img
            src={`${import.meta.env.BASE_URL}assets/photobooth/pb_closeup_pose1_half.svg?v=4`}
            alt="同事歡樂合照 Pose 1"
            className={`host-svg-pose ${pose === '1' ? 'is-active' : 'is-hidden'}`}
            style={{ filter: 'drop-shadow(0 18px 34px rgba(5, 22, 14, 0.44))' }}
          />
          <img
            src={`${import.meta.env.BASE_URL}assets/photobooth/pb_closeup_pose2_half.svg?v=5`}
            alt="同事歡樂合照 Pose 2"
            className={`host-svg-pose ${pose === '2' ? 'is-active' : 'is-hidden'}`}
            style={{ filter: 'drop-shadow(0 18px 34px rgba(5, 22, 14, 0.44))' }}
          />
        </div>
      </div>

      {/* =========================================================
          圖層 4：左右斜角棚拍 LED 大補光燈 ＋ 左下聖誕道具竹籃 ＋ 右下圓潤奶白特寫拍拍印機頭
          （全手雕純向量 SVG，60fps 即時爆閃、倒數、出片槽吐出四格照！）
          ========================================================= */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        shapeRendering="geometricPrecision"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8 }}
      >
        <defs>
          <radialGradient id="pbFrontFlashGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="38%" stopColor="#FFF7D6" stopOpacity="0.65" />
            <stop offset="72%" stopColor="#F7DE8A" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="pbFrontIdleLamp" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FFFDF5" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pbFrontBeamL" x1="0%" y1="30%" x2="100%" y2="55%">
            <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#FFFDF5" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pbFrontBeamR" x1="100%" y1="30%" x2="0%" y2="55%">
            <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#FFFDF5" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pbFrontSoftbox" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#333842" />
            <stop offset="100%" stopColor="#14171D" />
          </linearGradient>
          <linearGradient id="pbFrontKioskCream" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBF5" />
            <stop offset="60%" stopColor="#F5EFE6" />
            <stop offset="100%" stopColor="#E5DACB" />
          </linearGradient>
          <linearGradient id="pbFrontKioskSide" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D7C8B7" />
            <stop offset="100%" stopColor="#BFAEA0" />
          </linearGradient>
          <filter id="pbFrontStripShadow" x="-25%" y="-10%" width="150%" height="130%">
            <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="rgba(0,0,0,0.36)" />
          </filter>
          {/* 出片縫口裁切遮罩 ＋ 三格相片獨立裁切遮罩（確保每格相片內完整呈現與現場 100% 相同之聖誕大背板！） */}
          <clipPath id="pbFrontStripClip">
            <rect x="65" y="292" width="240" height="320" />
          </clipPath>
          <clipPath id="pbFrontCell1"><rect x="-68" y="32" width="136" height="72" /></clipPath>
          <clipPath id="pbFrontCell2"><rect x="-68" y="110" width="136" height="72" /></clipPath>
          <clipPath id="pbFrontCell3"><rect x="-68" y="188" width="136" height="72" /></clipPath>
        </defs>

        {/* 左側高大斜角棚拍 LED 補光燈（向右微傾 12°） */}
        <g>
          <rect x="132" y="540" width="24" height="540" fill="#181C24" />
          <rect x="138" y="540" width="5" height="540" fill="#475569" opacity="0.55" />
          <rect x="122" y="690" width="44" height="32" rx="6" fill="#11141A" stroke="#334155" strokeWidth="2" />
          <g transform="translate(178, 404) rotate(12)">
            <rect x="-78" y="-142" width="156" height="284" rx="22" fill="url(#pbFrontSoftbox)" stroke="#0D1016" strokeWidth="3" />
            <rect x="-62" y="-126" width="124" height="252" rx="14" fill="#FFFDF8" />
            <rect x="-56" y="-120" width="112" height="240" rx="10" fill="#FFFFFF" opacity="0.96" />
          </g>
        </g>

        {/* 右側高大斜角棚拍 LED 補光燈（向左微傾 -11°） */}
        <g>
          <rect x="1724" y="564" width="22" height="516" fill="#181C24" />
          <rect x="1730" y="564" width="5" height="516" fill="#475569" opacity="0.55" />
          <g transform="translate(1712, 442) rotate(-11)">
            <rect x="-66" y="-126" width="132" height="252" rx="20" fill="url(#pbFrontSoftbox)" stroke="#0D1016" strokeWidth="3" />
            <rect x="-52" y="-112" width="104" height="224" rx="12" fill="#FFFDF8" />
          </g>
        </g>

        {/* 常駐柔光箱暖光呼吸 */}
        <g opacity={isFlash ? 0.2 : 0.62} style={{ transition: 'opacity 0.25s ease' }}>
          <ellipse cx="184" cy="406" rx="135" ry="155" fill="url(#pbFrontIdleLamp)" />
          <ellipse cx="1712" cy="442" rx="130" ry="150" fill="url(#pbFrontIdleLamp)" />
        </g>

        {/* 快門喀嚓瞬間：雙棚拍大柔光箱＋單眼鏡頭同步爆閃光暈與快門氣泡！ */}
        {isFlash && (
          <g key={`flash-${phase}-${cycleId}`} className="anim-pb-flash-burst">
            <polygon
              points="240,260 960,150 1050,1040 165,580"
              fill="url(#pbFrontBeamL)"
              opacity="0.30"
              style={{ mixBlendMode: 'screen' }}
            />
            <ellipse cx="184" cy="406" rx="235" ry="235" fill="url(#pbFrontFlashGlow)" />
            <path d="M 184 236 L 194 392 L 350 406 L 194 420 L 184 576 L 174 420 L 18 406 L 174 392 Z" fill="#FFFFFF" opacity="0.95" />

            <polygon
              points="1685,300 940,160 880,1040 1720,610"
              fill="url(#pbFrontBeamR)"
              opacity="0.28"
              style={{ mixBlendMode: 'screen' }}
            />
            <ellipse cx="1712" cy="442" rx="220" ry="220" fill="url(#pbFrontFlashGlow)" />
            <path d="M 1712 282 L 1721 428 L 1868 442 L 1721 456 L 1712 602 L 1703 456 L 1556 442 L 1703 428 Z" fill="#FFFFFF" opacity="0.95" />

            {/* 機頭單眼大鏡頭快門閃光 */}
            <ellipse cx="1669" cy="654" rx="98" ry="98" fill="url(#pbFrontFlashGlow)" />
            <path d="M 1669 574 L 1675 646 L 1747 654 L 1675 662 L 1669 734 L 1663 662 L 1591 654 L 1663 646 Z" fill="#FFFFFF" />

            {/* 背板上方活潑「喀嚓！SMILE!」快門氣泡 */}
            <g transform="translate(960, 312)">
              <rect x="-164" y="-31" width="328" height="58" rx="29" fill={BRAND_RED} stroke="#FFF4C8" strokeWidth="3.8" />
              <text
                x="0"
                y="8"
                textAnchor="middle"
                fill="#FFFFFF"
                style={{ fontFamily: "Inter, 'Noto Sans TC', sans-serif", fontSize: '25px', fontWeight: 900, letterSpacing: '0.08em' }}
              >
                {phase === 'flash1' ? '喀嚓！SMILE!' : '再換 Pose 拍一張！'}
              </text>
            </g>
          </g>
        )}

        {/* 前景左下角：純向量高仿真「聖誕拍照道具編織竹籃」（三支手拿道具棒各自輕柔搖曳！） */}
        <g transform="translate(88, 790)">
          <g className="anim-pb-prop-sway-a" style={{ transformOrigin: '86px 210px' }}>
            <g transform="translate(86, 118) rotate(-28)">
              <rect x="-5" y="0" width="10" height="150" rx="4" fill="#F2D9B1" stroke="#A67C52" strokeWidth="2" />
              <path
                d="M -8 10 C -44 -8 -62 -52 -46 -90 C -36 -106 -18 -96 -20 -72 C -12 -86 2 -98 16 -88 C 24 -80 14 -60 4 -48 C 24 -54 46 -44 42 -26 C 38 -10 14 -12 4 -4 Z"
                fill="#8C532B"
                stroke="#FFFDF7"
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <path
                d="M -8 10 C -44 -8 -62 -52 -46 -90 C -36 -106 -18 -96 -20 -72 C -12 -86 2 -98 16 -88 C 24 -80 14 -60 4 -48 C 24 -54 46 -44 42 -26 C 38 -10 14 -12 4 -4 Z"
                fill="#8C532B"
              />
            </g>
          </g>

          <g className="anim-pb-prop-sway-b" style={{ transformOrigin: '216px 210px' }}>
            <g transform="translate(216, 108) rotate(-8)">
              <rect x="-5" y="0" width="10" height="165" rx="4" fill="#F2D9B1" stroke="#A67C52" strokeWidth="2" />
              <g stroke="#FFFDF7" strokeWidth="6" strokeLinejoin="round">
                <path d="M -68 20 C -58 -58 18 -88 64 -44 C 76 -32 72 -12 56 -16 C 32 -22 18 -14 48 18 Z" fill="#D9192B" />
                <rect x="-78" y="8" width="144" height="30" rx="15" fill="#FFFFFF" />
                <circle cx="68" cy="-22" r="18" fill="#FFFFFF" />
              </g>
              <path d="M -68 20 C -58 -58 18 -88 64 -44 C 76 -32 72 -12 56 -16 C 32 -22 18 -14 48 18 Z" fill="#D9192B" />
              <rect x="-78" y="8" width="144" height="30" rx="15" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="68" cy="-22" r="18" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            </g>
          </g>

          <g className="anim-pb-prop-sway-c" style={{ transformOrigin: '362px 210px' }}>
            <g transform="translate(362, 164) rotate(8)">
              <rect x="-5" y="0" width="10" height="120" rx="4" fill="#F2D9B1" stroke="#A67C52" strokeWidth="2" />
              <g transform="translate(-44, -22)">
                <polygon
                  points="0,-42 12,-14 42,-12 18,8 26,38 0,21 -26,38 -18,8 -42,-12 -12,-14"
                  fill={CHAMPAGNE_GOLD}
                  stroke="#FFFDF7"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <polygon points="0,-24 7,-8 24,-7 10,4 15,22 0,12 -15,22 -10,4 -24,-7 -7,-8" fill="#3B3A42" />
              </g>
              <g transform="translate(44, -22)">
                <polygon
                  points="0,-42 12,-14 42,-12 18,8 26,38 0,21 -26,38 -18,8 -42,-12 -12,-14"
                  fill={CHAMPAGNE_GOLD}
                  stroke="#FFFDF7"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <polygon points="0,-24 7,-8 24,-7 10,4 15,22 0,12 -15,22 -10,4 -24,-7 -7,-8" fill="#3B3A42" />
              </g>
              <line x1="-12" y1="-22" x2="12" y2="-22" stroke={CHAMPAGNE_GOLD} strokeWidth="9" strokeLinecap="round" />
            </g>
          </g>

          {/* 編織竹籃本體 */}
          <path d="M 52 214 L 418 214 L 392 310 L 78 310 Z" fill="#C4915C" stroke="#7A522B" strokeWidth="3" />
          <g stroke="#8F6136" strokeWidth="3" opacity="0.62">
            <line x1="60" y1="242" x2="410" y2="242" />
            <line x1="68" y1="270" x2="402" y2="270" />
            <line x1="115" y1="214" x2="126" y2="306" />
            <line x1="175" y1="214" x2="182" y2="306" />
            <line x1="235" y1="214" x2="235" y2="306" />
            <line x1="295" y1="214" x2="288" y2="306" />
            <line x1="355" y1="214" x2="344" y2="306" />
          </g>
          <rect x="40" y="198" width="390" height="24" rx="12" fill="#D4A36E" stroke="#7A522B" strokeWidth="3" />
        </g>

        {/* 前景右下角：純向量高仿真「圓潤奶白特寫版拍拍印機頭」 */}
        <g transform="translate(1484, 560)">
          <rect x="-12" y="18" width="386" height="540" rx="56" fill="rgba(10, 26, 20, 0.34)" />
          <rect x="0" y="0" width="356" height="545" rx="54" fill="url(#pbFrontKioskSide)" stroke="#B09E8E" strokeWidth="2" />
          <rect x="24" y="0" width="346" height="545" rx="54" fill="url(#pbFrontKioskCream)" stroke="#FFFFFF" strokeWidth="3" />

          {/* 頂部超大立體單眼鏡頭模組 */}
          <circle cx="185" cy="94" r="46" fill="#232934" stroke="#CBD5E1" strokeWidth="4" />
          <circle cx="185" cy="94" r="33" fill="#0F141D" stroke="#475569" strokeWidth="2.5" />
          <circle cx="185" cy="94" r={isFlash ? 14 : 20} fill="#1E3A8A" style={{ transition: 'r 0.14s ease' }} />
          <circle cx="177" cy="86" r="7" fill="#93C5FD" opacity="0.88" />
          <circle cx="195" cy="102" r="3" fill="#FFFFFF" opacity="0.6" />

          {/* 動態 LED 狀態燈（倒數紅閃 → 列印暖金 → 完成翡翠綠！） */}
          <circle
            cx="256"
            cy="94"
            r="7.5"
            fill={isDone ? '#10B981' : isPrinting ? '#F59E0B' : '#EF4444'}
            className={isCountdown || isPrinting ? 'anim-pb-led-blink' : ''}
          />
          <circle
            cx="256"
            cy="94"
            r="15"
            fill={isDone ? '#10B981' : isPrinting ? '#F59E0B' : '#EF4444'}
            opacity="0.28"
          />

          {/* 中央寬大高質感觸控螢幕（依階段切換即時互動畫面！） */}
          {isCountdown && (
            <g>
              <rect x="78" y="168" width="214" height="120" rx="14" fill="#0E2A20" stroke="#1E293B" strokeWidth="5" />
              <path
                d="M 96 196 L 96 184 L 112 184 M 274 196 L 274 184 L 258 184 M 96 260 L 96 272 L 112 272 M 274 260 L 274 272 L 258 272"
                fill="none"
                stroke={GOLD_BRIGHT}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text
                x="185"
                y="205"
                textAnchor="middle"
                fill="#A7F3D0"
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 800, letterSpacing: '0.18em' }}
              >
                GET READY...
              </text>
              <text
                key={`cnt-${phase}-${cycleId}`}
                x="185"
                y="268"
                textAnchor="middle"
                fill={GOLD_BRIGHT}
                className="anim-pb-count-pop"
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '68px', fontWeight: 900 }}
              >
                {countdownNum}
              </text>
            </g>
          )}

          {isFlash && (
            <g>
              <rect x="78" y="168" width="214" height="120" rx="14" fill="#FFFDF4" stroke={GOLD_BRIGHT} strokeWidth="5" />
              <text
                x="185"
                y="226"
                textAnchor="middle"
                fill={BRAND_RED}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '36px', fontWeight: 900, letterSpacing: '0.06em' }}
              >
                SMILE!
              </text>
              <rect x="112" y="242" width="146" height="28" rx="14" fill={PINE_DARK} />
              <text
                x="185"
                y="261"
                textAnchor="middle"
                fill={GOLD_BRIGHT}
                style={{ fontFamily: "Inter, 'Noto Sans TC', sans-serif", fontSize: '14px', fontWeight: 900, letterSpacing: '0.08em' }}
              >
                {phase === 'flash1' ? 'SHOT 1 / 4 連拍中' : 'SHOT 2 / 4 連拍中'}
              </text>
            </g>
          )}

          {isPrinting && (
            <g>
              <rect x="78" y="168" width="214" height="120" rx="14" fill="#102920" stroke={GOLD_BRIGHT} strokeWidth="4.5" />
              <text
                x="185"
                y="214"
                textAnchor="middle"
                fill="#FFFFFF"
                style={{ fontFamily: "'Noto Sans TC', sans-serif", fontSize: '21px', fontWeight: 900, letterSpacing: '0.08em' }}
              >
                相片列印中...
              </text>
              <rect x="104" y="242" width="162" height="14" rx="7" fill="#1E4B3B" />
              <rect
                key={`prog-${cycleId}`}
                x="104"
                y="242"
                width="162"
                height="14"
                rx="7"
                fill={GOLD_BRIGHT}
                className="anim-pb-progress-fill"
              />
            </g>
          )}

          {isDone && (
            <g>
              <rect x="78" y="168" width="214" height="120" rx="14" fill="#102920" stroke="#34D399" strokeWidth="4.5" />
              <circle cx="134" cy="212" r="20" fill="#10B981" />
              <path d="M 125 212 L 132 219 L 144 205" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <text
                x="212"
                y="220"
                textAnchor="middle"
                fill="#FFFFFF"
                style={{ fontFamily: "'Noto Sans TC', sans-serif", fontSize: '22px', fontWeight: 900 }}
              >
                列印完成！
              </text>
              <rect x="104" y="248" width="162" height="12" rx="6" fill="#1E4B3B" />
              <rect x="104" y="248" width="162" height="12" rx="6" fill={GOLD_BRIGHT} />
            </g>
          )}

          {/* 螢幕正下方深黑出片縫口 */}
          <rect x="106" y="286" width="158" height="12" rx="6" fill="#0B0F17" stroke="#64748B" strokeWidth="1.5" />

          {/* 透過 clipPath 真實從黑色出片縫口向下「刷——」吐出的超大清晰 AVer XMAS 2026 四格相片條！ */}
          <g clipPath="url(#pbFrontStripClip)">
            {showStrip && (
              <g
                key={`strip-${cycleId}`}
                className="anim-pb-strip-slideout"
                style={{ transformOrigin: '185px 294px' }}
              >
                <g transform="translate(185, 294) rotate(-2.2)">
                  <rect x="-78" y="0" width="156" height="278" rx="4" fill="#FFFDF7" stroke={CHAMPAGNE_GOLD} strokeWidth="3" filter="url(#pbFrontStripShadow)" />
                  <rect x="-68" y="8" width="136" height="18" fill={PINE_DARK} />
                  <text
                    x="0"
                    y="21"
                    textAnchor="middle"
                    fill={GOLD_BRIGHT}
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: '11px', fontWeight: 900, letterSpacing: '0.14em' }}
                  >
                    AVer XMAS 2026
                  </text>
                  {/* 第 1 格：100% 同款現場聖誕大背板（含聖誕老公公／馴鹿／松枝／MERRY CHRISTMAS）＋ Pose 1 合照！ */}
                  <g clipPath="url(#pbFrontCell1)">
                    <image href={`${import.meta.env.BASE_URL}assets/photobooth/pb_front_backdrop_clean.svg?v=4`} x="-70" y="29" width="140" height="82" preserveAspectRatio="xMidYMin slice" />
                    <text x="0" y="42" textAnchor="middle" fill="#F2D27C" style={{ fontFamily: 'Georgia, serif', fontSize: '5.5px', fontWeight: 700, letterSpacing: '0.06em' }}>MERRY CHRISTMAS</text>
                    <image href={`${import.meta.env.BASE_URL}assets/photobooth/pb_closeup_pose1_half.svg?v=4`} x="-74" y="44" width="148" height="68" preserveAspectRatio="xMidYMin slice" />
                  </g>
                  <rect x="-68" y="32" width="136" height="72" fill="none" stroke="#D1D5DB" strokeWidth="1.5" />

                  {/* 第 2 格：100% 同款現場聖誕大背板 ＋ Pose 2 全員大換位抱胸耍酷合照！ */}
                  <g clipPath="url(#pbFrontCell2)">
                    <image href={`${import.meta.env.BASE_URL}assets/photobooth/pb_front_backdrop_clean.svg?v=4`} x="-70" y="107" width="140" height="82" preserveAspectRatio="xMidYMin slice" />
                    <text x="0" y="120" textAnchor="middle" fill="#F2D27C" style={{ fontFamily: 'Georgia, serif', fontSize: '5.5px', fontWeight: 700, letterSpacing: '0.06em' }}>MERRY CHRISTMAS</text>
                    <image href={`${import.meta.env.BASE_URL}assets/photobooth/pb_closeup_pose2_half.svg?v=5`} x="-76" y="122" width="152" height="68" preserveAspectRatio="xMidYMin slice" />
                  </g>
                  <rect x="-68" y="110" width="136" height="72" fill="none" stroke="#D1D5DB" strokeWidth="1.5" />

                  {/* 第 3 格：100% 同款現場聖誕大背板 ＋ Pose 1 溫馨特寫合照！ */}
                  <g clipPath="url(#pbFrontCell3)">
                    <image href={`${import.meta.env.BASE_URL}assets/photobooth/pb_front_backdrop_clean.svg?v=4`} x="-70" y="185" width="140" height="82" preserveAspectRatio="xMidYMin slice" />
                    <text x="0" y="198" textAnchor="middle" fill="#F2D27C" style={{ fontFamily: 'Georgia, serif', fontSize: '5.5px', fontWeight: 700, letterSpacing: '0.06em' }}>MERRY CHRISTMAS</text>
                    <image href={`${import.meta.env.BASE_URL}assets/photobooth/pb_closeup_pose1_half.svg?v=4`} x="-80" y="198" width="160" height="72" preserveAspectRatio="xMidYMin slice" />
                  </g>
                  <rect x="-68" y="188" width="136" height="72" fill="none" stroke="#D1D5DB" strokeWidth="1.5" />
                </g>
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
}
