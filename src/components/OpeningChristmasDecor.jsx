import React from 'react';
import {
  StandingChristmasTreeSvg,
  ChristmasWreathSvg,
  VelvetRibbonBells,
  FestiveGiftBoxArt,
} from './StageIntermission.jsx';

const BRAND_RED = '#E60012';
const BRAND_BLUE = '#1D2088';
const CHAMPAGNE_GOLD = '#E2B857';
const GOLD_BRIGHT = '#F7DE8A';

/**
 * 與 StageIntermission.jsx 中 FestiveGiftBoxArt 同等精緻規格之品牌紅／品牌深藍高訂禮物盒
 */
function LuxuryThemedGiftBox({ x = 0, y = 0, scale = 1, theme = 'red', idPrefix = '' }) {
  const isRed = theme === 'red';
  const b1 = isRed ? '#F01D2C' : '#2C33B8';
  const b2 = isRed ? '#C80010' : '#1D2088';
  const b3 = isRed ? '#84000A' : '#11145A';
  const l1 = isRed ? '#FF3847' : '#3B42CF';
  const l2 = isRed ? '#D00010' : '#22269A';
  const strokeColor = isRed ? '#5A0008' : '#0B0E42';
  const ribMain = isRed ? CHAMPAGNE_GOLD : '#E8ECF8';
  const ribHi = isRed ? '#FFF4C2' : '#FFFFFF';
  const knotColor = isRed ? CHAMPAGNE_GOLD : BRAND_RED;

  const bodyId = `${idPrefix}luxGiftBody-${theme}`;
  const lidId = `${idPrefix}luxGiftLid-${theme}`;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={bodyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={b1} />
          <stop offset="55%" stopColor={b2} />
          <stop offset="100%" stopColor={b3} />
        </linearGradient>
        <linearGradient id={lidId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={l1} />
          <stop offset="100%" stopColor={l2} />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="242" rx="116" ry="16" fill="rgba(17, 21, 66, 0.24)" />
      {/* 盒身 */}
      <rect
        x="24"
        y="76"
        width="192"
        height="156"
        rx="8"
        fill={`url(#${bodyId})`}
        stroke={strokeColor}
        strokeWidth="3.6"
      />
      {/* 盒蓋下緣陰影 */}
      <rect x="24" y="84" width="192" height="12" fill="rgba(10, 12, 30, 0.22)" />
      {/* 立體盒蓋 */}
      <rect
        x="12"
        y="46"
        width="216"
        height="38"
        rx="6"
        fill={`url(#${lidId})`}
        stroke={strokeColor}
        strokeWidth="3.6"
      />
      {/* 側稜與頂緣高光線 */}
      <line x1="36" y1="90" x2="36" y2="218" stroke="rgba(255,255,255,0.22)" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="22" y1="54" x2="216" y2="54" stroke="rgba(255,255,255,0.20)" strokeWidth="2.6" strokeLinecap="round" />
      {/* 雙層立體十字高級緞帶 */}
      <rect x="102" y="46" width="36" height="186" fill={ribMain} />
      <rect x="114" y="46" width="12" height="186" fill={ribHi} />
      <rect x="24" y="138" width="192" height="32" fill={ribMain} />
      <rect x="24" y="148" width="192" height="12" fill={ribHi} />
      {/* 飽滿深金勾邊立體蝴蝶結 */}
      <path
        d="M 120 46 C 90 4 50 12 62 38 C 68 50 100 48 120 46 Z"
        fill={GOLD_BRIGHT}
        stroke="#8A5E10"
        strokeWidth="3.2"
      />
      <path
        d="M 120 46 C 150 4 190 12 178 38 C 172 50 140 48 120 46 Z"
        fill={GOLD_BRIGHT}
        stroke="#8A5E10"
        strokeWidth="3.2"
      />
      <path d="M 106 38 C 88 22 70 24 72 34" fill="none" stroke="#FFFCE6" strokeWidth="3" strokeLinecap="round" opacity="0.72" />
      <path d="M 134 38 C 152 22 170 24 168 34" fill="none" stroke="#FFFCE6" strokeWidth="3" strokeLinecap="round" opacity="0.72" />
      <circle cx="120" cy="44" r="11" fill={knotColor} stroke="#FFF4C2" strokeWidth="3" />
    </g>
  );
}

/**
 * 同等高訂規格精繪：立體齒帽高光玻璃聖誕吊球（gold / red / blue）
 */
function LuxuryOrnamentBall({ cx, cordLen, r, theme = 'gold', idPrefix = '', rotDeg = 0 }) {
  const cy = cordLen + r + 8;
  const orbId = `${idPrefix}luxOrb-${theme}`;
  const capId = `${idPrefix}luxCap-${theme}`;

  const palette =
    theme === 'gold'
      ? { c0: '#FFF9D8', c1: '#E6B84C', c2: '#8F5F10', stroke: '#7D510D' }
      : theme === 'red'
      ? { c0: '#FF707B', c1: BRAND_RED, c2: '#7E040E', stroke: '#6B040C' }
      : { c0: '#6670E8', c1: BRAND_BLUE, c2: '#0D104D', stroke: '#0A0D3D' };

  const sr = theme === 'red' ? r * 0.54 : r * 0.5;

  return (
    <g
      transform={`rotate(${rotDeg.toFixed(2)}, ${cx}, 0)`}
      style={{ filter: 'drop-shadow(0 5px 8px rgba(17, 21, 66, 0.22))' }}
    >
      <defs>
        <radialGradient id={orbId} cx="34%" cy="28%" r="70%">
          <stop offset="0%" stopColor={palette.c0} />
          <stop offset="48%" stopColor={palette.c1} />
          <stop offset="100%" stopColor={palette.c2} />
        </radialGradient>
        <linearGradient id={capId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#B07A1C" />
          <stop offset="45%" stopColor="#FFF2B8" />
          <stop offset="100%" stopColor="#8A5B10" />
        </linearGradient>
      </defs>

      {/* 暖金吊線與金屬掛環 */}
      <line x1={cx} y1={0} x2={cx} y2={cordLen} stroke="#C99A36" strokeWidth="2.1" />
      <circle cx={cx} cy={cordLen + 2} r="4.2" fill="none" stroke="#C99A36" strokeWidth="2" />
      {/* 金屬齒紋吊帽 */}
      <rect
        x={cx - r * 0.36}
        y={cordLen + 4}
        width={r * 0.72}
        height="8.5"
        rx="2.4"
        fill={`url(#${capId})`}
        stroke="#7A520D"
        strokeWidth="1.3"
      />
      {/* 立體玻璃球體 */}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${orbId})`} stroke={palette.stroke} strokeWidth="1.8" />
      {/* 左上彎月玻璃反光弧與亮點 */}
      <path
        d={`M ${(cx - r * 0.62).toFixed(1)} ${(cy - r * 0.48).toFixed(1)} A ${(r * 0.76).toFixed(1)} ${(r * 0.76).toFixed(1)} 0 0 1 ${(cx + r * 0.18).toFixed(1)} ${(cy - r * 0.72).toFixed(1)}`}
        fill="none"
        stroke="rgba(255,255,255,0.68)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx={cx - r * 0.38} cy={cy - r * 0.38} r={r * 0.14} fill="#FFFFFF" opacity="0.78" />
      {/* 底部柔和暖金環境反光 */}
      <path
        d={`M ${(cx - r * 0.35).toFixed(1)} ${(cy + r * 0.72).toFixed(1)} A ${(r * 0.8).toFixed(1)} ${(r * 0.8).toFixed(1)} 0 0 0 ${(cx + r * 0.58).toFixed(1)} ${(cy + r * 0.44).toFixed(1)}`}
        fill="none"
        stroke="rgba(255,244,200,0.34)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* 球面專屬紋飾 */}
      {theme === 'gold' && (
        <>
          <path
            d={`M ${cx - r + 3} ${cy - 2} Q ${cx} ${cy + r * 0.42} ${cx + r - 3} ${cy - 2}`}
            fill="none"
            stroke="#FFF7D4"
            strokeWidth="2.1"
            opacity="0.9"
          />
          <path
            d={`M ${cx - r + 4} ${cy + 5} Q ${cx} ${cy + r * 0.58} ${cx + r - 4} ${cy + 5}`}
            fill="none"
            stroke="#8F5F10"
            strokeWidth="1.3"
            strokeDasharray="3 4"
            opacity="0.6"
          />
          <circle cx={cx} cy={cy + r * 0.18} r="2.6" fill="#FFF7D4" />
        </>
      )}

      {theme === 'red' && (
        <g stroke="#FFF4C6" strokeWidth="1.9" strokeLinecap="round" opacity="0.94">
          <line x1={cx} y1={cy - sr} x2={cx} y2={cy + sr} />
          <line x1={cx - sr} y1={cy} x2={cx + sr} y2={cy} />
          <line x1={cx - sr * 0.7} y1={cy - sr * 0.7} x2={cx + sr * 0.7} y2={cy + sr * 0.7} />
          <line x1={cx + sr * 0.7} y1={cy - sr * 0.7} x2={cx - sr * 0.7} y2={cy + sr * 0.7} />
          <circle cx={cx} cy={cy} r={r * 0.16} fill="#FFF4C6" stroke="none" />
        </g>
      )}

      {theme === 'blue' && (
        <path
          d={`M ${cx} ${cy - sr} L ${cx + sr * 0.28} ${cy - sr * 0.28} L ${cx + sr} ${cy} L ${cx + sr * 0.28} ${cy + sr * 0.28} L ${cx} ${cy + sr} L ${cx - sr * 0.28} ${cy + sr * 0.28} L ${cx - sr} ${cy} L ${cx - sr * 0.28} ${cy - sr * 0.28} Z`}
          fill={GOLD_BRIGHT}
          stroke="#FFF8D8"
          strokeWidth="0.9"
        />
      )}
    </g>
  );
}

/**
 * 同等高訂規格精繪：3D 圓柱斜紋光澤紅白拐杖糖（附迷你絲絨蝴蝶結）
 */
function LuxuryCandyCane({ x = 0, y = 0, scale = 1, rot = 18, idPrefix = '' }) {
  const clipId = `${idPrefix}ccClip`;
  const shadeId = `${idPrefix}ccShade`;
  const canePath =
    'M -8 58 L -8 -22 C -8 -44 30 -44 30 -22 C 30 -15 24 -11 19 -14 C 15 -16 15 -22 15 -22 C 15 -29 7 -29 7 -22 L 7 58 C 7 63 -8 63 -8 58 Z';
  const stripeYs = [-50, -26, -2, 22, 46, 70, 94];

  return (
    <g
      transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}
      style={{ filter: 'drop-shadow(0 5px 8px rgba(17, 21, 66, 0.22))' }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={canePath} />
        </clipPath>
        <linearGradient id={shadeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.45)" />
          <stop offset="28%" stopColor="rgba(255,255,255,0)" />
          <stop offset="72%" stopColor="rgba(20,24,64,0.06)" />
          <stop offset="100%" stopColor="rgba(20,24,64,0.28)" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="-24" y="-56" width="70" height="128" fill="#FFFDF8" />
        {stripeYs.map((sy) => (
          <polygon
            key={sy}
            points={`-32,${sy} 52,${sy - 34} 52,${sy - 22} -32,${sy + 12}`}
            fill={BRAND_RED}
          />
        ))}
        <rect x="-24" y="-56" width="70" height="128" fill={`url(#${shadeId})`} />
      </g>

      {/* 玻璃光澤亮線與精緻外框 */}
      <path
        d="M -3 55 L -3 -22 C -3 -35 16 -37 22 -28"
        fill="none"
        stroke="rgba(255,255,255,0.72)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d={canePath} fill="none" stroke="#6E0710" strokeWidth="2.2" strokeLinejoin="round" />

      {/* 頸部迷你立體紅絲絨金扣蝴蝶結 */}
      <g transform="translate(0, 2) rotate(-14)">
        <path d="M -2 2 L -16 14 L -11 17 L -13 21 L -1 9 Z" fill="#C40D1B" stroke="#66050D" strokeWidth="1.3" />
        <path d="M 2 2 L 16 14 L 11 17 L 13 21 L 1 9 Z" fill="#C40D1B" stroke="#66050D" strokeWidth="1.3" />
        <path
          d="M -1 0 C -11 -10 -24 -7 -21 2 C -19 9 -9 8 -1 3 Z"
          fill={BRAND_RED}
          stroke="#66050D"
          strokeWidth="1.4"
        />
        <path
          d="M 1 0 C 11 -10 24 -7 21 2 C 19 9 9 8 1 3 Z"
          fill={BRAND_RED}
          stroke="#66050D"
          strokeWidth="1.4"
        />
        <circle cx="0" cy="1" r="4.2" fill={GOLD_BRIGHT} stroke="#8A5E10" strokeWidth="1.3" />
      </g>
    </g>
  );
}

/**
 * 第 1 幕「開頭 6 格人物條」左下角高訂純向量聖誕裝飾佈景（532 × 290）
 * 直接沿用《長官祝福》既有五層立體聖誕樹、奢華花圈、松綠禮盒，並搭配同規格紅藍禮盒／玻璃吊球／3D 拐杖糖
 */
export function IntroChristmasCornerDecor({ t = 0 }) {
  return (
    <svg
      width="532"
      height="290"
      viewBox="0 0 532 290"
      shapeRendering="geometricPrecision"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <radialGradient id="opS1GroundShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#141840" stopOpacity="0.20" />
          <stop offset="65%" stopColor="#141840" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#141840" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 統一柔和落地地面陰影 */}
      <ellipse cx="260" cy="264" rx="224" ry="18" fill="url(#opS1GroundShadow)" />

      {/* 頂部垂掛 1（左）：高訂流光金玻璃吊球 */}
      <LuxuryOrnamentBall
        cx={46}
        cordLen={46}
        r={19}
        theme="gold"
        idPrefix="opS1a-"
        rotDeg={Math.sin(t * 2.3) * 2.1}
      />

      {/* 頂部垂掛 2（中右）：直接沿用《長官祝福》奢華 32 葉立體聖誕花圈 */}
      <g transform={`rotate(${(Math.sin(t * 1.95 + 1.0) * 1.6).toFixed(2)}, 314, 0)`}>
        <line x1="314" y1="0" x2="314" y2="30" stroke="#C99A36" strokeWidth="2.2" />
        <ChristmasWreathSvg x={314} y={72} scale={0.44} animate={false} idPrefix="opS1-" />
      </g>

      {/* 頂部垂掛 3（右）：高訂品牌紅冰晶雪花玻璃吊球 */}
      <LuxuryOrnamentBall
        cx={462}
        cordLen={62}
        r={23}
        theme="red"
        idPrefix="opS1b-"
        rotDeg={Math.sin(t * 2.45 + 2.2) * 2.3}
      />

      {/* 主角 1（左）：直接沿用《長官祝福》五層立體松枝聖誕樹 */}
      <StandingChristmasTreeSvg x={124} y={260} scale={0.285} idPrefix="opS1Tree" animate={false} />

      {/* 主角 2（中左）：高訂品牌紅 × 香檳金緞帶立體大禮盒 */}
      <LuxuryThemedGiftBox x={212} y={174} scale={0.385} theme="red" idPrefix="opS1-" />

      {/* 主角 3（中）：直接沿用主網 FestiveGiftBoxArt 松林綠金帶禮盒 */}
      <FestiveGiftBoxArt x={294} y={192} scale={0.315} animate={false} idPrefix="opS1-" />

      {/* 主角 4（中右）：高訂品牌深藍白帶金結精緻小禮盒 */}
      <LuxuryThemedGiftBox x={362} y={204} scale={0.265} theme="blue" idPrefix="opS1-" />

      {/* 主角 5（右前）：3D 圓柱斜紋光澤紅白拐杖糖 */}
      <LuxuryCandyCane x={456} y={212} scale={0.88} rot={18} idPrefix="opS1-" />

      {/* 散落四芒星芒點綴 */}
      <path d="M 226 66 L 229 76 L 239 79 L 229 82 L 226 92 L 223 82 L 213 79 L 223 76 Z" fill={CHAMPAGNE_GOLD} />
      <path d="M 498 176 L 500 183 L 507 185 L 500 187 L 498 194 L 496 187 L 489 185 L 496 183 Z" fill={BRAND_RED} opacity="0.85" />
      <path d="M 32 162 L 34 168 L 40 170 L 34 172 L 32 178 L 30 172 L 24 170 L 30 168 Z" fill={BRAND_BLUE} opacity="0.48" />
    </svg>
  );
}

/**
 * 第 4 幕「結尾 6 人合影」左下角寬幅雙樹高訂純向量聖誕裝飾佈景（856 × 340）
 * 雙樹呼應 ＋ 奢華花圈 ＋ 紅絲絨雙金鈴 ＋ 三色高訂禮盒群 ＋ 三款玻璃吊球 ＋ 3D 拐杖糖
 */
export function FinaleChristmasCornerDecor({ t = 0 }) {
  return (
    <svg
      width="856"
      height="340"
      viewBox="0 0 856 340"
      shapeRendering="geometricPrecision"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <radialGradient id="opS4GroundShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#141840" stopOpacity="0.20" />
          <stop offset="65%" stopColor="#141840" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#141840" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 柔和寬幅落地陰影 */}
      <ellipse cx="436" cy="312" rx="372" ry="20" fill="url(#opS4GroundShadow)" />

      {/* 頂部垂掛 1（左）：高訂流光金玻璃吊球 */}
      <LuxuryOrnamentBall
        cx={56}
        cordLen={56}
        r={21}
        theme="gold"
        idPrefix="opS4a-"
        rotDeg={Math.sin(t * 2.2) * 2.0}
      />

      {/* 頂部垂掛 2（中左）：直接沿用高訂紅絲絨蝴蝶結 × 雙金鈴鐺 */}
      <g transform={`rotate(${(Math.sin(t * 2.0 + 0.9) * 1.7).toFixed(2)}, 316, 0)`}>
        <line x1="316" y1="0" x2="316" y2="54" stroke="#C99A36" strokeWidth="2.2" />
        <VelvetRibbonBells x={316} y={76} scale={0.86} animate={false} idPrefix="opS4vb-" />
      </g>

      {/* 頂部垂掛 3（中右）：直接沿用《長官祝福》奢華立體聖誕花圈 */}
      <g transform={`rotate(${(Math.sin(t * 1.85 + 2.0) * 1.5).toFixed(2)}, 526, 0)`}>
        <line x1="526" y1="0" x2="526" y2="38" stroke="#C99A36" strokeWidth="2.2" />
        <ChristmasWreathSvg x={526} y={94} scale={0.54} animate={false} idPrefix="opS4-" />
      </g>

      {/* 頂部垂掛 4（右雙球）：深藍金星小吊球 ＋ 品牌紅冰晶雪花大吊球 */}
      <LuxuryOrnamentBall
        cx={678}
        cordLen={36}
        r={16}
        theme="blue"
        idPrefix="opS4b-"
        rotDeg={Math.sin(t * 2.55 + 1.6) * 2.4}
      />
      <LuxuryOrnamentBall
        cx={794}
        cordLen={56}
        r={24}
        theme="red"
        idPrefix="opS4c-"
        rotDeg={Math.sin(t * 2.35 + 3.0) * 2.1}
      />

      {/* 主角 1（左大主樹）：直接沿用《長官祝福》五層立體松枝聖誕樹 */}
      <StandingChristmasTreeSvg x={152} y={308} scale={0.345} idPrefix="opS4TreeL" animate={false} />

      {/* 主角 2（中左）：高訂品牌紅金大禮盒 */}
      <LuxuryThemedGiftBox x={262} y={206} scale={0.445} theme="red" idPrefix="opS4-" />

      {/* 主角 3（正中）：直接沿用主網 FestiveGiftBoxArt 松林綠金帶禮盒 */}
      <FestiveGiftBoxArt x={370} y={224} scale={0.375} animate={false} idPrefix="opS4-" />

      {/* 主角 4（中右）：高訂品牌深藍白帶金結禮盒 */}
      <LuxuryThemedGiftBox x={466} y={234} scale={0.325} theme="blue" idPrefix="opS4-" />

      {/* 主角 5（中右前）：3D 圓柱斜紋光澤紅白拐杖糖 */}
      <LuxuryCandyCane x={586} y={250} scale={1.02} rot={18} idPrefix="opS4-" />

      {/* 主角 6（右呼應小樹）：同款五層立體松枝聖誕樹（大小雙樹呼應） */}
      <StandingChristmasTreeSvg x={726} y={308} scale={0.235} idPrefix="opS4TreeR" animate={false} />

      {/* 散落四芒香檳金星芒點綴 */}
      <path d="M 244 108 L 247 119 L 258 122 L 247 125 L 244 136 L 241 125 L 230 122 L 241 119 Z" fill={CHAMPAGNE_GOLD} />
      <path d="M 426 90 L 428 99 L 437 101 L 428 103 L 426 112 L 424 103 L 415 101 L 424 99 Z" fill={BRAND_RED} opacity="0.84" />
      <path d="M 822 222 L 824 231 L 833 233 L 824 235 L 822 244 L 820 235 L 811 233 L 820 231 Z" fill={CHAMPAGNE_GOLD} />
      <path d="M 44 202 L 46 209 L 53 211 L 46 213 L 44 220 L 42 213 L 35 211 L 42 209 Z" fill={BRAND_BLUE} opacity="0.48" />
    </svg>
  );
}
