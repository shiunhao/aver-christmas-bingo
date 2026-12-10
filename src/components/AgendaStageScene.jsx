import React from 'react';
import { AverBrandSvg } from './StageIntermission.jsx';

export const AGENDA_STORAGE_KEY = 'aver_2026_agenda_config_v2';

export const AGENDA_ICON_OPTIONS = [
  { id: 'clapper', label: '🎬 電影打板' },
  { id: 'bingo', label: '🎱 賓果球' },
  { id: 'ticket', label: '🎟️ 電影票' },
  { id: 'gift', label: '🎁 禮物盒' },
  { id: 'bottle', label: '🍾 水瓶君' },
  { id: 'sparkles', label: '✨ 三星芒' },
];

export const DEFAULT_AGENDA_CONFIG = {
  kicker: '2026 耶誕特別企劃',
  enPill: "TODAY'S EVENT AGENDA",
  title: '今日活動大綱',
  subtitleLine1: '精彩好戲接力登場',
  subtitleLine2: '陪您共度歡樂午後',
  items: [
    { id: 'item-1', title: '溫馨揭幕・長官祝福', sub: '高階長官親筆祝福影片獻映，共慶歲末時光', iconId: 'clapper' },
    { id: 'item-2', title: '聖誕幸運賓果', sub: '全場手機掃碼連線對獎，快手喊 BINGO 贏走 500 元獎金！', iconId: 'bingo' },
    { id: 'item-3', title: '聖誕祝福抽獎', sub: '祝福卡驚喜開抽，人氣電影票好禮幸運帶回家！', iconId: 'ticket' },
    { id: 'item-4', title: '推倒吧！水瓶君', sub: '團隊接力熱血推瓶，一起歡呼挑戰最高分！', iconId: 'bottle' },
    { id: 'item-5', title: '堅持到底抽獎', sub: '留到最後享驚喜！精選禮券與神祕尾牙大獎等你抽！', iconId: 'gift' },
    { id: 'item-6', title: '活動結束・溫馨散場', sub: '感謝全體同仁熱情參與，祝福耶誕快樂・我們尾牙見！', iconId: 'sparkles' },
  ],
};

/**
 * 安全讀取本機儲存之今日活動大綱設定，資料缺損時自動補回預設值
 */
export function loadAgendaConfig() {
  try {
    const raw = window.localStorage.getItem(AGENDA_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AGENDA_CONFIG, items: DEFAULT_AGENDA_CONFIG.items.map((x) => ({ ...x })) };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_AGENDA_CONFIG, items: DEFAULT_AGENDA_CONFIG.items.map((x) => ({ ...x })) };
    }
    const items = Array.isArray(parsed.items) && parsed.items.length > 0
      ? parsed.items.map((it, idx) => ({
          id: typeof it?.id === 'string' && it.id ? it.id : `item-${idx + 1}`,
          title: typeof it?.title === 'string' ? it.title : '',
          sub: typeof it?.sub === 'string' ? it.sub : '',
          iconId: AGENDA_ICON_OPTIONS.some((o) => o.id === it?.iconId) ? it.iconId : 'sparkles',
        }))
      : DEFAULT_AGENDA_CONFIG.items.map((x) => ({ ...x }));

    return {
      kicker: typeof parsed.kicker === 'string' ? parsed.kicker : DEFAULT_AGENDA_CONFIG.kicker,
      enPill: typeof parsed.enPill === 'string' ? parsed.enPill : DEFAULT_AGENDA_CONFIG.enPill,
      title: typeof parsed.title === 'string' ? parsed.title : DEFAULT_AGENDA_CONFIG.title,
      subtitleLine1: typeof parsed.subtitleLine1 === 'string' ? parsed.subtitleLine1 : DEFAULT_AGENDA_CONFIG.subtitleLine1,
      subtitleLine2: typeof parsed.subtitleLine2 === 'string' ? parsed.subtitleLine2 : DEFAULT_AGENDA_CONFIG.subtitleLine2,
      items,
    };
  } catch {
    return { ...DEFAULT_AGENDA_CONFIG, items: DEFAULT_AGENDA_CONFIG.items.map((x) => ({ ...x })) };
  }
}

/**
 * 安全寫入今日活動大綱設定至 localStorage
 */
export function saveAgendaConfig(cfg) {
  try {
    window.localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // 忽略無痕模式或瀏覽器儲存空間限制
  }
}

/**
 * 繪製卡片尾端專屬純向量動態 SVG 小圖示（帶獨立索引漸層 ID 避免 DOM 碰撞）
 */
function renderAgendaVectorIcon(iconId, idx, size = 54) {
  const svgStyle = { width: `${size}px`, height: `${size}px`, display: 'block', overflow: 'visible' };

  if (iconId === 'clapper') {
    const gradId = `agenda-ico-clapGold-${idx}`;
    return (
      <svg viewBox="0 0 52 52" fill="none" style={svgStyle} shapeRendering="geometricPrecision">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF2B8" />
            <stop offset="100%" stopColor="#E2B857" />
          </linearGradient>
        </defs>
        <rect x="8" y="19" width="36" height="25" rx="4.5" fill="#10154B" stroke="#F7DE8A" strokeWidth="2.2" />
        <line x1="8" y1="25" x2="44" y2="25" stroke="rgba(247,222,138,0.45)" strokeWidth="1.4" />
        <path
          d="M22.5 29.5 L33.5 35.5 L22.5 41.5 Z"
          fill={`url(#${gradId})`}
          stroke="#FFF7D6"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <g className="anim-agenda-clapper-top">
          <rect x="8" y="12.5" width="36" height="6.8" rx="2.5" fill="#FFFFFF" stroke="#F7DE8A" strokeWidth="1.6" />
          <path d="M12 12.5 H17.5 L14.5 19.3 H9 Z" fill="#E60012" />
          <path d="M22 12.5 H27.5 L24.5 19.3 H19 Z" fill="#E60012" />
          <path d="M32 12.5 H37.5 L34.5 19.3 H29 Z" fill="#E60012" />
          <circle cx="10.8" cy="15.9" r="1.4" fill="#F7DE8A" />
        </g>
      </svg>
    );
  }

  if (iconId === 'bingo') {
    const gradId = `agenda-ico-bingoBall-${idx}`;
    return (
      <svg viewBox="0 0 52 52" fill="none" style={svgStyle} shapeRendering="geometricPrecision">
        <defs>
          <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FF5462" />
            <stop offset="55%" stopColor="#E60012" />
            <stop offset="100%" stopColor="#9A000C" />
          </radialGradient>
        </defs>
        <g className="anim-agenda-bingo-ball">
          <circle cx="26" cy="27" r="18" fill={`url(#${gradId})`} stroke="#F7DE8A" strokeWidth="2.2" />
          <circle cx="26" cy="27" r="10.2" fill="#FFFFFF" />
          <text
            x="26"
            y="32"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
            fontSize="15.5"
            fontWeight="900"
            fill="#C80010"
          >
            B
          </text>
          <ellipse cx="34.5" cy="16.2" rx="4.2" ry="2.1" transform="rotate(-32 34.5 16.2)" fill="rgba(255,255,255,0.62)" />
        </g>
        <path
          className="anim-agenda-sparkle-side"
          d="M10 10 L11.5 13 L14.5 14.5 L11.5 16 L10 19 L8.5 16 L5.5 14.5 L8.5 13 Z"
          fill="#F7DE8A"
        />
      </svg>
    );
  }

  if (iconId === 'ticket') {
    const gradId = `agenda-ico-ticket-${idx}`;
    return (
      <svg viewBox="0 0 52 52" fill="none" style={svgStyle} shapeRendering="geometricPrecision">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF3B4A" />
            <stop offset="100%" stopColor="#B8000E" />
          </linearGradient>
        </defs>
        <g className="anim-agenda-ticket-tilt">
          <path
            d="M6 16 H46 V22 A4 4 0 0 0 46 30 V36 H6 V30 A4 4 0 0 0 6 22 Z"
            fill={`url(#${gradId})`}
            stroke="#F7DE8A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="34" y1="16.5" x2="34" y2="35.5" stroke="#F7DE8A" strokeWidth="1.6" strokeDasharray="2.6 2.4" />
          <path
            d="M20 20.5 L21.8 24.1 L25.8 24.7 L22.9 27.5 L23.6 31.4 L20 29.5 L16.4 31.4 L17.1 27.5 L14.2 24.7 L18.2 24.1 Z"
            fill="#FFF2B8"
            stroke="#E2B857"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <line x1="38" y1="22.5" x2="42.5" y2="22.5" stroke="#FFF7D6" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="38" y1="26" x2="41.8" y2="26" stroke="#FFF7D6" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="38" y1="29.5" x2="42.5" y2="29.5" stroke="#FFF7D6" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <path
          className="anim-agenda-sparkle-side"
          d="M42 9 L43.2 11.6 L45.8 12.8 L43.2 14 L42 16.6 L40.8 14 L38.2 12.8 L40.8 11.6 Z"
          fill="#FFF2B8"
        />
        <path
          className="anim-agenda-sparkle-side"
          d="M10.5 36.5 L11.4 38.4 L13.3 39.3 L11.4 40.2 L10.5 42.1 L9.6 40.2 L7.7 39.3 L9.6 38.4 Z"
          fill="#F7DE8A"
        />
      </svg>
    );
  }

  if (iconId === 'gift') {
    const gradId = `agenda-ico-giftBox-${idx}`;
    return (
      <svg viewBox="0 0 52 52" fill="none" style={svgStyle} shapeRendering="geometricPrecision">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF3B4A" />
            <stop offset="100%" stopColor="#B8000E" />
          </linearGradient>
        </defs>
        <rect x="11" y="23" width="30" height="21" rx="3.5" fill={`url(#${gradId})`} stroke="#F7DE8A" strokeWidth="1.8" />
        <rect x="23" y="23" width="6" height="21" fill="#F7DE8A" />
        <rect x="11" y="31" width="30" height="4" fill="#E2B857" opacity="0.9" />
        <g className="anim-agenda-gift-lid">
          <rect x="8.5" y="16.5" width="35" height="7" rx="2.5" fill="#E60012" stroke="#F7DE8A" strokeWidth="1.8" />
          <rect x="23" y="16.5" width="6" height="7" fill="#FFF2B8" />
          <path d="M26 16.5 C21 16.5 15 13 17 9 C19 5.5 24 11 26 16.5 Z" fill="#F7DE8A" stroke="#FFF9DF" strokeWidth="1.1" />
          <path d="M26 16.5 C31 16.5 37 13 35 9 C33 5.5 28 11 26 16.5 Z" fill="#E2B857" stroke="#FFF9DF" strokeWidth="1.1" />
          <circle cx="26" cy="16" r="2.6" fill="#FFF7D6" stroke="#C80010" strokeWidth="1" />
        </g>
        <path
          className="anim-agenda-sparkle-side"
          d="M10 10 L11 12.2 L13.2 13.2 L11 14.2 L10 16.4 L9 14.2 L6.8 13.2 L9 12.2 Z"
          fill="#FFF2B8"
        />
        <path
          className="anim-agenda-sparkle-side"
          d="M42.5 9.5 L43.4 11.4 L45.3 12.3 L43.4 13.2 L42.5 15.1 L41.6 13.2 L39.7 12.3 L41.6 11.4 Z"
          fill="#F7DE8A"
        />
      </svg>
    );
  }

  if (iconId === 'bottle') {
    const gradId = `agenda-ico-water-${idx}`;
    return (
      <svg viewBox="0 0 52 52" fill="none" style={svgStyle} shapeRendering="geometricPrecision">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DDF5FF" />
            <stop offset="55%" stopColor="#7ED8FF" />
            <stop offset="100%" stopColor="#3BA8E8" />
          </linearGradient>
        </defs>
        <g className="anim-agenda-bottle-body">
          <rect x="20.5" y="9" width="7" height="4.5" rx="1.5" fill="#E60012" stroke="#F7DE8A" strokeWidth="1.3" />
          <path
            d="M21 13.5 H27 L29.5 18.5 C31.5 20 32.5 22 32.5 24.5 V41.5 C32.5 43.4 31 45 29 45 H19 C17 45 15.5 43.4 15.5 41.5 V24.5 C15.5 22 16.5 20 18.5 18.5 L21 13.5 Z"
            fill={`url(#${gradId})`}
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect x="15.5" y="25.5" width="17" height="10.5" fill="#151A68" stroke="#F7DE8A" strokeWidth="1.3" />
          <path d="M18.5 30.8 Q21 28.5 24 30.8 T29.5 30.8" stroke="#F7DE8A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <line x1="18.8" y1="21" x2="18.8" y2="24" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
        </g>
        <path d="M36.5 21 C39.5 23.5 40.5 27.5 38.5 31" stroke="#F7DE8A" strokeWidth="2" strokeLinecap="round" />
        <path d="M40.5 18.5 C44.5 22 45.5 28 42.5 33" stroke="#E2B857" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        <circle className="anim-agenda-bottle-bubble" cx="31" cy="10.5" r="2.6" fill="#FFFFFF" stroke="#7ED8FF" strokeWidth="1" />
        <circle className="anim-agenda-bottle-bubble" cx="35.5" cy="6.8" r="1.8" fill="#F7DE8A" />
      </svg>
    );
  }

  const gradId = `agenda-ico-starGold-${idx}`;
  return (
    <svg viewBox="0 0 52 52" fill="none" style={svgStyle} shapeRendering="geometricPrecision">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF7D6" />
          <stop offset="50%" stopColor="#F7DE8A" />
          <stop offset="100%" stopColor="#E2B857" />
        </linearGradient>
      </defs>
      <g className="anim-agenda-sparkle-main">
        <path
          d="M26 8 L30.2 21.8 L44 26 L30.2 30.2 L26 44 L21.8 30.2 L8 26 L21.8 21.8 Z"
          fill={`url(#${gradId})`}
          stroke="#FFFDF4"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M26 16.5 L28 24 L35.5 26 L28 28 L26 35.5 L24 28 L16.5 26 L24 24 Z" fill="#FFFFFF" opacity="0.82" />
      </g>
      <path
        className="anim-agenda-sparkle-side"
        d="M40 8.5 L41.5 13 L46 14.5 L41.5 16 L40 20.5 L38.5 16 L34 14.5 L38.5 13 Z"
        fill="#FFFFFF"
      />
      <path
        className="anim-agenda-sparkle-side"
        d="M12.5 34 L13.8 37.8 L17.6 39.1 L13.8 40.4 L12.5 44.2 L11.2 40.4 L7.4 39.1 L11.2 37.8 Z"
        fill="#FFF2B8"
      />
      <circle cx="13" cy="13.5" r="1.6" fill="#F7DE8A" />
      <circle cx="40.5" cy="39" r="1.5" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

/**
 * 1920×1080 大螢幕「今日活動大綱」專屬舞台頁面（純淨五項列表 ＋ 單層深藍斜切 ＋ 5 組純向量動態小 Icon）
 */
export function AgendaStageScene({ config, animKey = 1, entryDelay = 0 }) {
  const cfg = config || DEFAULT_AGENDA_CONFIG;
  const items = Array.isArray(cfg.items) && cfg.items.length > 0 ? cfg.items : DEFAULT_AGENDA_CONFIG.items;
  const count = items.length;

  // 依項目數量自適應尺寸，5 項以下維持定稿 1:1 黃金比例，6~7 項等比收斂確保絕不溢出畫面
  const metrics = count <= 5
    ? { cardHeight: 156, gap: 24, badgeSize: 108, numFont: 44, titleFont: 45, subFont: 25, iconBox: 82, svgSize: 54 }
    : count === 6
    ? { cardHeight: 132, gap: 18, badgeSize: 92, numFont: 38, titleFont: 38, subFont: 22, iconBox: 72, svgSize: 46 }
    : { cardHeight: 114, gap: 14, badgeSize: 82, numFont: 34, titleFont: 34, subFont: 20, iconBox: 66, svgSize: 42 };

  return (
    <div className="intermission-canvas" style={{ background: '#F6F1E7' }}>
      {/* 溫潤米白底圖細格紋 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(29, 32, 136, 0.052) 1px, transparent 1px), linear-gradient(to bottom, rgba(29, 32, 136, 0.052) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          pointerEvents: 'none',
        }}
      />

      {/* 左側 AVer 品牌紅豎柱 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '58px',
          height: '1080px',
          background: 'linear-gradient(180deg, #E60012 0%, #B8000E 100%)',
          zIndex: 2,
        }}
      />

      {/* 右側單層品牌皇家深藍斜切巨塊（僅保留單層漸層，無次層斜線色塊） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(135deg, #1F2394 0%, #171B76 55%, #111552 100%)',
          clipPath: 'polygon(692px 0, 1920px 0, 1920px 1080px, 608px 1080px)',
          zIndex: 1,
        }}
      />

      {/* 建築紅金雙斜切線與星芒綴飾 */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}
      >
        <line x1="676" y1="0" x2="592" y2="1080" stroke="#E60012" strokeWidth="3.6" />
        <line x1="704" y1="0" x2="620" y2="1080" stroke="#E2B857" strokeWidth="2.4" opacity="0.82" />
        <path d="M 1838 54 L 1843 68 L 1857 73 L 1843 78 L 1838 92 L 1833 78 L 1819 73 L 1833 68 Z" fill="#F7DE8A" opacity="0.9" />
        <path d="M 1785 1012 L 1789 1023 L 1800 1027 L 1789 1031 L 1785 1042 L 1781 1031 L 1770 1027 L 1781 1023 Z" fill="#E2B857" opacity="0.72" />
      </svg>

      {/* 左欄主視覺區（品牌識別 ＋ 大標題 ＋ 折行引導語 ＋ 純向量聖誕場景） */}
      <div
        key={`left-${animKey}`}
        className="agenda-left-enter"
        style={{
          position: 'absolute',
          left: '104px',
          top: '68px',
          width: '500px',
          height: '970px',
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          animationDelay: `${entryDelay}s`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <AverBrandSvg width={186} />
          <div style={{ width: '2.5px', height: '28px', background: '#E60012', borderRadius: '2px' }} />
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#1D2088', letterSpacing: '0.14em' }}>
            {cfg.kicker || DEFAULT_AGENDA_CONFIG.kicker}
          </div>
        </div>

        <div style={{ marginTop: '54px' }}>
          <div
            style={{
              display: 'inline-block',
              background: '#E60012',
              color: '#FFFFFF',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 800,
              fontSize: '15px',
              letterSpacing: '0.22em',
              padding: '8px 16px',
              borderRadius: '4px',
              marginBottom: '20px',
            }}
          >
            {cfg.enPill || DEFAULT_AGENDA_CONFIG.enPill}
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: '76px',
              fontWeight: 900,
              color: '#111542',
              lineHeight: 1.12,
              letterSpacing: '0.04em',
            }}
          >
            {cfg.title || DEFAULT_AGENDA_CONFIG.title}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '22px' }}>
            <div style={{ width: '88px', height: '7px', background: '#E60012', borderRadius: '4px' }} />
            <div style={{ width: '170px', height: '7px', background: '#E2B857', borderRadius: '4px' }} />
          </div>
          <p
            style={{
              margin: '24px 0 0',
              fontSize: '29px',
              fontWeight: 800,
              color: '#1D2088',
              lineHeight: 1.48,
              letterSpacing: '0.04em',
            }}
          >
            {cfg.subtitleLine1 || DEFAULT_AGENDA_CONFIG.subtitleLine1}
            <br />
            {cfg.subtitleLine2 || DEFAULT_AGENDA_CONFIG.subtitleLine2}
          </p>
        </div>

        {/* 左下方場景布置：5層立體聖誕樹 ＋ 戴聖誕帽 AVer PTZ 攝影機 ＋ 雙色禮物盒群 */}
        <div style={{ marginTop: 'auto', marginLeft: '-12px', marginBottom: '4px' }}>
          <svg width="496" height="445" viewBox="0 0 496 445" shapeRendering="geometricPrecision">
            <defs>
              <radialGradient id="agenda-floorShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#111542" stopOpacity="0.28" />
                <stop offset="65%" stopColor="#111542" stopOpacity="0.11" />
                <stop offset="100%" stopColor="#111542" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="agenda-trunkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#482712" />
                <stop offset="48%" stopColor="#7E4D2B" />
                <stop offset="100%" stopColor="#3A1F0D" />
              </linearGradient>
              <linearGradient id="agenda-giftGreenBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1F7557" />
                <stop offset="55%" stopColor="#14563F" />
                <stop offset="100%" stopColor="#0D3B2B" />
              </linearGradient>
              <linearGradient id="agenda-giftGreenLid" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2A8E6B" />
                <stop offset="100%" stopColor="#165C43" />
              </linearGradient>
              <linearGradient id="agenda-giftRedBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E60012" />
                <stop offset="55%" stopColor="#BA000E" />
                <stop offset="100%" stopColor="#7D0009" />
              </linearGradient>
              <linearGradient id="agenda-giftRedLid" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FF2E3D" />
                <stop offset="100%" stopColor="#C80010" />
              </linearGradient>
              <linearGradient id="agenda-camBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#434756" />
                <stop offset="45%" stopColor="#252834" />
                <stop offset="100%" stopColor="#12141B" />
              </linearGradient>
              <linearGradient id="agenda-camArm" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3B3F4E" />
                <stop offset="50%" stopColor="#232632" />
                <stop offset="100%" stopColor="#12141B" />
              </linearGradient>
              <radialGradient id="agenda-camLens" cx="38%" cy="34%" r="68%">
                <stop offset="0%" stopColor="#6A5BFF" />
                <stop offset="40%" stopColor="#2E2978" />
                <stop offset="82%" stopColor="#141436" />
                <stop offset="100%" stopColor="#090A18" />
              </radialGradient>
              <radialGradient id="agenda-camStarGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF7C8" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#F7DE8A" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#F7DE8A" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="agenda-santaHatRed" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF2938" />
                <stop offset="65%" stopColor="#D90011" />
                <stop offset="100%" stopColor="#8E000A" />
              </linearGradient>
            </defs>

            {/* 統一落地地面柔影 */}
            <ellipse cx="238" cy="414" rx="212" ry="26" fill="url(#agenda-floorShadow)" />

            {/* 1. 後方中左：5 層立體聖誕樹 */}
            <g transform="translate(182, 392) scale(0.49)">
              <ellipse cx="0" cy="6" rx="230" ry="32" fill="rgba(17,21,66,0.22)" />
              <path d="M -36 -112 L 36 -112 L 46 -2 Q 0 12 -46 -2 Z" fill="url(#agenda-trunkGrad)" stroke="#2C1609" strokeWidth="2.4" />
              <path d="M -14 -106 L -18 -6" stroke="rgba(255,220,180,0.24)" strokeWidth="4.5" strokeLinecap="round" />
              {/* 第 5 層 */}
              <path d="M 0 -326 Q -134 -236 -272 -116 Q -200 -82 -136 -108 Q -150 -68 -50 -78 Q 0 -60 50 -78 Q 150 -68 136 -108 Q 200 -82 272 -116 Q 134 -236 0 -326 Z" fill="#0A2B20" />
              <path d="M 0 -320 Q -124 -234 -252 -124 Q -180 -96 -120 -118 Q -130 -82 -42 -90 Q 0 -76 42 -90 Q 130 -82 120 -118 Q 180 -96 252 -124 Q 124 -234 0 -320 Z" fill="#134232" />
              <path d="M 0 -312 Q -98 -236 -188 -144 Q -122 -126 -64 -140 Q 0 -122 64 -140 Q 122 -126 188 -144 Q 98 -236 0 -312 Z" fill="#1F654C" opacity="0.92" />
              {/* 第 4 層 */}
              <path d="M 0 -448 Q -112 -360 -230 -248 Q -168 -218 -112 -242 Q -124 -206 -42 -216 Q 0 -202 42 -216 Q 124 -206 112 -242 Q 168 -218 230 -248 Q 112 -360 0 -448 Z" fill="#0B2E22" />
              <path d="M 0 -442 Q -102 -360 -212 -256 Q -150 -230 -96 -250 Q -106 -218 -34 -226 Q 0 -214 34 -226 Q 106 -218 96 -250 Q 150 -230 212 -256 Q 102 -360 0 -442 Z" fill="#154B38" />
              <path d="M 0 -434 Q -80 -360 -158 -274 Q -100 -258 -52 -270 Q 0 -254 52 -270 Q 100 -258 158 -274 Q 80 -360 0 -434 Z" fill="#226E53" opacity="0.92" />
              {/* 第 3 層 */}
              <path d="M 0 -562 Q -92 -478 -188 -378 Q -136 -352 -90 -372 Q -98 -340 -32 -350 Q 0 -338 32 -350 Q 98 -340 90 -372 Q 136 -352 188 -378 Q 92 -478 0 -562 Z" fill="#0C3124" />
              <path d="M 0 -556 Q -84 -478 -172 -386 Q -122 -362 -78 -380 Q -84 -352 -26 -360 Q 0 -348 26 -360 Q 84 -352 78 -380 Q 122 -362 172 -386 Q 84 -478 0 -556 Z" fill="#18543F" />
              <path d="M 0 -548 Q -64 -478 -128 -402 Q -80 -388 -40 -398 Q 0 -384 40 -398 Q 80 -388 128 -402 Q 64 -478 0 -548 Z" fill="#277C5D" opacity="0.92" />
              {/* 第 2 層 */}
              <path d="M 0 -664 Q -70 -594 -146 -504 Q -104 -482 -68 -498 Q -74 -472 -22 -480 Q 0 -470 22 -480 Q 74 -472 68 -498 Q 104 -482 146 -504 Q 70 -594 0 -664 Z" fill="#0E3629" />
              <path d="M 0 -658 Q -64 -594 -132 -512 Q -92 -492 -58 -506 Q -62 -482 -18 -490 Q 0 -480 18 -490 Q 62 -482 58 -506 Q 92 -492 132 -512 Q 64 -594 0 -658 Z" fill="#1C5F47" />
              <path d="M 0 -650 Q -50 -594 -98 -526 Q -60 -514 -28 -522 Q 0 -510 28 -522 Q 60 -514 98 -526 Q 50 -594 0 -650 Z" fill="#2D8B68" opacity="0.92" />
              {/* 第 1 層 */}
              <path d="M 0 -758 Q -52 -704 -104 -630 Q -70 -614 -40 -626 Q -38 -608 0 -614 Q 38 -608 40 -626 Q 70 -614 104 -630 Q 52 -704 0 -758 Z" fill="#103C2D" />
              <path d="M 0 -752 Q -46 -704 -92 -638 Q -58 -624 -30 -634 Q 0 -624 30 -634 Q 58 -624 92 -638 Q 46 -704 0 -752 Z" fill="#206B50" />
              <path d="M 0 -744 Q -30 -704 -62 -650 Q -30 -642 0 -648 Q 30 -642 62 -650 Q 30 -704 0 -744 Z" fill="#349A74" opacity="0.92" />
              {/* 暖金燈串與微燈泡 */}
              <g fill="none" stroke="#F7DE8A" strokeWidth="3.2" strokeLinecap="round" opacity="0.9">
                <path d="M -82 -634 Q 0 -610 82 -634" />
                <path d="M -120 -510 Q 0 -468 120 -510" />
                <path d="M -162 -386 Q 0 -334 162 -386" />
                <path d="M -202 -258 Q 0 -198 202 -258" />
                <path d="M -240 -126 Q 0 -64 240 -126" />
              </g>
              <g fill="#FFF7D0">
                <circle cx="-54" cy="-625" r="4.5" /><circle cx="0" cy="-618" r="5" /><circle cx="54" cy="-625" r="4.5" />
                <circle cx="-86" cy="-498" r="4.6" /><circle cx="-32" cy="-484" r="5" /><circle cx="32" cy="-484" r="5" /><circle cx="86" cy="-498" r="4.6" />
                <circle cx="-118" cy="-372" r="4.8" /><circle cx="-56" cy="-354" r="5" /><circle cx="0" cy="-348" r="5.2" /><circle cx="56" cy="-354" r="5" /><circle cx="118" cy="-372" r="4.8" />
                <circle cx="-154" cy="-242" r="5" /><circle cx="-84" cy="-222" r="5" /><circle cx="0" cy="-214" r="5.5" /><circle cx="84" cy="-222" r="5" /><circle cx="154" cy="-242" r="5" />
                <circle cx="-186" cy="-110" r="5" /><circle cx="-106" cy="-90" r="5.2" /><circle cx="0" cy="-82" r="5.6" /><circle cx="106" cy="-90" r="5.2" /><circle cx="186" cy="-110" r="5" />
              </g>
              {/* 立體彩球 */}
              <circle cx="-36" cy="-540" r="13" fill="#E60012" stroke="#E2B857" strokeWidth="2.4" />
              <circle cx="48" cy="-534" r="13" fill="#E2B857" stroke="#FFF3C4" strokeWidth="2.4" />
              <circle cx="-62" cy="-444" r="14" fill="#E2B857" stroke="#FFF3C4" strokeWidth="2.4" />
              <circle cx="-8" cy="-412" r="15" fill="#E60012" stroke="#E2B857" strokeWidth="2.6" />
              <circle cx="-74" cy="-332" r="15.5" fill="#E60012" stroke="#E2B857" strokeWidth="2.6" />
              <circle cx="82" cy="-336" r="15.5" fill="#1D2088" stroke="#F7DE8A" strokeWidth="2.6" />
              <circle cx="-112" cy="-168" r="15.5" fill="#1D2088" stroke="#F7DE8A" strokeWidth="2.4" />
              <circle cx="14" cy="-146" r="16.5" fill="#E60012" stroke="#E2B857" strokeWidth="2.6" />
              <circle cx="122" cy="-166" r="15" fill="#E2B857" stroke="#FFF3C4" strokeWidth="2.4" />
              {/* 樹頂大金星 */}
              <path d="M 0 -834 L 16 -788 L 64 -788 L 26 -758 L 40 -712 L 0 -740 L -40 -712 L -26 -758 L -64 -788 L -16 -788 Z" fill="#F7DE8A" stroke="#A67418" strokeWidth="3.2" />
            </g>

            {/* 2. 右前方焦點：戴紅白聖誕帽的 AVer PTZ 攝影機 */}
            <g transform="translate(364, 326) scale(0.92)">
              <ellipse cx="0" cy="96" rx="78" ry="13" fill="rgba(17, 21, 66, 0.24)" />
              <path d="M -68 38 L -54 24 L 54 24 L 68 38 L 68 82 C 68 88 63 92 56 92 L -56 92 C -63 92 -68 88 -68 82 Z" fill="url(#agenda-camBody)" stroke="#101218" strokeWidth="3.2" strokeLinejoin="round" />
              <path d="M -64 40 L 64 40" stroke="rgba(255,255,255,0.22)" strokeWidth="2.2" />
              <path d="M -52 28 L 52 28" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
              {/* 純白原廠 AVer Logo（SVG inline） */}
              <g transform="translate(0, 52.5) scale(0.172) translate(-249.4, 343.6)" fill="#FFFFFF">
                <path d="M 163.341 -331.537 L 160.335 -366.992 L 160.087 -366.992 L 143.337 -331.537 Z M 196.104 -294.924 L 166.600 -294.924 L 165.256 -310.870 L 133.517 -310.870 L 125.941 -294.924 L 93.509 -294.924 L 148.533 -392.316 L 180.627 -392.316 Z" />
                <path d="M 261.850 -332.742 C 261.850 -352.757 274.789 -369.737 292.747 -375.786 L 302.036 -392.316 L 269.417 -392.316 L 234.941 -322.952 L 234.683 -322.952 L 225.981 -392.316 L 196.075 -392.316 L 214.811 -294.924 L 247.372 -294.924 L 262.969 -322.727 C 262.250 -325.956 262.250 -329.300 261.850 -332.742" />
                <path d="M 278.831 -334.398 C 278.798 -334.349 278.763 -334.300 278.733 -334.262 L 278.727 -334.229 C 278.704 -334.629 278.727 -335.010 278.733 -335.397 C 278.704 -347.098 287.817 -357.582 300.558 -359.710 C 301.150 -359.809 301.733 -359.883 302.325 -359.944 C 302.900 -359.982 303.464 -360.020 304.035 -360.020 C 309.660 -360.069 314.482 -358.085 317.960 -354.711 C 320.047 -352.921 321.541 -350.412 322.037 -347.465 C 323.138 -340.872 319.131 -335.864 312.625 -334.776 C 310.203 -334.355 306.352 -335.427 304.094 -337.314 C 303.891 -337.468 303.510 -337.782 303.510 -337.782 C 303.144 -338.169 302.771 -338.511 302.374 -338.820 C 299.280 -342.303 294.546 -344.139 289.633 -343.324 C 284.519 -342.469 280.518 -338.926 278.831 -334.398 M 341.683 -318.107 C 336.408 -309.949 327.173 -304.143 316.272 -303.199 C 302.374 -302.002 289.819 -309.025 284.131 -319.928 C 283.460 -321.053 282.925 -322.222 282.699 -323.545 C 282.638 -323.885 282.575 -324.216 282.548 -324.567 L 282.548 -324.604 C 282.548 -324.654 282.537 -324.683 282.524 -324.712 C 282.061 -330.195 286.116 -335.010 291.591 -335.495 C 295.266 -335.796 298.650 -334.058 300.617 -331.213 C 300.692 -331.090 300.772 -330.973 300.856 -330.857 C 300.894 -330.768 300.955 -330.691 301.000 -330.614 L 301.000 -330.623 C 305.390 -324.226 313.010 -320.288 321.311 -321.018 C 333.559 -322.065 342.635 -332.861 341.577 -345.115 C 341.427 -346.865 341.072 -348.547 340.542 -350.141 C 340.542 -350.167 340.516 -350.199 340.516 -350.229 C 340.425 -350.469 340.347 -350.694 340.260 -350.939 C 340.151 -351.239 340.035 -351.541 339.934 -351.832 C 339.900 -351.853 339.900 -351.882 339.900 -351.908 C 339.524 -352.795 339.102 -353.660 338.599 -354.497 C 337.959 -355.597 337.200 -356.648 336.381 -357.608 L 336.381 -357.619 C 328.668 -366.732 316.795 -372.109 303.978 -371.002 C 283.015 -369.190 267.474 -350.714 269.280 -329.747 C 271.100 -308.849 289.446 -293.350 310.318 -295.042 C 324.821 -296.307 336.660 -305.710 341.865 -318.388 C 341.805 -318.291 341.749 -318.196 341.683 -318.107" />
                <path d="M 395.256 -372.906 C 391.132 -372.906 387.342 -371.758 383.887 -369.454 C 380.444 -367.160 376.436 -362.626 371.895 -355.869 L 371.605 -356.148 L 374.975 -371.174 L 347.598 -371.174 L 344.849 -358.231 C 349.780 -350.966 352.679 -342.196 352.679 -332.742 C 352.679 -316.950 344.621 -303.053 332.379 -294.914 L 360.677 -294.914 L 366.722 -323.448 C 368.629 -332.306 371.343 -338.763 374.843 -342.799 C 378.336 -346.806 382.896 -348.817 388.507 -348.817 C 390.263 -348.817 392.291 -348.567 394.536 -348.029 L 405.320 -370.602 C 401.721 -372.138 398.365 -372.906 395.256 -372.906" />
              </g>
              {/* 散熱孔 */}
              <g fill="#0E1016" opacity="0.88">
                <rect x="-24" y="66" width="12" height="3.6" rx="1.6" />
                <rect x="-24" y="73" width="12" height="3.6" rx="1.6" />
                <rect x="-24" y="80" width="12" height="3.6" rx="1.6" />
                <rect x="-6" y="66" width="12" height="3.6" rx="1.6" />
                <rect x="-6" y="73" width="12" height="3.6" rx="1.6" />
                <rect x="-6" y="80" width="12" height="3.6" rx="1.6" />
                <rect x="12" y="66" width="12" height="3.6" rx="1.6" />
                <rect x="12" y="73" width="12" height="3.6" rx="1.6" />
                <rect x="12" y="80" width="12" height="3.6" rx="1.6" />
              </g>
              {/* 發光亮藍電源鍵 */}
              <rect x="34" y="65" width="22" height="16" rx="4" fill="#101420" stroke="#4D5468" strokeWidth="1.6" />
              <rect x="38" y="69" width="14" height="8" rx="2" fill="#38BDF8" />
              <rect x="40" y="70.5" width="7" height="2.6" rx="1" fill="#E0F2FE" opacity="0.85" />
              {/* U 型雲台雙臂與球形鏡頭 */}
              <path d="M -52 26 L -54 -36 C -54 -48 -44 -54 -34 -52 L -28 -48 L -28 8 C -28 16 -20 20 -10 20 L 14 20 C 24 20 30 15 30 6 L 30 -48 L 36 -52 C 46 -54 54 -46 54 -34 L 52 26 Z" fill="url(#agenda-camArm)" stroke="#101218" strokeWidth="3.2" strokeLinejoin="round" />
              <path d="M -46 -32 L -46 18" stroke="rgba(255,255,255,0.22)" strokeWidth="4" strokeLinecap="round" />
              <ellipse cx="-46" cy="-24" rx="5.5" ry="9" fill="#232630" stroke="#5E6478" strokeWidth="1.5" />
              <circle cx="4" cy="-34" r="44" fill="url(#agenda-camBody)" stroke="#101218" strokeWidth="3.2" />
              <rect x="-3" y="-71" width="18" height="6.5" rx="3.2" fill="#FF2E3D" />
              <circle cx="8" cy="-34" r="34" fill="#181A22" stroke="#5A6072" strokeWidth="2.4" />
              <path d="M -20 -46 A 30 30 0 0 1 28 -55" fill="none" stroke="rgba(246, 241, 231, 0.55)" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M -16 -14 A 30 30 0 0 0 22 -8" fill="none" stroke="rgba(246, 241, 231, 0.4)" strokeWidth="2" strokeLinecap="round" />
              <circle cx="8" cy="-34" r="26" fill="url(#agenda-camLens)" stroke="#2B2E3D" strokeWidth="2" />
              <circle cx="8" cy="-34" r="14.5" fill="#10101D" stroke="rgba(125, 114, 210, 0.35)" strokeWidth="1.4" />
              <path d="M -10 -22 A 21 21 0 0 0 4 -14" fill="none" stroke="#C79BF2" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
              <circle cx="14.5" cy="-40.5" r="5" fill="#BAE6FD" />
              <circle cx="0.5" cy="-27" r="2.9" fill="#F2B8FF" />
              <circle cx="23" cy="-49" r="13" fill="url(#agenda-camStarGlow)" />
              <path d="M 23 -60 L 25.8 -51.8 L 34 -49 L 25.8 -46.2 L 23 -38 L 20.2 -46.2 L 12 -49 L 20.2 -51.8 Z" fill="#FFF4B8" />
              {/* 紅白聖誕帽 */}
              <path d="M -38 -62 C -48 -98 -18 -118 14 -102 C 26 -96 34 -84 36 -76 L -18 -56 C -30 -54 -44 -48 -58 -40 C -54 -54 -46 -62 -38 -62 Z" fill="url(#agenda-santaHatRed)" stroke="#5A0008" strokeWidth="3" strokeLinejoin="round" />
              <path d="M -26 -92 C -12 -106 8 -104 22 -92" fill="none" stroke="#FF8A93" strokeWidth="3.5" strokeLinecap="round" opacity="0.72" />
              <path d="M -40 -54 C -36 -76 22 -94 42 -78 C 48 -72 46 -60 36 -58 C 12 -64 -16 -54 -30 -42 C -38 -36 -44 -44 -40 -54 Z" fill="#FFF8EE" stroke="#5A3E36" strokeWidth="2.8" strokeLinejoin="round" />
              <circle cx="-60" cy="-38" r="17" fill="#FFF8EE" stroke="#5A3E36" strokeWidth="2.8" />
              <circle cx="-65" cy="-43" r="5" fill="#FFFFFF" opacity="0.9" />
              {/* 金黃動感放射線 */}
              <g stroke="#E2B857" strokeWidth="5.2" strokeLinecap="round">
                <line x1="48" y1="-92" x2="54" y2="-112" />
                <line x1="64" y1="-82" x2="78" y2="-98" />
                <line x1="72" y1="-64" x2="90" y2="-72" />
              </g>
            </g>

            {/* 3. 左前方主禮物盒：聖誕松綠 × 暖金緞帶 */}
            <g transform="translate(26, 268) scale(0.62)">
              <ellipse cx="120" cy="242" rx="116" ry="16" fill="rgba(17, 21, 66, 0.25)" />
              <rect x="24" y="76" width="192" height="156" rx="8" fill="url(#agenda-giftGreenBody)" stroke="#08241A" strokeWidth="3.5" />
              <rect x="12" y="46" width="216" height="38" rx="6" fill="url(#agenda-giftGreenLid)" stroke="#08241A" strokeWidth="3.5" />
              <line x1="34" y1="88" x2="34" y2="220" stroke="rgba(255,255,255,0.18)" strokeWidth="4" strokeLinecap="round" />
              <rect x="102" y="46" width="36" height="186" fill="#E2B857" />
              <rect x="114" y="46" width="12" height="186" fill="#FFF4C2" />
              <rect x="24" y="138" width="192" height="32" fill="#E2B857" />
              <rect x="24" y="148" width="192" height="12" fill="#FFF4C2" />
              <path d="M 120 46 C 90 4 50 12 62 38 C 68 50 100 48 120 46 Z" fill="#F7DE8A" stroke="#8A5E10" strokeWidth="3" />
              <path d="M 120 46 C 150 4 190 12 178 38 C 172 50 140 48 120 46 Z" fill="#F7DE8A" stroke="#8A5E10" strokeWidth="3" />
              <circle cx="120" cy="44" r="11" fill="#E2B857" stroke="#FFF4C2" strokeWidth="3" />
            </g>

            {/* 4. 中前景搭配小禮物盒：AVer 品牌紅 × 香檳金緞帶 */}
            <g transform="translate(174, 324) scale(0.42)">
              <ellipse cx="120" cy="242" rx="114" ry="16" fill="rgba(17, 21, 66, 0.25)" />
              <rect x="24" y="76" width="192" height="156" rx="10" fill="url(#agenda-giftRedBody)" stroke="#5A0008" strokeWidth="4" />
              <rect x="12" y="46" width="216" height="38" rx="8" fill="url(#agenda-giftRedLid)" stroke="#5A0008" strokeWidth="4" />
              <line x1="36" y1="88" x2="36" y2="218" stroke="rgba(255,255,255,0.22)" strokeWidth="4.5" strokeLinecap="round" />
              <rect x="102" y="46" width="36" height="186" fill="#E2B857" />
              <rect x="114" y="46" width="12" height="186" fill="#FFF4C2" />
              <rect x="24" y="138" width="192" height="32" fill="#E2B857" />
              <rect x="24" y="148" width="192" height="12" fill="#FFF4C2" />
              <path d="M 120 46 C 90 4 50 12 62 38 C 68 50 100 48 120 46 Z" fill="#F7DE8A" stroke="#8A5E10" strokeWidth="3.5" />
              <path d="M 120 46 C 150 4 190 12 178 38 C 172 50 140 48 120 46 Z" fill="#F7DE8A" stroke="#8A5E10" strokeWidth="3.5" />
              <circle cx="120" cy="44" r="11" fill="#E2B857" stroke="#FFF4C2" strokeWidth="3.5" />
            </g>
          </svg>
        </div>
      </div>

      {/* 右欄純淨活動大項目列表（無時間點、無聚光燈選擇狀態） */}
      <div
        style={{
          position: 'absolute',
          left: '716px',
          right: '78px',
          top: '86px',
          bottom: '86px',
          zIndex: 6,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {/* 貫穿步驟徽章的香檳金中軸線 */}
        <div
          style={{
            position: 'absolute',
            left: `${metrics.badgeSize / 2}px`,
            top: '72px',
            bottom: '72px',
            width: '3px',
            background:
              'linear-gradient(180deg, rgba(226,184,87,0.15) 0%, rgba(226,184,87,0.72) 20%, rgba(226,184,87,0.72) 80%, rgba(226,184,87,0.15) 100%)',
            zIndex: 0,
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: `${metrics.gap}px`, position: 'relative', zIndex: 1 }}>
          {items.map((it, idx) => {
            const numLabel = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={`${animKey}-${it.id || idx}`}
                className="agenda-card-enter"
                style={{
                  position: 'relative',
                  height: `${metrics.cardHeight}px`,
                  borderRadius: '18px',
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.05) 100%)',
                  border: '1.5px solid rgba(226, 184, 87, 0.36)',
                  padding: '0 34px 0 24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '28px',
                  boxShadow: '0 12px 28px rgba(7, 10, 36, 0.24)',
                  animationDelay: `${(entryDelay + 0.08 + idx * 0.075).toFixed(3)}s`,
                }}
              >
                <div
                  style={{
                    width: `${metrics.badgeSize}px`,
                    height: `${metrics.badgeSize}px`,
                    flexShrink: 0,
                    borderRadius: '16px',
                    background: 'linear-gradient(145deg, #10154B 0%, #19206D 100%)',
                    border: '2px solid #E2B857',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 6px 16px rgba(6, 9, 32, 0.38)',
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: `${metrics.numFont}px`,
                      fontWeight: 900,
                      color: '#F7DE8A',
                      lineHeight: 1,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {numLabel}
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div
                      style={{
                        fontSize: `${metrics.titleFont}px`,
                        fontWeight: 900,
                        color: '#FFFFFF',
                        letterSpacing: '0.03em',
                        lineHeight: 1.15,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {it.title}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: `${metrics.subFont}px`,
                      fontWeight: 500,
                      color: 'rgba(246, 241, 231, 0.92)',
                      letterSpacing: '0.02em',
                      lineHeight: 1.3,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {it.sub}
                  </div>
                </div>

                <div
                  style={{
                    width: `${metrics.iconBox}px`,
                    height: `${metrics.iconBox}px`,
                    flexShrink: 0,
                    borderRadius: '18px',
                    background: 'rgba(255, 255, 255, 0.10)',
                    border: '1.5px solid rgba(247, 222, 138, 0.42)',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 6px 14px rgba(8, 11, 44, 0.24)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {renderAgendaVectorIcon(it.iconId, idx, metrics.svgSize)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
