import React, { useEffect } from 'react';
import { AverBrandSvg } from './StageIntermission.jsx';

const withBase = (p) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

/**
 * 細金線飯店特色純向量圖示（呼應頤品大飯店官方優雅金線設計語言）
 */
function HotelFeatureIcon({ type }) {
  const stroke = '#E8C574';
  if (type === 'chef') {
    return (
      <svg width="42" height="42" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
        <path d="M9 28 C9 19 16 13 24 13 C32 13 39 19 39 28 Z" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <line x1="6" y1="28" x2="42" y2="28" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="24" cy="10" r="2.8" stroke={stroke} strokeWidth="2" />
        <path d="M18 33 L30 33 L28 41 L20 41 Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="24,18 25.5,21.2 29,21.6 26.3,23.8 27.1,27 24,25.2 20.9,27 21.7,23.8 19,21.6 22.5,21.2" fill={stroke} />
      </svg>
    );
  }
  if (type === 'led') {
    return (
      <svg width="42" height="42" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
        <path d="M6 15 C14 11 34 11 42 15 L42 33 C34 29 14 29 6 33 Z" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M16 13 L16 31 M32 13 L32 31" stroke={stroke} strokeWidth="1.6" strokeDasharray="3 3" opacity="0.7" />
        <circle cx="24" cy="22" r="4.5" stroke={stroke} strokeWidth="2" />
        <path d="M14 39 C19 41.5 29 41.5 34 39" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'service') {
    return (
      <svg width="42" height="42" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
        <polygon points="24,6 28.5,16.5 40,17.5 31.2,25 33.8,36.5 24,30.5 14.2,36.5 16.8,25 8,17.5 19.5,16.5" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="24" cy="22" r="4" fill={stroke} opacity="0.85" />
      </svg>
    );
  }
  return (
    <svg width="42" height="42" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
      <path d="M19 35 L19 14 L37 10 L37 31" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="15" cy="35" r="4.5" stroke={stroke} strokeWidth="2.2" />
      <circle cx="33" cy="31" r="4.5" stroke={stroke} strokeWidth="2.2" />
      <line x1="19" y1="21" x2="37" y2="17" stroke={stroke} strokeWidth="2" />
    </svg>
  );
}

/**
 * 2026 AVer 尾牙全新場地搶先揭曉彈窗：【頤品大飯店・新莊晶冠館】
 * - 專為祝福卡抽獎「神祕尾牙紅酒獎」設計，從筆電後台一鍵叫出與關閉，完全保留底層抽獎狀態！
 */
export function HotelShowcaseOverlay({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const features = [
    {
      icon: 'chef',
      title: '米其林三星廚藝團隊',
      desc: '承襲雲朗觀光集團與君品酒店星級餐飲基因，頂級海陸佳餚與精緻大宴擄獲全場味蕾。',
    },
    {
      icon: 'led',
      title: '360° 沉浸式環場 LED 劇院',
      desc: '全亞洲指標級 360 度環繞式巨型 LED 螢幕搭配 10 米無柱挑高空間，視覺震撼拉滿。',
    },
    {
      icon: 'service',
      title: '個製化尊榮宴會管理',
      desc: '專職宴會管家團隊細緻掌控全場節奏，為 AVer 量身打造難忘的星級尾牙體驗。',
    },
    {
      icon: 'music',
      title: '專業音樂與燈光執導',
      desc: '駐場音樂執導如秀導般演繹動感與溫馨起承轉合，讓每一刻抽獎與舉杯都高潮迭起。',
    },
  ];

  return (
    <div
      className="bp-panel-backdrop"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 180,
        background:
          'radial-gradient(ellipse at 74% 16%, rgba(128, 18, 48, 0.92) 0%, rgba(18, 12, 28, 0.96) 56%, rgba(8, 8, 18, 0.98) 100%)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '44px 56px',
        fontFamily: "'Microsoft JhengHei', 'Noto Sans TC', sans-serif",
      }}
    >
      {/* 奢華香檳金星點裝飾背景 */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.45 }}
      >
        <defs>
          <radialGradient id="hotelGoldHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="1580" cy="180" r="320" fill="url(#hotelGoldHalo)" />
        <circle cx="260" cy="920" r="280" fill="url(#hotelGoldHalo)" />
        <line x1="0" y1="118" x2="1920" y2="118" stroke="rgba(226, 184, 87, 0.16)" strokeWidth="1" />
        <line x1="0" y1="964" x2="1920" y2="964" stroke="rgba(226, 184, 87, 0.16)" strokeWidth="1" />
      </svg>

      {/* 主高訂奢華卡片框 (1808 × 992) */}
      <div
        className="bp-fancy-modal"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background:
            'linear-gradient(155deg, rgba(30, 16, 36, 0.95) 0%, rgba(16, 12, 26, 0.98) 62%, rgba(28, 12, 22, 0.97) 100%)',
          border: '2.5px solid #E2B857',
          borderRadius: '26px',
          boxShadow: '0 32px 96px rgba(0, 0, 0, 0.72), inset 0 0 0 1px rgba(255, 244, 200, 0.22)',
          padding: '30px 42px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          overflow: 'hidden',
        }}
      >
        {/* 頂部奢華酒紅燙金眉標列 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            borderBottom: '1.5px solid rgba(226, 184, 87, 0.34)',
            paddingBottom: '18px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div
              style={{
                background: 'linear-gradient(135deg, #9F1239 0%, #6B0B26 100%)',
                border: '2px solid #F7DE8A',
                borderRadius: '999px',
                padding: '9px 24px',
                fontSize: '20px',
                fontWeight: 900,
                color: '#FFF7D6',
                letterSpacing: '0.1em',
                boxShadow: '0 8px 24px rgba(159, 18, 57, 0.45)',
                whiteSpace: 'nowrap',
              }}
            >
              🍷 神祕尾牙紅酒大獎・全新尾牙場地搶先揭曉
            </div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#E8C574', letterSpacing: '0.12em', whiteSpace: 'nowrap' }}>
              雲朗觀光集團 LDC Hotels &amp; Resorts × 君品 Collection
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <AverBrandSvg whiteMode width={122} />
            <button
              type="button"
              className="hotel-close-btn"
              onClick={onClose}
              style={{
                background: 'linear-gradient(135deg, #E60012 0%, #9F0010 100%)',
                color: '#FFFFFF',
                border: '2px solid #F7DE8A',
                borderRadius: '999px',
                padding: '10px 26px',
                fontSize: '19px',
                fontWeight: 900,
                letterSpacing: '0.06em',
                cursor: 'pointer',
                boxShadow: '0 8px 22px rgba(230, 0, 18, 0.4)',
                whiteSpace: 'nowrap',
              }}
            >
              ✕ 關閉返回抽獎
            </button>
          </div>
        </div>

        {/* 主內容雙欄：左欄震撼實景影像畫廊 × 右欄品牌大標與尾牙四大特色 */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: '1.16fr 1fr',
            gap: '34px',
            alignItems: 'stretch',
          }}
        >
          {/* 左欄：360° 環景宴會廳大圖 ＋ 氣派外觀照與紅酒彩蛋引言 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', minHeight: 0 }}>
            {/* 主視覺大圖：360° 環場 LED 宴會廳 */}
            <div
              style={{
                position: 'relative',
                flex: '1.38 1 0',
                minHeight: 0,
                borderRadius: '18px',
                overflow: 'hidden',
                border: '2.5px solid rgba(226, 184, 87, 0.72)',
                boxShadow: '0 18px 46px rgba(0, 0, 0, 0.5)',
              }}
            >
              <img
                src={withBase('assets/hotel/palais_ballroom.jpg')}
                alt="頤品大飯店新莊晶冠館 360度 LED 環景宴會廳"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(0,0,0,0.04) 55%, rgba(12, 8, 22, 0.84) 100%)',
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: '16px',
                  left: '18px',
                  background: 'rgba(17, 13, 30, 0.84)',
                  border: '1.5px solid #E2B857',
                  borderRadius: '999px',
                  padding: '6px 18px',
                  fontSize: '15px',
                  fontWeight: 900,
                  color: '#FDE68A',
                  letterSpacing: '0.08em',
                  backdropFilter: 'blur(6px)',
                }}
              >
                ✨ 挑高 10 米無樑柱 × 最大可容納 380 桌盛大格局
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: '22px',
                  right: '22px',
                  bottom: '16px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: '16px',
                }}
              >
                <div>
                  <div style={{ fontSize: '25px', fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.06em', textShadow: '0 4px 16px rgba(0,0,0,0.75)' }}>
                    360° 沉浸式 LED 巨幕環繞宴會廳
                  </div>
                  <div style={{ marginTop: '2px', fontSize: '15px', fontWeight: 700, color: '#F7DE8A' }}>
                    光影環繞全場・打造身歷其境的 AVer 年度盛典劇院體驗
                  </div>
                </div>
              </div>
            </div>

            {/* 下方雙格：頤品大飯店氣派外觀立牌照 ＋ 紅酒彩蛋序幕引言卡 */}
            <div style={{ flex: '0.86 1 0', minHeight: 0, display: 'grid', gridTemplateColumns: '0.92fr 1.18fr', gap: '18px' }}>
              <div
                style={{
                  position: 'relative',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  border: '2px solid rgba(226, 184, 87, 0.58)',
                  boxShadow: '0 14px 32px rgba(0, 0, 0, 0.44)',
                }}
              >
                <img
                  src={withBase('assets/hotel/palais_exterior.jpg')}
                  alt="頤品大飯店新莊外觀地標"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 82%', display: 'block' }}
                />
                {/* 左下實底深黑金地標膠囊：優雅呈現館別並自然遮飾左下角落 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 0,
                    width: '62%',
                    height: '62px',
                    background: 'linear-gradient(12deg, rgba(12, 9, 20, 0.96) 0%, rgba(16, 12, 26, 0.92) 68%, rgba(16, 12, 26, 0) 100%)',
                    display: 'flex',
                    alignItems: 'flex-end',
                    padding: '10px 14px',
                  }}
                >
                  <span style={{ fontSize: '14.5px', fontWeight: 900, color: '#FDE68A', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    🏛️ 新莊晶冠廣場 6F・7F
                  </span>
                </div>
              </div>

              {/* 紅酒神祕大獎尊榮故事引言卡 */}
              <div
                style={{
                  borderRadius: '16px',
                  background: 'linear-gradient(145deg, rgba(136, 19, 55, 0.36) 0%, rgba(28, 16, 40, 0.88) 100%)',
                  border: '2px solid rgba(247, 222, 138, 0.5)',
                  padding: '22px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '34px', lineHeight: 1 }}>🍷</span>
                  <div>
                    <div style={{ fontSize: '21px', fontWeight: 900, color: '#FDE68A', letterSpacing: '0.06em' }}>
                      尾牙序幕・飯店典藏紅酒禮讚
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#FDA4AF', letterSpacing: '0.08em' }}>
                      SPECIAL PREVIEW GIFT FROM PALAIS DE CHINE
                    </div>
                  </div>
                </div>
                <p style={{ margin: '10px 0 0', fontSize: '16.5px', fontWeight: 700, color: '#FAF5EB', lineHeight: 1.65 }}>
                  恭喜幸運同仁抽中由全新尾牙場地<b style={{ color: '#FDE047' }}>「頤品大飯店・新莊」</b>特別致贈的精選紅酒！今年尾牙我們將移師星級環景殿堂，期待與全體 AVer 夥伴舉杯同歡！
                </p>
                <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14.5px', fontWeight: 800, color: '#F7DE8A' }}>
                  <span style={{ width: '24px', height: '2.5px', background: '#E2B857', display: 'inline-block' }} />
                  敬請期待 2026 AVer 年度尾牙盛會！
                </div>
              </div>
            </div>
          </div>

          {/* 右欄：頤品大飯店大標題 ＋ 四大尾牙核心特色 ＋ 地址交通指南 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: 0 }}>
            {/* 品牌主標題區 */}
            <div style={{ flexShrink: 0 }}>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 800, color: '#E2B857', letterSpacing: '0.28em' }}>
                PALAIS DE CHINE COLLECTION
              </div>
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
                <div
                  style={{
                    fontSize: '66px',
                    fontWeight: 900,
                    lineHeight: 1.06,
                    letterSpacing: '0.06em',
                    background: 'linear-gradient(180deg, #FFFDF4 0%, #F7DE8A 62%, #D4A13E 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  頤品大飯店
                </div>
                <span
                  style={{
                    background: 'linear-gradient(135deg, #E60012 0%, #9F1239 100%)',
                    color: '#FFFFFF',
                    border: '2px solid #F7DE8A',
                    borderRadius: '10px',
                    padding: '6px 18px',
                    fontSize: '23px',
                    fontWeight: 900,
                    letterSpacing: '0.12em',
                    boxShadow: '0 8px 20px rgba(230, 0, 18, 0.36)',
                  }}
                >
                  新莊晶冠館
                </span>
              </div>
              <div style={{ marginTop: '12px', fontSize: '18.5px', fontWeight: 700, color: 'rgba(250, 245, 235, 0.9)', lineHeight: 1.58 }}>
                雲朗觀光集團指標級宴會殿堂・集結<b style={{ color: '#FDE68A' }}>米其林三星廚藝團隊</b>與<b style={{ color: '#FDE68A' }}>全場 360° LED 光影劇院</b>，為今年尾牙揭開最奢華難忘的一夜！
              </div>
            </div>

            {/* 2 × 2 尾牙四大亮點特色卡（自適應飽滿填滿） */}
            <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '15px' }}>
              {features.map((ft) => (
                <div
                  key={ft.title}
                  style={{
                    background: 'rgba(255, 250, 240, 0.055)',
                    border: '1.5px solid rgba(226, 184, 87, 0.45)',
                    borderRadius: '14px',
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: 'inset 0 1px 0 rgba(255, 245, 210, 0.14)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <HotelFeatureIcon type={ft.icon} />
                    <div style={{ fontSize: '21px', fontWeight: 900, color: '#FDE68A', letterSpacing: '0.04em' }}>
                      {ft.title}
                    </div>
                  </div>
                  <div style={{ fontSize: '15.5px', fontWeight: 600, color: 'rgba(248, 244, 236, 0.88)', lineHeight: 1.56 }}>
                    {ft.desc}
                  </div>
                </div>
              ))}
            </div>

            {/* 底部地址與交通尊榮資訊卡 */}
            <div
              style={{
                background: 'linear-gradient(90deg, rgba(226, 184, 87, 0.16) 0%, rgba(226, 184, 87, 0.06) 100%)',
                border: '1.8px solid rgba(226, 184, 87, 0.62)',
                borderLeft: '7px solid #E2B857',
                borderRadius: '14px',
                padding: '16px 22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ fontSize: '18px', fontWeight: 900, color: '#FFF7D6', letterSpacing: '0.05em' }}>
                📍 場地地址：新北市新莊區五工路 66 號 6、7 樓（新莊晶冠廣場）
              </div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#FDE68A' }}>
                🚇 捷運超便利：機場捷運／環狀線 <b style={{ color: '#FFFFFF' }}>A3 新北產業園區站</b> 出站步行約 3～5 分鐘即達
              </div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'rgba(250, 245, 235, 0.84)' }}>
                🚗 開車停車：晶冠廣場地下專屬停車場・鄰近中山高五股交流道與台一線高架
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
