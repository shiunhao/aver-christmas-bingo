import React, { useEffect, useMemo, useState } from 'react';
import { AverBrandSvg } from './StageIntermission.jsx';

/**
 * 2026 AVer 耶誕活動 — 籌備與現場工作人員完整名單（依活動團隊照片 100% 精準收錄共 24 位）
 */
export const CLOSING_STAFF_MEMBERS = [
  'Allen Chang',
  'Andrew Lee',
  'Eva Tao',
  'Richard Zhu',
  'Paul Gu',
  'Ken Wu',
  'Ken Fu',
  'Candy Ke',
  'Cherry Chang',
  'Hana Guan',
  'Toby Lin',
  'Jasper Chang',
  'Vina Li',
  'Yenjen Li',
  'Ryan Tsai',
  'Eddie Chen',
  'Yu-Lung Chuang',
  'Ruby Huang',
  'Lillian Liu',
  'Ryan Dong',
  'Hsinglu Huang',
  'Leo Wu',
  'Weiting Chang',
  'Angel Lee',
];

export const DEFAULT_CLOSING_CONFIG = {
  mainTitle: 'MERRY CHRISTMAS',
  subTitle: '感謝每一位圓展夥伴的熱情參與',
  closingWish: '願今天的笑聲與溫暖祝福，伴隨我們閃耀 2026 每一天',
  seeYouLine: '2026 AVer 耶誕快樂・我們尾牙見！',
  durationSec: 32,
  paused: false,
  replayKey: 0,
  jumpToEndKey: 0,
};

/**
 * 1920 x 1080 電影級散場祝福與工作人員謝幕主舞台
 * - 階段 1（rolling）：純文字無底框 24 位籌備人員名單由底端單次平滑向上滾動並於上下柔邊淡出
 * - 階段 2（ended）：名單滾完後於畫面正中央優雅淡入「純白大 AVer Logo ＋ 壓軸 Slogan」永久定格停住
 * - 支援導播遙控台即時「↺ 從頭重播」、「⏭ 直接定格結尾 Logo」、「⏸ 暫停／繼續」、調速與自訂 Slogan
 */
export function ClosingCreditsStageScene({ config, animKey, isActive }) {
  const cfg = { ...DEFAULT_CLOSING_CONFIG, ...(config || {}) };
  const [phase, setPhase] = useState('rolling');

  // 每次切入第 12 景、按從頭重播或更換速度時，回到階段 1 重新開始單次電影滾動
  useEffect(() => {
    if (isActive) {
      setPhase('rolling');
    }
  }, [isActive, animKey, cfg.replayKey, cfg.durationSec]);

  // 導播遙控台一鍵「⏭ 直接定格結尾 Logo」時立即切換至壓軸定格畫面
  useEffect(() => {
    if ((cfg.jumpToEndKey || 0) > 0) {
      setPhase('ended');
    }
  }, [cfg.jumpToEndKey]);

  // 固定種子產生優雅星點與緩降細雪，避免重新渲染閃爍
  const stars = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 68; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const rx = ((seed * 17) % 1000) / 10;
      const ry = ((seed * 31) % 880) / 10;
      const size = 1.6 + (i % 4) * 0.9;
      const delay = ((i * 0.37) % 4.5).toFixed(2);
      const dur = (2.8 + (i % 5) * 0.7).toFixed(2);
      arr.push({ id: i, left: `${rx}%`, top: `${ry}%`, size, delay, dur });
    }
    return arr;
  }, []);

  const snows = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 42; i++) {
      const seed = (i * 7919 + 104729) % 100000;
      const left = ((seed * 13) % 1000) / 10;
      const size = 3 + (i % 5) * 1.4;
      const dur = (11 + (i % 7) * 2.1).toFixed(1);
      const delay = -((i * 1.35) % 14).toFixed(2);
      const opacity = (0.28 + (i % 4) * 0.14).toFixed(2);
      const drift = (((i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 14))).toFixed(0);
      arr.push({ id: i, left: `${left}%`, size, dur, delay, opacity, drift });
    }
    return arr;
  }, []);

  // 將 24 位工作人員整理為 8 列 × 3 欄（純淨無底框劇院寬銀幕名單）
  const staffRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < CLOSING_STAFF_MEMBERS.length; i += 3) {
      rows.push(CLOSING_STAFF_MEMBERS.slice(i, i + 3));
    }
    return rows;
  }, []);

  const scrollKey = `${animKey}-${cfg.replayKey}-${cfg.durationSec}`;

  return (
    <div className="closing-credits-stage">
      {/* 1. 午夜電影星空背景與底部溫暖金色散景光 */}
      <div className="closing-bg-backdrop" />
      <div className="closing-warm-bokeh bokeh-left" />
      <div className="closing-warm-bokeh bokeh-right" />
      <div className="closing-warm-bokeh bokeh-bottom" />

      {/* 2. 微閃星點層（定格後依然輕柔閃耀） */}
      <div className="closing-stars-layer" aria-hidden="true">
        {stars.map((s) => (
          <span
            key={s.id}
            className="closing-star-dot"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.dur}s`,
            }}
          />
        ))}
      </div>

      {/* 3. 輕柔緩降細雪層（定格後依然輕柔飄落） */}
      <div className="closing-snow-layer" aria-hidden="true">
        {snows.map((f) => (
          <span
            key={f.id}
            className="closing-snow-dot"
            style={{
              left: f.left,
              width: `${f.size}px`,
              height: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
              '--closing-drift': `${f.drift}px`,
            }}
          />
        ))}
      </div>

      {/* 4. 電影寬銀幕頂部低調品牌識別角標 */}
      <div className="closing-cinema-frame" aria-hidden="true">
        <div className="closing-corner-brand">
          <AverBrandSvg whiteMode width={114} />
          <span className="closing-corner-sep" />
          <span className="closing-corner-tag">2026 CHRISTMAS PARTY</span>
        </div>
        <div className="closing-corner-right">CLOSING CREDITS</div>
      </div>

      {/* 5. 階段 1：單次滾動電影謝幕名單（滾出頂端後自動觸發 onAnimationEnd 交棒定格終幕） */}
      <div className={`closing-viewport ${phase === 'ended' ? 'is-hidden' : ''}`}>
        <div
          key={scrollKey}
          className={`closing-roll-track ${isActive && phase === 'rolling' ? 'is-rolling' : ''} ${cfg.paused ? 'is-paused' : ''}`}
          style={{ '--credits-duration': `${cfg.durationSec || 32}s` }}
          onAnimationEnd={(e) => {
            if (e.animationName === 'creditsCinemaRoll') {
              setPhase('ended');
            }
          }}
        >
          {/* 謝幕開場：品牌與溫暖致意 */}
          <section className="credits-hero-block">
            <div className="credits-kicker">✦ 2026 AVer 耶誕派對・圓滿落幕 ✦</div>
            <div className="credits-logo-wrap">
              <AverBrandSvg whiteMode width={238} />
            </div>
            <h1 className="credits-main-title">{cfg.mainTitle}</h1>
            <p className="credits-sub-title">{cfg.subTitle}</p>
            <div className="credits-gold-divider">
              <span className="divider-line" />
              <span className="divider-star">✦</span>
              <span className="divider-line" />
            </div>
          </section>

          {/* 謝幕中段：純淨電影無底框全體 24 位工作人員名單 */}
          <section className="credits-staff-block">
            <div className="credits-section-en">SPECIAL THANKS</div>
            <h2 className="credits-section-zh">活動籌備與工作人員名單</h2>
            <p className="credits-section-desc">
              感謝幕後用心付出的每一位夥伴，成就今天最閃耀的耶誕回憶
            </p>

            <div className="credits-staff-grid">
              {staffRows.map((row, rowIdx) => (
                <div className="credits-staff-row" key={rowIdx}>
                  {row.map((member) => (
                    <div className="credits-staff-name" key={member}>
                      <span>{member}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* 謝幕尾段：主辦單位致意（滾出後即由正中央壓軸 Logo ＋ Slogan 接棒定格） */}
          <section className="credits-finale-block">
            <div className="credits-gold-divider">
              <span className="divider-line" />
              <span className="divider-star">❄</span>
              <span className="divider-line" />
            </div>
            <div className="credits-presented-label">PRESENTED BY</div>
            <div className="credits-presented-org">AVer 圓展科技 職工福利委員會</div>
          </section>
        </div>
      </div>

      {/* 6. 階段 2：壓軸終幕定格畫面（正中央大純白 AVer Logo ＋ 壓軸 Slogan 優雅淡入並永久停住） */}
      <div className={`closing-end-card ${phase === 'ended' ? 'is-visible' : ''}`}>
        <div className="end-card-eyebrow">✦ 2026 AVer CHRISTMAS PARTY ✦</div>
        <div className="end-card-logo">
          <AverBrandSvg whiteMode width={336} />
        </div>
        <div className="credits-gold-divider end-card-divider">
          <span className="divider-line" />
          <span className="divider-star">✦</span>
          <span className="divider-line" />
        </div>
        <div className="end-card-slogan">{cfg.seeYouLine}</div>
        <p className="end-card-wish">{cfg.closingWish}</p>
        <div className="end-card-org">AVer 圓展科技 職工福利委員會</div>
      </div>

      {/* 跑馬燈捲動中被導播暫停時於右下顯示極淡提示膠囊 */}
      {cfg.paused && phase === 'rolling' && (
        <div className="closing-paused-badge">⏸ 謝幕跑馬燈已暫停（定格展示中）</div>
      )}
    </div>
  );
}
