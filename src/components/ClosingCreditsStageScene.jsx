import React, { useEffect, useMemo, useRef, useState } from 'react';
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

const START_Y = 1040;
const EXTRA_EXIT_PX = 20;

/**
 * 1920 x 1080 電影級散場祝福與工作人員謝幕主舞台
 * - 採用「單向棘輪 requestAnimationFrame 推進引擎 ＋ 兩階段 DOM 嚴格互斥卸載」：
 *   1. 階段 'rolling'：僅掛載純文字無底框跑馬燈，進度由 0 → 1 嚴格單向遞增，絕不受字型載入、縮放或 CSS 重繪影響而跳回開頭。
 *   2. 階段 'ended'：名單完全滑出頂端柔和遮罩外之後，立刻將跑馬燈 DOM 徹底卸載，同時掛載終幕卡以 2.8 秒純淨電影緩進浮現並永久定格。
 *   3. 離開第 12 景（isActive === false）時切回 'idle'，下次再切入零上一輪殘影。
 */
export function ClosingCreditsStageScene({ config, isActive, entryDelay = 0 }) {
  const cfg = { ...DEFAULT_CLOSING_CONFIG, ...(config || {}) };

  // 三段互斥狀態：'idle'（非作用中）→ 'rolling'（單次上滾名單）→ 'ended'（卸載名單、純淨緩進定格終幕）
  const [phase, setPhase] = useState(() => (isActive ? 'rolling' : 'idle'));
  // 僅在進入新輪播放或手動重播時遞增，用於啟動全新單向推進
  const [runId, setRunId] = useState(1);
  // 標記此次終幕是否由遙控台「直接定格」觸發（可縮短延遲直接優雅淡入）
  const [instantEnd, setInstantEnd] = useState(false);

  const trackRef = useRef(null);
  const progressRef = useRef(0);
  const pausedRef = useRef(Boolean(cfg.paused));
  const durationSecRef = useRef(Number(cfg.durationSec) || 32);
  const entryDelayRef = useRef(Number(entryDelay) || 0);
  const lastJumpKeyRef = useRef(cfg.jumpToEndKey || 0);
  const lastReplayKeyRef = useRef(cfg.replayKey || 0);

  pausedRef.current = Boolean(cfg.paused);
  durationSecRef.current = Math.max(4, Number(cfg.durationSec) || 32);
  entryDelayRef.current = Math.max(0, Number(entryDelay) || 0);

  // 監聽場景進出：離開時清空回 idle（下次進入零殘影），切入時啟動全新單次滾動
  useEffect(() => {
    if (!isActive) {
      progressRef.current = 0;
      setInstantEnd(false);
      setPhase('idle');
      return;
    }
    progressRef.current = 0;
    setInstantEnd(false);
    setPhase('rolling');
    setRunId((n) => n + 1);
  }, [isActive]);

  // 導播遙控台明確點擊「↺ 從頭重播跑馬燈」時，重新啟動全新單次滾動
  useEffect(() => {
    const rk = cfg.replayKey || 0;
    if (rk !== lastReplayKeyRef.current) {
      lastReplayKeyRef.current = rk;
      if (isActive) {
        progressRef.current = 0;
        setInstantEnd(false);
        setPhase('rolling');
        setRunId((n) => n + 1);
      }
    }
  }, [cfg.replayKey, isActive]);

  // 導播遙控台明確點擊「⏭ 直接定格結尾 Logo」時，立刻卸載跑馬燈並優雅緩進終幕
  useEffect(() => {
    const jk = cfg.jumpToEndKey || 0;
    if (jk !== lastJumpKeyRef.current) {
      lastJumpKeyRef.current = jk;
      if (isActive && jk > 0) {
        progressRef.current = 1;
        setInstantEnd(true);
        setPhase('ended');
      }
    }
  }, [cfg.jumpToEndKey, isActive]);

  // 純 GPU 單向棘輪 rAF 滾動引擎：徹底取代 CSS @keyframes，0 閃跳、0 回彈
  useEffect(() => {
    if (!isActive || phase !== 'rolling') return undefined;

    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    // 初始先置於底部畫面外，完全避免首幀露頭
    trackEl.style.transform = `translate3d(0, ${START_Y}px, 0)`;

    let rafId = null;
    let lastTs = null;
    let waitMs = Math.round(entryDelayRef.current * 1000);
    let cancelled = false;

    const tick = (now) => {
      if (cancelled) return;
      const el = trackRef.current;
      if (!el) return;

      if (lastTs === null) {
        lastTs = now;
      }
      // 單幀步長上限 64ms，避免切換分頁或主執行緒抖動造成大幅度跳格
      const dt = Math.min(Math.max(0, now - lastTs), 64);
      lastTs = now;

      if (!pausedRef.current) {
        if (waitMs > 0) {
          waitMs = Math.max(0, waitMs - dt);
        } else {
          const totalMs = durationSecRef.current * 1000;
          progressRef.current = Math.min(1, progressRef.current + dt / totalMs);
        }
      }

      const trackHeight = Math.max(el.offsetHeight || 1850, 1200);
      const endY = -(trackHeight + EXTRA_EXIT_PX);
      const curY = START_Y + (endY - START_Y) * progressRef.current;
      el.style.transform = `translate3d(0, ${curY.toFixed(2)}px, 0)`;

      if (progressRef.current >= 1) {
        // 名單已 100% 滑出頂端遮罩外，立刻卸載跑馬燈 DOM 並交棒終幕純淨緩進！
        setInstantEnd(false);
        setPhase('ended');
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isActive, phase, runId]);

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

  // 將 24 位工作人員整理為 8 列 × 3 欄（純淨無底框、纖細非粗體劇院寬銀幕名單）
  const staffRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < CLOSING_STAFF_MEMBERS.length; i += 3) {
      rows.push(CLOSING_STAFF_MEMBERS.slice(i, i + 3));
    }
    return rows;
  }, []);

  return (
    <div className="closing-credits-stage" data-closing-phase={phase}>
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

      {/* 5. 階段 1：單次滾動電影謝幕名單（僅於 phase === 'rolling' 掛載，播完即刻徹底卸載，物理杜絕 100% 閃跳回開頭！） */}
      {phase === 'rolling' && (
        <div className="closing-viewport" key={`roll-${runId}`}>
          <div
            ref={trackRef}
            className="closing-roll-track"
            style={{ transform: `translate3d(0, ${START_Y}px, 0)` }}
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

            {/* 謝幕中段：純淨無底框、優雅非粗體全體 24 位工作人員名單 */}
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
          </div>
        </div>
      )}

      {/* 6. 階段 2：壓軸終幕定格畫面（僅於 phase === 'ended' 掛載並以 2.8 秒純淨電影緩進登場，隨後永久停住） */}
      {phase === 'ended' && (
        <div
          key={`end-${runId}`}
          className={`closing-end-card ${instantEnd ? 'is-instant-fade' : 'is-cinema-fade'}`}
        >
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
      )}

      {/* 跑馬燈捲動中被導播暫停時於右下顯示極淡提示膠囊 */}
      {cfg.paused && phase === 'rolling' && (
        <div className="closing-paused-badge">⏸ 謝幕跑馬燈已暫停（定格展示中）</div>
      )}
    </div>
  );
}
