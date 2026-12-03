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
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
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
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
        <path d="M6 15 C14 11 34 11 42 15 L42 33 C34 29 14 29 6 33 Z" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M16 13 L16 31 M32 13 L32 31" stroke={stroke} strokeWidth="1.6" strokeDasharray="3 3" opacity="0.7" />
        <circle cx="24" cy="22" r="4.5" stroke={stroke} strokeWidth="2" />
        <path d="M14 39 C19 41.5 29 41.5 34 39" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'service') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
        <polygon points="24,6 28.5,16.5 40,17.5 31.2,25 33.8,36.5 24,30.5 14.2,36.5 16.8,25 8,17.5 19.5,16.5" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="24" cy="22" r="4" fill={stroke} opacity="0.85" />
      </svg>
    );
  }
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>
      <path d="M19 35 L19 14 L37 10 L37 31" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="15" cy="35" r="4.5" stroke={stroke} strokeWidth="2.2" />
      <circle cx="33" cy="31" r="4.5" stroke={stroke} strokeWidth="2.2" />
      <line x1="19" y1="21" x2="37" y2="17" stroke={stroke} strokeWidth="2" />
    </svg>
  );
}

/**
 * 2026 AVer 尾牙全新場地搶先揭曉彈窗：【頤品大飯店・新莊晶冠館】
 * - 遠距易讀大字版：精簡 60% 敘述文案並放大字級 1.4x~1.6x，後排同仁亦可一目了然
 * - 從筆電後台或大螢幕一鍵叫出與關閉，完全保留底層抽獎狀態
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
      title: '米其林三星廚藝',
      desc: '君品星級海陸大宴',
    },
    {
      icon: 'led',
      title: '360° 環場 LED',
      desc: '10 米挑高震撼光影秀',
    },
    {
      icon: 'service',
      title: '尊榮宴會管家',
      desc: '五星客製化貼心禮遇',
    },
    {
      icon: 'music',
      title: '駐場音樂執導',
      desc: '專業燈光音響氣氛滿點',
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
        padding: '38px 46px',
        fontFamily: "'Microsoft JhengHei', 'Noto Sans TC', sans-serif",
      }}
    >
      {/* 奢華香檳金星點裝飾背景（純靜態獨立層） */}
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

      {/* 主高訂奢華卡片框 (1828 × 1004) */}
      <div
        className="bp-fancy-modal"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background:
            'linear-gradient(155deg, rgba(30, 16, 36, 0.96) 0%, rgba(16, 12, 26, 0.98) 62%, rgba(28, 12, 22, 0.97) 100%)',
          border: '2.5px solid #E2B857',
          borderRadius: '26px',
          boxShadow: '0 32px 96px rgba(0, 0, 0, 0.72), inset 0 0 0 1px rgba(255, 244, 200, 0.22)',
          padding: '26px 40px 30px',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px',
          overflow: 'hidden',
        }}
      >
        {/* 頂部奢華酒紅燙金眉標列（單一大字膠囊，移除冗長英文副標） */}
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
          <div
            style={{
              background: 'linear-gradient(135deg, #9F1239 0%, #6B0B26 100%)',
              border: '2px solid #F7DE8A',
              borderRadius: '999px',
              padding: '10px 30px',
              fontSize: '27px',
              fontWeight: 900,
              color: '#FFF7D6',
              letterSpacing: '0.08em',
              boxShadow: '0 8px 24px rgba(159, 18, 57, 0.45)',
              whiteSpace: 'nowrap',
            }}
          >
            🍷 神祕尾牙紅酒大獎・全新尾牙場地揭曉
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '26px' }}>
            <AverBrandSvg whiteMode width={132} />
            <button
              type="button"
              className="hotel-close-btn"
              onClick={onClose}
              style={{
                background: 'linear-gradient(135deg, #E60012 0%, #9F0010 100%)',
                color: '#FFFFFF',
                border: '2px solid #F7DE8A',
                borderRadius: '999px',
                padding: '11px 28px',
                fontSize: '22px',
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

        {/* 主內容雙欄：左欄震撼實景影像畫廊 × 右欄品牌大標與遠距大字四大特色 */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: '1.08fr 1.04fr',
            gap: '32px',
            alignItems: 'stretch',
          }}
        >
          {/* 左欄：360° 環景宴會廳大圖 ＋ 晶冠廣場外觀照與精簡紅酒引言 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', minHeight: 0 }}>
            {/* 主視覺大圖：360° 環場 LED 宴會廳 */}
            <div
              style={{
                position: 'relative',
                flex: '1.46 1 0',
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
                  background: 'linear-gradient(180deg, rgba(0,0,0,0.06) 52%, rgba(12, 8, 22, 0.88) 100%)',
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: '16px',
                  left: '18px',
                  background: 'rgba(17, 13, 30, 0.88)',
                  border: '1.8px solid #E2B857',
                  borderRadius: '999px',
                  padding: '8px 22px',
                  fontSize: '22px',
                  fontWeight: 900,
                  color: '#FDE68A',
                  letterSpacing: '0.06em',
                  backdropFilter: 'blur(6px)',
                }}
              >
                ✨ 挑高 10 米無柱・最高 380 桌
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: '24px',
                  right: '24px',
                  bottom: '18px',
                }}
              >
                <div
                  style={{
                    fontSize: '32px',
                    fontWeight: 900,
                    color: '#FFFFFF',
                    letterSpacing: '0.06em',
                    textShadow: '0 4px 16px rgba(0,0,0,0.8)',
                  }}
                >
                  360° 沉浸式 LED 巨幕環繞宴會廳
                </div>
              </div>
            </div>

            {/* 下方雙格：晶冠廣場大門實景照 ＋ 精簡超大字紅酒禮讚卡 */}
            <div style={{ flex: '0.90 1 0', minHeight: 0, display: 'grid', gridTemplateColumns: '0.92fr 1.18fr', gap: '18px' }}>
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
                  src={withBase('assets/hotel/palais_exterior.jpg?v=2')}
                  alt="新莊晶冠廣場大門外觀"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '56% 42%', display: 'block' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: '14px',
                    bottom: '14px',
                    background: 'rgba(12, 9, 22, 0.88)',
                    border: '1.8px solid rgba(226, 184, 87, 0.78)',
                    borderRadius: '999px',
                    padding: '6px 18px',
                    backdropFilter: 'blur(6px)',
                  }}
                >
                  <span style={{ fontSize: '19px', fontWeight: 900, color: '#FDE68A', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    🏛️ 新莊晶冠廣場 6F・7F
                  </span>
                </div>
              </div>

              {/* 紅酒禮讚精簡大字引言卡 */}
              <div
                style={{
                  borderRadius: '16px',
                  background: 'linear-gradient(145deg, rgba(136, 19, 55, 0.40) 0%, rgba(28, 16, 40, 0.90) 100%)',
                  border: '2px solid rgba(247, 222, 138, 0.56)',
                  padding: '24px 26px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '34px', lineHeight: 1 }}>🍷</span>
                  <div style={{ fontSize: '28px', fontWeight: 900, color: '#FDE68A', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    飯店典藏紅酒禮讚
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: '#FAF5EB', lineHeight: 1.56 }}>
                  恭喜抽中<b style={{ color: '#FDE047' }}>頤品大飯店</b>致贈紅酒！
                  <br />
                  今年尾牙相約星級殿堂同歡！
                </p>
              </div>
            </div>
          </div>

          {/* 右欄：超大主標題 ＋ 2×2 四大重點卡 ＋ 遠距大字地址交通卡 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: 0 }}>
            {/* 品牌主標題區 */}
            <div style={{ flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'nowrap' }}>
                <div
                  style={{
                    fontSize: '80px',
                    fontWeight: 900,
                    lineHeight: 1.05,
                    letterSpacing: '0.06em',
                    background: 'linear-gradient(180deg, #FFFDF4 0%, #F7DE8A 62%, #D4A13E 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    whiteSpace: 'nowrap',
                  }}
                >
                  頤品大飯店
                </div>
                <span
                  style={{
                    background: 'linear-gradient(135deg, #E60012 0%, #9F1239 100%)',
                    color: '#FFFFFF',
                    border: '2.5px solid #F7DE8A',
                    borderRadius: '12px',
                    padding: '9px 22px',
                    fontSize: '30px',
                    fontWeight: 900,
                    letterSpacing: '0.1em',
                    boxShadow: '0 8px 20px rgba(230, 0, 18, 0.36)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  新莊晶冠館
                </span>
              </div>
              <div style={{ marginTop: '12px', fontSize: '27px', fontWeight: 800, color: '#FDE68A', letterSpacing: '0.08em' }}>
                雲朗觀光集團 × 君品星級宴會殿堂
              </div>
            </div>

            {/* 2 × 2 尾牙四大亮點特色卡（大字短句，保留高訂細金線圖標） */}
            <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '16px' }}>
              {features.map((ft) => (
                <div
                  key={ft.title}
                  style={{
                    background: 'rgba(255, 250, 240, 0.065)',
                    border: '1.8px solid rgba(226, 184, 87, 0.50)',
                    borderRadius: '16px',
                    padding: '22px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: '14px',
                    boxShadow: 'inset 0 1px 0 rgba(255, 245, 210, 0.16)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <HotelFeatureIcon type={ft.icon} />
                    <div style={{ fontSize: '30px', fontWeight: 900, color: '#FDE68A', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                      {ft.title}
                    </div>
                  </div>
                  <div style={{ fontSize: '23px', fontWeight: 700, color: 'rgba(255, 252, 245, 0.94)', letterSpacing: '0.04em' }}>
                    {ft.desc}
                  </div>
                </div>
              ))}
            </div>

            {/* 底部地址與交通尊榮大字資訊卡 */}
            <div
              style={{
                background: 'linear-gradient(90deg, rgba(226, 184, 87, 0.18) 0%, rgba(226, 184, 87, 0.07) 100%)',
                border: '2px solid rgba(226, 184, 87, 0.68)',
                borderLeft: '8px solid #E2B857',
                borderRadius: '16px',
                padding: '18px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                flexShrink: 0,
              }}
            >
              <div style={{ fontSize: '25px', fontWeight: 900, color: '#FFFDF5', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                📍 新莊區五工路 66 號 6・7 樓（晶冠廣場）
              </div>
              <div style={{ fontSize: '25px', fontWeight: 900, color: '#FDE047', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                🚇 機捷／環狀線 A3 新北產業園區站・步行 3 分鐘
              </div>
              <div style={{ fontSize: '22px', fontWeight: 800, color: 'rgba(255, 248, 232, 0.90)', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                🚗 附設晶冠廣場地下停車場・近五股交流道
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
