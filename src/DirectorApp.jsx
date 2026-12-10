import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AverBrandSvg,
  HostsStageScene,
  PhotoBoothStageScene,
  SpeechStageScene,
  AwardStageScene,
  BreakStageScene,
} from './components/StageIntermission.jsx';
import {
  BottlePushStageScene,
  BottlePushRankingStageScene,
} from './components/BottlePushStageScene.jsx';
import { HotelShowcaseOverlay } from './components/HotelShowcaseOverlay.jsx';
import {
  ClosingCreditsStageScene,
  DEFAULT_CLOSING_CONFIG,
  CLOSING_STAFF_MEMBERS,
} from './components/ClosingCreditsStageScene.jsx';
import {
  AgendaStageScene,
  AGENDA_STORAGE_KEY,
  AGENDA_ICON_OPTIONS,
  DEFAULT_AGENDA_CONFIG,
  loadAgendaConfig,
  saveAgendaConfig,
} from './components/AgendaStageScene.jsx';
import { clearAllPlayersMarksOnly } from './services/cardClaimService.js';
import { isFirebaseConfigured } from './config/firebaseConfig.js';
import {
  isAdminPinUnlocked,
  verifyAndUnlockAdminPin,
  lockAdminPin,
} from './config/accessGuard.js';
import {
  BOTTLE_STORAGE_KEY,
  computeBottleRankings,
  createDefaultBottleTeams,
  getTeamScoreInfo,
  loadBottleState,
  playAnnounceSfx,
  playPodiumSfx,
  playScoreSfx,
  saveBottleState,
} from './utils/bottlePushData.js';

const CHANNEL_NAME = 'aver-2026-director-v1';
const HOTEL_SHOWCASE_STORAGE_KEY = 'aver_2026_hotel_showcase_open_v1';
const withBase = (p) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

const SCENES = [
  {
    id: 'opening',
    keyNum: '1',
    icon: '❄️',
    name: '開場首頁',
    shortName: '開場首頁',
    desc: '純粹動態粉雪積雪待機＋自動暖場聖誕歌（防誤觸鎖定，點擊或按空白鍵絕不誤播影片）',
    type: 'iframe',
    src: withBase('opening.html?embed=1&view=standby'),
    accent: '#E60012',
  },
  {
    id: 'hosts',
    keyNum: '2',
    icon: '🌟',
    name: '主持人出場',
    shortName: '主持人出場',
    desc: '福委 Ken → 副主持人 Candy 紅藍滿版純向量動態登場秀',
    type: 'native',
    accent: '#E2B857',
  },
  {
    id: 'agenda',
    keyNum: '3',
    icon: '📋',
    name: '今日活動大綱',
    shortName: '活動大綱',
    desc: '單層品牌深藍 × 6 大精彩環節一覽＋專屬純向量動態小 Icon（自動靜音不搶麥）',
    type: 'native',
    accent: '#1D2088',
  },
  {
    id: 'photobooth',
    keyNum: '4',
    icon: '📸',
    name: '聖誕拍拍印',
    shortName: '聖誕拍拍印',
    desc: '正面特寫高仿真動態 SVG 實景（倒數連拍×補光爆閃×現場吐四格照、自動靜音不搶麥）',
    type: 'native',
    accent: '#10B981',
  },
  {
    id: 'speech-video',
    keyNum: '5',
    icon: '🎬',
    name: '長官祝福影片',
    shortName: '長官祝福影片',
    desc: '獨立 46 秒主管祝福正片舞台（切入自動開播與配樂、離開立刻歸零靜音，與首頁完全隔離）',
    type: 'iframe',
    src: withBase('opening.html?embed=1&view=video'),
    accent: '#E11D48',
  },
  {
    id: 'speech',
    keyNum: '6',
    icon: '🎤',
    name: '長官祝福字卡',
    shortName: '長官祝福',
    desc: '品牌建築色塊 × 落地聖誕樹主視覺（自動靜音不搶麥、適合引言或長官上台）',
    type: 'native',
    accent: '#1D2088',
  },
  {
    id: 'bingo',
    keyNum: '7',
    icon: '🎱',
    name: '聖誕幸運賓果',
    shortName: '賓果遊戲',
    desc: '互動賓果抽獎大螢幕（切入自動開聲、切離靜音、抽獎進度常駐）',
    type: 'iframe',
    src: withBase('index.html'),
    accent: '#134232',
  },
  {
    id: 'blessing',
    keyNum: '8',
    icon: '🎁',
    name: '聖誕祝福抽獎',
    shortName: '祝福卡抽獎',
    desc: '3D 金卡祝福抽獎（與賓果同音量標準、切入開聲、切離靜音）',
    type: 'iframe',
    src: withBase('blessing-claude.html'),
    accent: '#D97706',
  },
  {
    id: 'bottle-push',
    keyNum: '9',
    icon: '🍾',
    name: '推倒吧!水瓶君',
    shortName: '推水瓶',
    desc: '精緻韓漫雙姿勢動態推瓶主舞台（蓄力↔猛推歡呼×自動淡入聖誕熱血競賽配樂）',
    type: 'native',
    accent: '#DC2626',
  },
  {
    id: 'bottle-ranking',
    keyNum: '0',
    icon: '🥇',
    name: '水瓶君排行',
    shortName: '水瓶排行',
    desc: '獨立前三名榮耀頒獎台（預設顯示分數等待統計中，筆電後台填完一鍵 3→2→1 翻牌＋彩帶）',
    type: 'native',
    accent: '#EAB308',
  },
  {
    id: 'award',
    keyNum: '-',
    icon: '🏆',
    name: '頒獎時刻',
    shortName: '頒獎時刻',
    desc: '通用榮耀頒獎主視覺（適用賓果連線、幸運卡抽獎與各項得主上台領獎，自動淡入歡慶聖誕組曲）',
    type: 'native',
    accent: '#F59E0B',
  },
  {
    id: 'break',
    keyNum: '=',
    icon: '⏱️',
    name: '中場休息倒數',
    shortName: '中場休息',
    desc: '橫向雙欄時尚倒數計時器（自動淡入暖冬爵士咖啡聖誕配樂）',
    type: 'native',
    accent: '#6366F1',
  },
  {
    id: 'closing',
    keyNum: '\\',
    icon: '🎬',
    name: '散場祝福結尾',
    shortName: '散場謝幕',
    desc: '電影級純文字無底框謝幕跑馬燈（滾完 24 位工作人員名單後於正中央定格純白 AVer Logo ＋ 壓軸 Slogan）',
    type: 'native',
    accent: '#E2B857',
  },
];

const TRANSITIONS = [
  { id: '3d-parallax-3', label: '3 塊色塊 3D 視差（推薦）' },
  { id: '3d-parallax-2', label: '2 塊極簡 3D 視差' },
  { id: '3d-cube', label: '3D 空間景深翻轉' },
];

const DEFAULT_HOSTS = {
  title: '今日主持人',
  kenRole: '主持人',
  kenName: '福委 Ken',
  kenTag: '熱情帶動全場・歡笑氣氛製造機',
  candyRole: '副主持人',
  candyName: 'Candy',
  candyTag: '溫馨節奏掌舵・好禮驚喜送不停',
  footerLine: '2026 AVer 耶誕派對・由我們陪您一起歡度溫暖時光！',
};

const DEFAULT_PHOTOBOOTH = {
  title: '聖誕拍拍印',
  tagline: '戴上聖誕小道具，和同事一起合照留念！',
  openTime: '13:00 – 18:00',
  location: '3F 員工餐廳',
};

const DEFAULT_SPEECH = {
  title: '長官祝福',
  speaker: '2026 AVer 耶誕活動・感恩與展望',
  subtitle: '攜手並肩・迎向全新里程碑',
};

const DEFAULT_AWARD = {
  title: '頒獎時刻',
  badge: '幸運頒獎',
  awardName: '恭喜幸運得主・請上台領獎',
  subtitle: '掌聲獻給幸運得主・把耶誕好禮與祝福帶回家',
};

const DEFAULT_BREAK = {
  title: '中場休息',
  subtitle: '稍作休息・精彩抽獎與活動即將繼續',
};

const AUDIO_SRC = {
  standby: withBase('assets/audio/standby_christmas_bgm.mp3?v=3'),
  award: withBase('assets/audio/award_ceremony_bgm.mp3?v=3'),
  break: withBase('assets/audio/break_lounge_bgm.mp3?v=3'),
  race: withBase('assets/audio/bottle_race_bgm.mp3?v=1'),
};

/**
 * 60fps 純 GPU 剛體鎖死同步轉場（外層單一剛體統一退場 × 內層三層視差對齊煞停）
 * 0.00s~0.46s 三層視差進場並同毫秒煞停 → 0.46s~0.86s 紋絲不動定格展示 0.40s → 0.86s~1.44s 剛體 100% 像素同步高速飛走！
 */
function TransitionOverlay({ mode, transKey, active }) {
  if (!active || mode === '3d-cube') return null;

  const isThreeSlabs = mode === '3d-parallax-3';

  return (
    <div key={transKey} className="parallax-overlay-3d">
      <div className="parallax-rigid-exit">
        {/* 第 1 塊（遠景層）：品牌深藍開路底塊 ＋ 流光金邊線 */}
        <div className="parallax-track depth-far">
          <div
            className="parallax-slab-inner"
            style={{
              background: 'linear-gradient(135deg, #111542 0%, #1D2088 100%)',
              borderLeft: '8px solid #E2B857',
              borderRight: '4px solid #F7DE8A',
            }}
          >
            <div className="parallax-edge-shadow" />
          </div>
        </div>

        {/* 第 2 塊（中景主舞台）：品牌重點紅 ＋ 中央完整純白 AVer 標誌 */}
        <div className="parallax-track depth-mid">
          <div
            className="parallax-slab-inner"
            style={{
              background: '#E60012',
              borderLeft: '8px solid #E2B857',
              borderRight: '4px solid #E2B857',
            }}
          >
            <div className="parallax-edge-shadow" />
            <div
              style={{
                transform: 'skewX(9deg)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '18px',
              }}
            >
              <AverBrandSvg whiteMode width={285} />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  color: 'rgba(255,255,255,0.94)',
                  fontSize: '19px',
                  fontWeight: 800,
                  letterSpacing: '0.32em',
                }}
              >
                <span style={{ width: '40px', height: '2px', background: '#F7DE8A', display: 'inline-block' }} />
                2026 MERRY CHRISTMAS
                <span style={{ width: '40px', height: '2px', background: '#F7DE8A', display: 'inline-block' }} />
              </div>
            </div>
          </div>
        </div>

        {/* 第 3 塊（近景右側層次塊）：高訂聖誕松林深綠漸層 × 璀璨流光金色交界線 */}
        {isThreeSlabs && (
          <div className="parallax-track depth-near">
            <div
              className="parallax-slab-inner"
              style={{
                background: 'linear-gradient(135deg, #164D3A 0%, #0B2B20 100%)',
                borderLeft: '14px solid #E2B857',
                boxShadow: 'inset 4px 0 0 #FFF3C4',
              }}
            >
              <div className="parallax-edge-shadow" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 1920x1080 響應式置中縮放外框
 * - 內建 ResizeObserver + resize + fullscreenchange + 120ms 二次校準，確保進出全螢幕瞬間零裁切、零黑縫！
 */
function ScaledStage1080({ children, background = '#08090F' }) {
  const outerRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    let rafId = null;
    let timerId = null;
    const apply = () => {
      const el = outerRef.current;
      const vw = el ? el.clientWidth : window.innerWidth;
      const vh = el ? el.clientHeight : window.innerHeight;
      if (vw > 0 && vh > 0) {
        const s = Math.min(vw / 1920, vh / 1080);
        setScale(Math.max(0.2, s));
      }
    };
    const update = () => {
      apply();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(apply);
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(apply, 120);
    };
    update();
    window.addEventListener('resize', update);
    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && outerRef.current) {
      ro = new ResizeObserver(update);
      ro.observe(outerRef.current);
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', update);
      document.removeEventListener('fullscreenchange', update);
      document.removeEventListener('webkitfullscreenchange', update);
    };
  }, []);

  return (
    <div
      ref={outerRef}
      style={{
        width: '100%',
        height: '100%',
        background,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: '1920px',
          height: '1080px',
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          flexShrink: 0,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * =====================================================================
 * 投影大螢幕視窗（Stage / Program Output）
 * =====================================================================
 */
function StageView() {
  const initScene =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('scene') || 'opening'
      : 'opening';

  const [activeScene, setActiveScene] = useState(
    SCENES.some((s) => s.id === initScene) ? initScene : 'opening'
  );
  const [transitionMode, setTransitionMode] = useState('3d-parallax-3');
  const [transPhase, setTransPhase] = useState('idle');
  const [transKey, setTransKey] = useState(0);
  const [animKey, setAnimKey] = useState(1);
  const [entryDelay, setEntryDelay] = useState(0);
  const [showDock, setShowDock] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

  const [hostsCfg, setHostsCfg] = useState(DEFAULT_HOSTS);
  const [agendaCfg, setAgendaCfg] = useState(() => loadAgendaConfig());
  const agendaCfgRef = useRef(agendaCfg);
  agendaCfgRef.current = agendaCfg;
  const [photoboothCfg, setPhotoboothCfg] = useState(DEFAULT_PHOTOBOOTH);
  const [speechCfg, setSpeechCfg] = useState(DEFAULT_SPEECH);
  const [awardCfg, setAwardCfg] = useState(DEFAULT_AWARD);
  const [breakCfg, setBreakCfg] = useState(DEFAULT_BREAK);
  const [closingCfg, setClosingCfg] = useState(DEFAULT_CLOSING_CONFIG);
  const [bottleState, setBottleState] = useState(() => loadBottleState());
  const bottleStateRef = useRef(bottleState);
  bottleStateRef.current = bottleState;
  const [hotelShowcaseOpen, setHotelShowcaseOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('hotel') === '1';
  });
  const hotelShowcaseRef = useRef(hotelShowcaseOpen);
  hotelShowcaseRef.current = hotelShowcaseOpen;
  const [countdownSec, setCountdownSec] = useState(600);
  const [countdownRunning, setCountdownRunning] = useState(false);

  // 追蹤開場 iframe 是否處於雪花待機首頁（true 才由外層播暖場聖誕歌，一開播影片立刻停播零重疊！）
  const [openingInStandby, setOpeningInStandby] = useState(true);
  const openingInStandbyRef = useRef(true);
  openingInStandbyRef.current = openingInStandby;

  // 全場景智慧配樂狀態（切進自動開聲、切離立刻關聲，單一發聲零打架）
  const [bgmMuted, setBgmMuted] = useState(false);
  const [bgmVolume, setBgmVolume] = useState(0.75);
  const [customAwardAudio, setCustomAwardAudio] = useState({ url: null, name: '內建：經典聖誕頌歌組曲' });
  const [customBreakAudio, setCustomBreakAudio] = useState({ url: null, name: '內建：暖冬爵士咖啡' });
  const [customRaceAudio, setCustomRaceAudio] = useState({ url: null, name: '內建：聖誕熱血競賽組曲' });
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const dockCooldownUntilRef = useRef(0);

  const openingFrameRef = useRef(null);
  const speechVideoFrameRef = useRef(null);
  const bingoFrameRef = useRef(null);
  const blessingFrameRef = useRef(null);
  const videoLaunchTimerRef = useRef(null);
  const channelRef = useRef(null);
  const timersRef = useRef([]);
  const activeSceneRef = useRef(activeScene);
  activeSceneRef.current = activeScene;

  // 四軌原創高音質 MP3 音訊元件（首頁暖場、頒獎／主持人歡慶、中場爵士咖啡、推水瓶聖誕競賽）
  const standbyAudioRef = useRef(null);
  const awardAudioRef = useRef(null);
  const breakAudioRef = useRef(null);
  const raceAudioRef = useRef(null);
  const fadeRafMapRef = useRef(new Map());
  const prevMusicSceneRef = useRef(null);
  const bgmStateRef = useRef({ muted: bgmMuted, volume: bgmVolume });
  bgmStateRef.current = {
    muted: bgmMuted,
    volume: bgmVolume,
  };

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  const updateBottleStateAndSync = useCallback((updater) => {
    setBottleState((prev) => {
      const nextState = typeof updater === 'function' ? updater(prev) : updater;
      bottleStateRef.current = nextState;
      saveBottleState(nextState);
      channelRef.current?.postMessage({ type: 'BOTTLE_STATE', state: nextState });
      return nextState;
    });
  }, []);

  const setHotelShowcaseAndSync = useCallback((nextVal) => {
    setHotelShowcaseOpen((prev) => {
      const resolved = typeof nextVal === 'function' ? Boolean(nextVal(prev)) : Boolean(nextVal);
      hotelShowcaseRef.current = resolved;
      try {
        window.localStorage.setItem(HOTEL_SHOWCASE_STORAGE_KEY, resolved ? '1' : '0');
      } catch {
        // 忽略無痕模式儲存限制
      }
      channelRef.current?.postMessage({ type: 'STAGE_STATE', hotelShowcaseOpen: resolved });
      return resolved;
    });
  }, []);

  const broadcastStageState = useCallback(
    (overrides = {}) => {
      channelRef.current?.postMessage({
        type: 'STAGE_STATE',
        activeScene: overrides.activeScene ?? activeSceneRef.current,
        bgmMuted: overrides.bgmMuted ?? bgmStateRef.current.muted,
        bgmVolume: overrides.bgmVolume ?? bgmStateRef.current.volume,
        awardTrackName: overrides.awardTrackName ?? customAwardAudio.name,
        breakTrackName: overrides.breakTrackName ?? customBreakAudio.name,
        raceTrackName: overrides.raceTrackName ?? customRaceAudio.name,
        bottleState: overrides.bottleState ?? bottleStateRef.current,
        hotelShowcaseOpen: overrides.hotelShowcaseOpen ?? hotelShowcaseRef.current,
        agendaCfg: overrides.agendaCfg ?? agendaCfgRef.current,
      });
    },
    [customAwardAudio.name, customBreakAudio.name, customRaceAudio.name]
  );

  // 絲滑音軌淡入淡出引擎（零喀噠爆音）
  const fadeAudio = useCallback((el, targetVol, durationMs = 750, pauseWhenZero = false) => {
    if (!el) return;
    const prevId = fadeRafMapRef.current.get(el);
    if (prevId) cancelAnimationFrame(prevId);

    const safeTarget = Math.min(1, Math.max(0, targetVol));
    const startVol = Number.isFinite(el.volume) ? el.volume : 0;
    if (durationMs <= 16 || Math.abs(safeTarget - startVol) < 0.004) {
      el.volume = safeTarget;
      if (pauseWhenZero && safeTarget <= 0.002) {
        el.pause();
      }
      return;
    }

    const startTs = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - startTs) / durationMs);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      el.volume = Math.min(1, Math.max(0, startVol + (safeTarget - startVol) * eased));
      if (p < 1) {
        fadeRafMapRef.current.set(el, requestAnimationFrame(step));
      } else {
        fadeRafMapRef.current.delete(el);
        if (pauseWhenZero && safeTarget <= 0.002) {
          el.pause();
        }
      }
    };
    fadeRafMapRef.current.set(el, requestAnimationFrame(step));
  }, []);

  const safePlay = useCallback((el) => {
    if (!el) return Promise.resolve(false);
    const p = el.play();
    if (!p || typeof p.then !== 'function') return Promise.resolve(true);
    return p
      .then(() => {
        setAutoplayBlocked(false);
        return true;
      })
      .catch((err) => {
        if (err && err.name === 'NotAllowedError') {
          setAutoplayBlocked(true);
        }
        return false;
      });
  }, []);

  const sendOpeningCmd = useCallback((cmd, extra = {}) => {
    try {
      openingFrameRef.current?.contentWindow?.postMessage(
        { type: 'DIRECTOR_OPENING_CMD', cmd, ...extra },
        '*'
      );
    } catch {
      // 忽略尚未載入時之錯誤
    }
  }, []);

  const sendSpeechVideoCmd = useCallback((cmd, extra = {}) => {
    try {
      speechVideoFrameRef.current?.contentWindow?.postMessage(
        { type: 'DIRECTOR_OPENING_CMD', cmd, ...extra },
        '*'
      );
    } catch {
      // 忽略尚未載入時之錯誤
    }
  }, []);

  const sendBingoCmd = useCallback((cmd, extra = {}) => {
    try {
      bingoFrameRef.current?.contentWindow?.postMessage(
        { type: 'DIRECTOR_BINGO_CMD', cmd, ...extra },
        '*'
      );
    } catch {
      // 忽略尚未載入時之錯誤
    }
  }, []);

  const sendBlessingCmd = useCallback((cmd, extra = {}) => {
    try {
      blessingFrameRef.current?.contentWindow?.postMessage(
        { type: 'DIRECTOR_BLESSING_CMD', cmd, ...extra },
        '*'
      );
    } catch {
      // 忽略尚未載入時之錯誤
    }
  }, []);

  // 統一調度全系統十三大場景音樂開關：首頁與長官祝福影片完全獨立隔離、切進自動開聲、切離立刻關聲零重疊！
  const syncStageMusic = useCallback(
    (sceneId, isSceneEntry = false) => {
      const { muted, volume } = bgmStateRef.current;
      const standbyEl = standbyAudioRef.current;
      const awardEl = awardAudioRef.current;
      const breakEl = breakAudioRef.current;
      const raceEl = raceAudioRef.current;

      if (sceneId !== 'speech-video' && videoLaunchTimerRef.current) {
        clearTimeout(videoLaunchTimerRef.current);
        videoLaunchTimerRef.current = null;
      }

      // 1. 內嵌子系統 iframe（開場首頁、長官祝福影片、賓果遊戲、祝福卡抽獎）嚴格單一發聲控管＋統一音量校準
      if (sceneId === 'opening') {
        sendOpeningCmd(isSceneEntry ? 'wake' : 'set-audio', { muted, volume });
        sendSpeechVideoCmd('sleep');
        sendBingoCmd('leave');
        sendBlessingCmd('leave');
      } else if (sceneId === 'speech-video') {
        sendOpeningCmd('sleep');
        sendBingoCmd('leave');
        sendBlessingCmd('leave');
        if (isSceneEntry) {
          // 切入鍵 5 時先停在 3.00s 第一幀待命，待轉場紅幕拉開瞬間 (340ms) 順暢自動開播 46 秒祝福影片！
          sendSpeechVideoCmd('prepare-video', { muted, volume });
          if (videoLaunchTimerRef.current) clearTimeout(videoLaunchTimerRef.current);
          videoLaunchTimerRef.current = setTimeout(() => {
            if (activeSceneRef.current === 'speech-video') {
              sendSpeechVideoCmd('play-main', {
                fromStart: true,
                muted: bgmStateRef.current.muted,
                volume: bgmStateRef.current.volume,
              });
            }
          }, 340);
        } else {
          sendSpeechVideoCmd('set-audio', { muted, volume });
        }
      } else if (sceneId === 'bingo') {
        sendOpeningCmd('sleep');
        sendSpeechVideoCmd('sleep');
        sendBlessingCmd('leave');
        if (muted) {
          sendBingoCmd('set-muted', { muted: true, volume });
        } else {
          sendBingoCmd('enter', { volume });
        }
      } else if (sceneId === 'blessing') {
        sendOpeningCmd('sleep');
        sendSpeechVideoCmd('sleep');
        sendBingoCmd('leave');
        if (muted) {
          sendBlessingCmd('set-muted', { muted: true, volume });
        } else {
          sendBlessingCmd('enter', { volume });
        }
      } else {
        // 主持人出場 / 拍拍印介紹 / 長官祝福字卡 / 頒獎時刻 / 中場休息：四個子頁面一律強制收聲休眠
        sendOpeningCmd('sleep');
        sendSpeechVideoCmd('sleep');
        sendBingoCmd('leave');
        sendBlessingCmd('leave');
      }

      // 2. 外層主控四軌 MP3（首頁暖場、主持人／頒獎／水瓶排行歡慶組曲、中場暖冬爵士咖啡、推水瓶聖誕競賽組曲）
      const wantStandby = !muted && volume > 0.005 && sceneId === 'opening';
      const wantAward =
        !muted &&
        volume > 0.005 &&
        (sceneId === 'award' || sceneId === 'hosts' || sceneId === 'bottle-ranking');
      const wantBreak = !muted && volume > 0.005 && (sceneId === 'break' || sceneId === 'closing');
      const wantRace = !muted && volume > 0.005 && sceneId === 'bottle-push';

      if (!wantStandby) {
        fadeAudio(standbyEl, 0, sceneId === 'speech-video' ? 180 : 520, true);
      }
      if (!wantAward) {
        fadeAudio(awardEl, 0, 560, true);
      }
      if (!wantBreak) {
        fadeAudio(breakEl, 0, 560, true);
      }
      if (!wantRace) {
        fadeAudio(raceEl, 0, 520, true);
      }

      if (wantStandby && standbyEl) {
        if (standbyEl.paused) {
          standbyEl.volume = 0;
          if (isSceneEntry) standbyEl.currentTime = 0;
          safePlay(standbyEl);
        }
        fadeAudio(standbyEl, volume * 0.90, 680, false);
      } else if (wantAward && awardEl) {
        const targetV = sceneId === 'hosts' ? volume * 0.68 : volume * 0.90;
        if (awardEl.paused) {
          awardEl.volume = 0;
          if (isSceneEntry) awardEl.currentTime = 0;
          safePlay(awardEl);
        }
        fadeAudio(awardEl, targetV, 700, false);
      } else if (wantBreak && breakEl) {
        if (breakEl.paused) {
          breakEl.volume = 0;
          if (isSceneEntry) breakEl.currentTime = 0;
          safePlay(breakEl);
        }
        fadeAudio(breakEl, volume * 0.90, 760, false);
      } else if (wantRace && raceEl) {
        if (raceEl.paused) {
          raceEl.volume = 0;
          if (isSceneEntry) raceEl.currentTime = 0;
          safePlay(raceEl);
        }
        fadeAudio(raceEl, volume * 0.84, 620, false);
      }
    },
    [fadeAudio, safePlay, sendOpeningCmd, sendSpeechVideoCmd, sendBingoCmd, sendBlessingCmd]
  );

  // 監聽來自開場／祝福影片 iframe 的播放狀態與 READY 握手（徹底消除鍵 5 祝福影片 iframe onLoad 競態造成停在白畫面！）
  useEffect(() => {
    const onOpeningState = (e) => {
      const data = e.data;
      if (!data) return;
      if (data.type === 'OPENING_PLAY_STATE') {
        const nextStandby = Boolean(data.inStandby);
        openingInStandbyRef.current = nextStandby;
        setOpeningInStandby(nextStandby);
      } else if (data.type === 'OPENING_READY') {
        const { muted, volume } = bgmStateRef.current;
        if (data.viewMode === 'video') {
          if (activeSceneRef.current === 'speech-video') {
            sendSpeechVideoCmd('play-main', { fromStart: true, muted, volume });
          } else {
            sendSpeechVideoCmd('sleep');
          }
        } else if (data.viewMode === 'standby') {
          if (activeSceneRef.current === 'opening') {
            sendOpeningCmd('wake', { muted, volume });
          } else {
            sendOpeningCmd('sleep');
          }
        }
      }
    };
    window.addEventListener('message', onOpeningState);
    return () => window.removeEventListener('message', onOpeningState);
  }, [sendOpeningCmd, sendSpeechVideoCmd]);

  // 統一全螢幕總控與跨 iframe 狀態同步：所有內嵌子頁點「全螢幕」皆交由外層導播統一進出，絕不蓋住導播選單或頤品大飯店浮層！
  const toggleStageFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const broadcastFullscreenToFrames = useCallback((fsFlag) => {
    const frames = [openingFrameRef.current, speechVideoFrameRef.current, bingoFrameRef.current, blessingFrameRef.current];
    frames.forEach((fr) => {
      try {
        fr?.contentWindow?.postMessage({ type: 'DIRECTOR_FS_STATE', isFullscreen: Boolean(fsFlag) }, '*');
      } catch {
        // 忽略未就緒 iframe
      }
    });
  }, []);

  useEffect(() => {
    const syncFs = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      broadcastFullscreenToFrames(fs);
    };
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, [broadcastFullscreenToFrames]);

  // 監聽場景切換、首頁待機狀態與音控參數變化，自動同步七大舞台音樂開關與淡入淡出
  useEffect(() => {
    const entered = prevMusicSceneRef.current !== activeScene;
    prevMusicSceneRef.current = activeScene;
    if (entered && activeScene === 'opening') {
      openingInStandbyRef.current = true;
      setOpeningInStandby(true);
    }
    syncStageMusic(activeScene, entered);
  }, [activeScene, openingInStandby, bgmMuted, bgmVolume, customAwardAudio.url, customBreakAudio.url, syncStageMusic]);

  // 若瀏覽器冷啟動阻擋首次自動播放，於任一次點擊、觸控或按鍵即刻解鎖首頁／舞台配樂！
  useEffect(() => {
    if (!autoplayBlocked) return;
    const unlock = () => {
      syncStageMusic(activeSceneRef.current, false);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [autoplayBlocked, syncStageMusic]);

  useEffect(() => {
    return () => {
      if (videoLaunchTimerRef.current) clearTimeout(videoLaunchTimerRef.current);
      fadeRafMapRef.current.forEach((id) => cancelAnimationFrame(id));
      fadeRafMapRef.current.clear();
    };
  }, []);

  const switchScene = useCallback(
    (targetId, forcedMode) => {
      if (!SCENES.some((s) => s.id === targetId)) return;
      const mode = forcedMode || transitionMode;
      const isSame = targetId === activeSceneRef.current;

      // 離開舊頁面第一時間立刻收掉其聲音與背景動畫，絕不拖泥帶水！
      if (!isSame) {
        if (targetId !== 'blessing' && hotelShowcaseRef.current) {
          setHotelShowcaseAndSync(false);
        }
        if (activeSceneRef.current === 'opening') sendOpeningCmd('sleep');
        if (activeSceneRef.current === 'speech-video') sendSpeechVideoCmd('sleep');
        if (activeSceneRef.current === 'bingo') sendBingoCmd('leave');
        if (activeSceneRef.current === 'blessing') sendBlessingCmd('leave');
      }

      clearTimers();

      if (isSame) {
        // 第 12 景散場謝幕正在播或已定格時，避免誤觸 '=' 或點 Dock 突然閃跳回開頭；重播統一交由遙控台「↺ 從頭重播跑馬燈」控制
        if (targetId === 'closing') return;
        setEntryDelay(0);
        setAnimKey((k) => k + 1);
        if (targetId === 'speech-video') {
          sendSpeechVideoCmd('play-main', {
            fromStart: true,
            muted: bgmStateRef.current.muted,
            volume: bgmStateRef.current.volume,
          });
        }
        return;
      }

      setTransKey((k) => k + 1);
      setTransPhase('in');
      // 於完全定格靜止正中 620ms 無感切景；並設定 entryDelay=0.46s（總計 1.08s）精準對齊剛體於 1.10s 拉出螢幕右緣瞬間無縫接棒展開新頁色塊錯落插接！
      const swapDelay = mode === '3d-cube' ? 360 : 620;
      const endDelay = mode === '3d-cube' ? 1260 : 1540;

      const t1 = setTimeout(() => {
        setEntryDelay(mode === '3d-cube' ? 0.08 : 0.46);
        setActiveScene(targetId);
        setAnimKey((k) => k + 1);
        setTransPhase('out');
        channelRef.current?.postMessage({ type: 'STAGE_STATE', activeScene: targetId });
      }, swapDelay);

      const t2 = setTimeout(() => {
        setTransPhase('idle');
      }, endDelay);

      timersRef.current.push(t1, t2);
    },
    [transitionMode, sendOpeningCmd, sendSpeechVideoCmd, sendBingoCmd, sendBlessingCmd]
  );

  useEffect(() => {
    if (!countdownRunning) return;
    const iv = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(iv);
  }, [countdownRunning]);

  useEffect(() => {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = ch;

    ch.onmessage = (e) => {
      const msg = e.data;
      if (!msg || !msg.type) return;

      if (msg.type === 'PING') {
        ch.postMessage({
          type: 'PONG',
          activeScene: activeSceneRef.current,
          bgmMuted: bgmStateRef.current.muted,
          bgmVolume: bgmStateRef.current.volume,
          awardTrackName: customAwardAudio.name,
          breakTrackName: customBreakAudio.name,
          raceTrackName: customRaceAudio.name,
          bottleState: bottleStateRef.current,
          hotelShowcaseOpen: hotelShowcaseRef.current,
          agendaCfg: agendaCfgRef.current,
        });
      } else if (msg.type === 'HOTEL_SHOWCASE_CMD') {
        if (msg.action === 'toggle') {
          setHotelShowcaseAndSync((prev) => !prev);
        } else {
          setHotelShowcaseAndSync(Boolean(msg.open));
        }
      } else if (msg.type === 'UPDATE_BOTTLE' && msg.state) {
        const wasRosterOpen = Boolean(bottleStateRef.current?.rosterOverlayOpen);
        const nowRosterOpen = Boolean(msg.state.rosterOverlayOpen);
        setBottleState(msg.state);
        bottleStateRef.current = msg.state;
        saveBottleState(msg.state);
        if (nowRosterOpen && !wasRosterOpen && activeSceneRef.current !== 'bottle-push') {
          switchScene('bottle-push');
        }
      } else if (msg.type === 'SWITCH_SCENE') {
        if (msg.transitionMode) setTransitionMode(msg.transitionMode);
        switchScene(msg.sceneId, msg.transitionMode);
      } else if (msg.type === 'SET_TRANSITION') {
        setTransitionMode(msg.transitionMode);
      } else if (msg.type === 'OPENING_CMD') {
        if (msg.cmd === 'reset-standby') {
          sendOpeningCmd('reset-standby');
        } else {
          sendSpeechVideoCmd(msg.cmd, {
            fromStart: Boolean(msg.fromStart),
            muted: bgmStateRef.current.muted,
            volume: bgmStateRef.current.volume,
          });
        }
      } else if (msg.type === 'SPEECH_VIDEO_CMD') {
        sendSpeechVideoCmd(msg.cmd, {
          fromStart: Boolean(msg.fromStart),
          muted: bgmStateRef.current.muted,
          volume: bgmStateRef.current.volume,
        });
      } else if (msg.type === 'UPDATE_HOSTS') {
        setHostsCfg(msg.config);
      } else if (msg.type === 'UPDATE_AGENDA' && msg.config) {
        setAgendaCfg(msg.config);
        agendaCfgRef.current = msg.config;
        saveAgendaConfig(msg.config);
      } else if (msg.type === 'UPDATE_PHOTOBOOTH') {
        setPhotoboothCfg(msg.config);
      } else if (msg.type === 'UPDATE_SPEECH') {
        setSpeechCfg(msg.config);
      } else if (msg.type === 'UPDATE_AWARD') {
        setAwardCfg(msg.config);
      } else if (msg.type === 'UPDATE_BREAK') {
        setBreakCfg(msg.config);
      } else if (msg.type === 'UPDATE_CLOSING') {
        setClosingCfg(msg.config);
      } else if (msg.type === 'COUNTDOWN_CMD') {
        if (msg.action === 'set') setCountdownSec(msg.seconds);
        if (msg.action === 'start') setCountdownRunning(true);
        if (msg.action === 'pause') setCountdownRunning(false);
      } else if (msg.type === 'REPLAY_ANIM') {
        setEntryDelay(0);
        setAnimKey((k) => k + 1);
      } else if (msg.type === 'BGM_CMD') {
        if (msg.action === 'toggle-mute') {
          setBgmMuted((prev) => {
            const next = !prev;
            broadcastStageState({ bgmMuted: next });
            return next;
          });
        } else if (msg.action === 'set-muted') {
          setBgmMuted(Boolean(msg.muted));
          broadcastStageState({ bgmMuted: Boolean(msg.muted) });
        } else if (msg.action === 'set-volume') {
          const v = Math.min(1, Math.max(0, Number(msg.volume) || 0));
          setBgmVolume(v);
          broadcastStageState({ bgmVolume: v });
        } else if (msg.action === 'set-custom-track') {
          if (msg.track === 'award') {
            setCustomAwardAudio({ url: msg.dataUrl, name: `自訂：${msg.fileName}` });
            broadcastStageState({ awardTrackName: `自訂：${msg.fileName}` });
          } else if (msg.track === 'break') {
            setCustomBreakAudio({ url: msg.dataUrl, name: `自訂：${msg.fileName}` });
            broadcastStageState({ breakTrackName: `自訂：${msg.fileName}` });
          } else if (msg.track === 'race') {
            setCustomRaceAudio({ url: msg.dataUrl, name: `自訂：${msg.fileName}` });
            broadcastStageState({ raceTrackName: `自訂：${msg.fileName}` });
          }
        } else if (msg.action === 'reset-track') {
          if (msg.track === 'award') {
            setCustomAwardAudio({ url: null, name: '內建：經典聖誕頌歌組曲' });
            broadcastStageState({ awardTrackName: '內建：經典聖誕頌歌組曲' });
          } else if (msg.track === 'break') {
            setCustomBreakAudio({ url: null, name: '內建：暖冬爵士咖啡' });
            broadcastStageState({ breakTrackName: '內建：暖冬爵士咖啡' });
          } else if (msg.track === 'race') {
            setCustomRaceAudio({ url: null, name: '內建：聖誕熱血競賽組曲' });
            broadcastStageState({ raceTrackName: '內建：聖誕熱血競賽組曲' });
          }
        }
      }
    };

    const onStorageSync = (ev) => {
      if (ev.key === BOTTLE_STORAGE_KEY && ev.newValue) {
        const fresh = loadBottleState();
        setBottleState(fresh);
        bottleStateRef.current = fresh;
      } else if (ev.key === HOTEL_SHOWCASE_STORAGE_KEY && ev.newValue !== null) {
        const openVal = ev.newValue === '1';
        setHotelShowcaseOpen(openVal);
        hotelShowcaseRef.current = openVal;
      } else if (ev.key === AGENDA_STORAGE_KEY && ev.newValue) {
        const freshAgenda = loadAgendaConfig();
        setAgendaCfg(freshAgenda);
        agendaCfgRef.current = freshAgenda;
      }
    };
    const onFocusResync = () => {
      const fresh = loadBottleState();
      setBottleState(fresh);
      bottleStateRef.current = fresh;
      const freshAgenda = loadAgendaConfig();
      setAgendaCfg(freshAgenda);
      agendaCfgRef.current = freshAgenda;
    };
    window.addEventListener('storage', onStorageSync);
    window.addEventListener('focus', onFocusResync);
    document.addEventListener('visibilitychange', onFocusResync);

    ch.postMessage({
      type: 'PONG',
      activeScene: activeSceneRef.current,
      bgmMuted: bgmStateRef.current.muted,
      bgmVolume: bgmStateRef.current.volume,
      awardTrackName: customAwardAudio.name,
      breakTrackName: customBreakAudio.name,
      raceTrackName: customRaceAudio.name,
      bottleState: bottleStateRef.current,
      hotelShowcaseOpen: hotelShowcaseRef.current,
      agendaCfg: agendaCfgRef.current,
    });
    return () => {
      clearTimers();
      window.removeEventListener('storage', onStorageSync);
      window.removeEventListener('focus', onFocusResync);
      document.removeEventListener('visibilitychange', onFocusResync);
      ch.close();
    };
  }, [switchScene, sendOpeningCmd, sendSpeechVideoCmd, broadcastStageState, setHotelShowcaseAndSync, customAwardAudio.name, customBreakAudio.name, customRaceAudio.name]);

  useEffect(() => {
    const handleHotkey = (key) => {
      const matched = SCENES.find((s) => s.keyNum === key);
      if (matched) {
        switchScene(matched.id);
        return true;
      }
      if (key === 'm' || key === 'M') {
        setShowDock((v) => !v);
        return true;
      }
      if ((key === 'l' || key === 'L') && activeSceneRef.current === 'bottle-push') {
        updateBottleStateAndSync((prev) => ({
          ...prev,
          rosterOverlayOpen: !prev.rosterOverlayOpen,
        }));
        return true;
      }
      if (key === 'f' || key === 'F') {
        toggleStageFullscreen();
        return true;
      }
      return false;
    };

    const onKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (handleHotkey(e.key)) {
        e.preventDefault();
      }
    };

    // 接收來自子 iframe 轉發的導播熱鍵與全螢幕切換請求（確保 11 頁任何頁面焦點下切景與全螢幕 100% 一致！）
    const onIframeHotkey = (e) => {
      if (e.data?.type === 'DIRECTOR_HOTKEY' && typeof e.data.key === 'string') {
        handleHotkey(e.data.key);
      } else if (e.data?.type === 'DIRECTOR_TOGGLE_FULLSCREEN') {
        toggleStageFullscreen();
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('message', onIframeHotkey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('message', onIframeHotkey);
    };
  }, [switchScene, toggleStageFullscreen, updateBottleStateAndSync]);

  const deckClass =
    transitionMode === '3d-cube'
      ? transPhase === 'in'
        ? 'director-stage-deck is-switching-cube-out'
        : transPhase === 'out'
        ? 'director-stage-deck is-switching-cube-in'
        : 'director-stage-deck'
      : 'director-stage-deck';

  const openRemotePopup = () => {
    window.open(
      `${window.location.pathname}?mode=remote`,
      'aver-director-remote',
      'width=1280,height=820'
    );
  };

  return (
    <div className="director-stage-root">
      <div
        className="stage-top-hotzone"
        onMouseEnter={() => {
          if (Date.now() >= dockCooldownUntilRef.current) {
            setShowDock(true);
          }
        }}
      />

      <div
        className={`stage-floating-dock ${showDock ? 'visible' : ''}`}
        onMouseLeave={() => setShowDock(false)}
      >
        {SCENES.map((sc) => (
          <button
            key={sc.id}
            className={`dock-btn ${activeScene === sc.id ? 'active' : ''}`}
            onClick={() => switchScene(sc.id)}
          >
            <span className="dock-kbd">{sc.keyNum}</span>
            <span>{sc.shortName}</span>
          </button>
        ))}
        <button
          className="dock-btn"
          onClick={() => {
            setBgmMuted((prev) => {
              const next = !prev;
              broadcastStageState({ bgmMuted: next });
              return next;
            });
          }}
        >
          {bgmMuted ? '🔇 配樂關' : '🔊 配樂開'}
        </button>
        <button className="dock-btn" onClick={openRemotePopup}>
          🎛️ 雙螢幕後台
        </button>
        <button
          className="dock-btn"
          onClick={toggleStageFullscreen}
        >
          {isFullscreen ? '⛶ 退出全螢幕' : '⛶ 全螢幕'}
        </button>
        <button
          className="dock-btn dock-close-btn"
          title="立即關閉頂部選單列（也可按 M 鍵開關）"
          onClick={() => {
            dockCooldownUntilRef.current = Date.now() + 1200;
            setShowDock(false);
          }}
        >
          ✕ 關閉
        </button>
      </div>

      <div className={deckClass}>
        <div className={`scene-layer ${activeScene === 'opening' ? 'active' : 'inactive'}`}>
          <iframe
            ref={openingFrameRef}
            src={withBase('opening.html?embed=1&view=standby')}
            title="開場首頁（防誤觸暖場待機）"
            className="scene-iframe"
            style={{ pointerEvents: 'none' }}
            allow="autoplay; fullscreen"
            onLoad={() => {
              if (activeSceneRef.current === 'opening') {
                sendOpeningCmd('wake', { muted: bgmStateRef.current.muted, volume: bgmStateRef.current.volume });
              } else {
                sendOpeningCmd('sleep');
              }
            }}
          />
        </div>

        <div className={`scene-layer ${activeScene === 'hosts' ? 'active' : 'inactive'}`}>
          <ScaledStage1080>
            <HostsStageScene config={hostsCfg} animKey={animKey} entryDelay={entryDelay} />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'agenda' ? 'active' : 'inactive'}`}>
          <ScaledStage1080 background="#111552">
            <AgendaStageScene config={agendaCfg} animKey={animKey} entryDelay={entryDelay} />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'photobooth' ? 'active' : 'inactive'}`}>
          <ScaledStage1080>
            <PhotoBoothStageScene config={photoboothCfg} animKey={animKey} entryDelay={entryDelay} />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'speech-video' ? 'active' : 'inactive'}`}>
          <iframe
            ref={speechVideoFrameRef}
            src={withBase('opening.html?embed=1&view=video')}
            title="長官祝福影片（46 秒獨立正片）"
            className="scene-iframe"
            allow="autoplay; fullscreen"
            onLoad={() => {
              if (activeSceneRef.current === 'speech-video') {
                sendSpeechVideoCmd('play-main', {
                  fromStart: true,
                  muted: bgmStateRef.current.muted,
                  volume: bgmStateRef.current.volume,
                });
              } else {
                sendSpeechVideoCmd('sleep');
              }
            }}
          />
        </div>

        <div className={`scene-layer ${activeScene === 'speech' ? 'active' : 'inactive'}`}>
          <ScaledStage1080>
            <SpeechStageScene config={speechCfg} animKey={animKey} entryDelay={entryDelay} />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'bingo' ? 'active' : 'inactive'}`}>
          <iframe
            ref={bingoFrameRef}
            src={withBase('index.html')}
            title="聖誕幸運賓果"
            className="scene-iframe"
            allow="autoplay; fullscreen"
            onLoad={() => {
              broadcastFullscreenToFrames(Boolean(document.fullscreenElement));
              if (activeSceneRef.current === 'bingo' && !bgmStateRef.current.muted) {
                sendBingoCmd('enter', { volume: bgmStateRef.current.volume });
              } else {
                sendBingoCmd('leave');
              }
            }}
          />
        </div>

        <div className={`scene-layer ${activeScene === 'blessing' ? 'active' : 'inactive'}`}>
          <iframe
            ref={blessingFrameRef}
            src={withBase('blessing-claude.html')}
            title="聖誕祝福抽獎"
            className="scene-iframe"
            allow="autoplay; fullscreen"
            onLoad={() => {
              broadcastFullscreenToFrames(Boolean(document.fullscreenElement));
              if (activeSceneRef.current === 'blessing' && !bgmStateRef.current.muted) {
                sendBlessingCmd('enter', { volume: bgmStateRef.current.volume });
              } else {
                sendBlessingCmd('leave');
              }
            }}
          />
        </div>

        <div className={`scene-layer ${activeScene === 'award' ? 'active' : 'inactive'}`}>
          <ScaledStage1080>
            <AwardStageScene config={awardCfg} animKey={animKey} entryDelay={entryDelay} />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'break' ? 'active' : 'inactive'}`}>
          <ScaledStage1080>
            <BreakStageScene
              config={breakCfg}
              countdownSec={countdownSec}
              animKey={animKey}
              entryDelay={entryDelay}
            />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'bottle-push' ? 'active' : 'inactive'}`}>
          <ScaledStage1080>
            <BottlePushStageScene
              state={bottleState}
              onUpdateState={updateBottleStateAndSync}
              animKey={animKey}
              entryDelay={entryDelay}
              isActive={activeScene === 'bottle-push'}
            />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'bottle-ranking' ? 'active' : 'inactive'}`}>
          <ScaledStage1080>
            <BottlePushRankingStageScene
              state={bottleState}
              onUpdateState={updateBottleStateAndSync}
              animKey={animKey}
              entryDelay={entryDelay}
              isActive={activeScene === 'bottle-ranking'}
            />
          </ScaledStage1080>
        </div>

        <div className={`scene-layer ${activeScene === 'closing' ? 'active' : 'inactive'}`}>
          <ScaledStage1080 background="#06091c">
            <ClosingCreditsStageScene
              config={closingCfg}
              isActive={activeScene === 'closing'}
              entryDelay={entryDelay}
            />
          </ScaledStage1080>
        </div>
      </div>

      <TransitionOverlay mode={transitionMode} transKey={transKey} active={transPhase !== 'idle'} />

      {/* 🍷 祝福卡抽獎神祕尾牙紅酒獎：頤品大飯店（新莊）高訂場地介紹浮層（不影響底層抽獎進度！） */}
      {hotelShowcaseOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 185,
          }}
        >
          <ScaledStage1080 background="rgba(8, 8, 18, 0.88)">
            <HotelShowcaseOverlay
              open={hotelShowcaseOpen}
              onClose={() => setHotelShowcaseAndSync(false)}
            />
          </ScaledStage1080>
        </div>
      )}

      {/* 首頁待機暖場、主持人／頒獎／水瓶排行歡慶組曲、中場暖冬爵士咖啡、推水瓶聖誕競賽組曲（四軌外層單一控管零重疊！） */}
      <audio ref={standbyAudioRef} src={AUDIO_SRC.standby} loop preload="auto" />
      <audio ref={awardAudioRef} src={customAwardAudio.url || AUDIO_SRC.award} loop preload="auto" />
      <audio ref={breakAudioRef} src={customBreakAudio.url || AUDIO_SRC.break} loop preload="auto" />
      <audio ref={raceAudioRef} src={customRaceAudio.url || AUDIO_SRC.race} loop preload="auto" />

      {/* 若瀏覽器冷啟動暫鎖首頁自動播放：覆蓋透明喚醒層，輕點任意處立刻響起首頁聖誕歌且絕不誤觸正片！ */}
      {autoplayBlocked && activeScene === 'opening' && openingInStandby && !bgmMuted && (
        <div
          onClick={() => syncStageMusic('opening', false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 230,
            cursor: 'pointer',
            background: 'transparent',
          }}
          title="輕點畫面任意處立即啟動首頁聖誕暖場音樂"
        />
      )}

      {/* 若瀏覽器因尚未互動暫鎖自動播放，右下角顯示精緻香檳金一鍵解鎖小膠囊 */}
      {autoplayBlocked &&
        ((activeScene === 'opening' && openingInStandby) ||
          activeScene === 'hosts' ||
          activeScene === 'award' ||
          activeScene === 'break' ||
          activeScene === 'closing' ||
          activeScene === 'bottle-push' ||
          activeScene === 'bottle-ranking') &&
        !bgmMuted && (
          <button
            onClick={() => syncStageMusic(activeScene, false)}
            style={{
              position: 'fixed',
              right: '24px',
              bottom: '22px',
              zIndex: 260,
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
              backdropFilter: 'blur(8px)',
            }}
          >
            {activeScene === 'opening' ? '🔊 點擊任意處啟動首頁聖誕音樂' : '🔊 點擊啟用現場場景配樂'}
          </button>
        )}
    </div>
  );
}

/**
 * =====================================================================
 * 筆電端：雙螢幕專業導播遙控台 (?mode=remote)
 * =====================================================================
 */
function RemoteConsoleView() {
  const [activeScene, setActiveScene] = useState('opening');
  const [stageConnected, setStageConnected] = useState(false);
  const [transitionMode, setTransitionMode] = useState('3d-parallax-3');

  const [hostsCfg, setHostsCfg] = useState(DEFAULT_HOSTS);
  const [agendaCfg, setAgendaCfg] = useState(() => loadAgendaConfig());
  const [photoboothCfg, setPhotoboothCfg] = useState(DEFAULT_PHOTOBOOTH);
  const [speechCfg, setSpeechCfg] = useState(DEFAULT_SPEECH);
  const [awardCfg, setAwardCfg] = useState(DEFAULT_AWARD);
  const [breakCfg, setBreakCfg] = useState(DEFAULT_BREAK);
  const [closingCfg, setClosingCfg] = useState(DEFAULT_CLOSING_CONFIG);
  const [bottleState, setBottleState] = useState(() => loadBottleState());
  const [hotelShowcaseOpen, setHotelShowcaseOpen] = useState(false);
  const [countdownMin, setCountdownMin] = useState(10);

  // 遠端場景配樂狀態（與大螢幕即時雙向同步）
  const [bgmMuted, setBgmMuted] = useState(false);
  const [bgmVolume, setBgmVolume] = useState(0.75);
  const [awardTrackName, setAwardTrackName] = useState('內建：經典聖誕頌歌組曲');
  const [breakTrackName, setBreakTrackName] = useState('內建：暖冬爵士咖啡');
  const [raceTrackName, setRaceTrackName] = useState('內建：聖誕熱血競賽組曲');
  const [remoteRosterOpen, setRemoteRosterOpen] = useState(false);
  const [remoteConfirmReset, setRemoteConfirmReset] = useState(null);
  // 方案 B：雙螢幕後台「清空全場賓果手機紅格（保留原卡號）」福委 PIN 碼鎖＋兩段式防誤觸狀態
  const [remoteAdminUnlocked, setRemoteAdminUnlocked] = useState(() => isAdminPinUnlocked());
  const [remotePinInput, setRemotePinInput] = useState('');
  const [remotePinError, setRemotePinError] = useState('');
  const [showRemotePinBox, setShowRemotePinBox] = useState(false);
  const [bingoClearArm, setBingoClearArm] = useState(false);
  const [bingoClearing, setBingoClearing] = useState(false);
  const [bingoClearStatus, setBingoClearStatus] = useState('');
  const bingoClearArmTimerRef = useRef(null);

  const channelRef = useRef(null);
  const awardFileRef = useRef(null);
  const breakFileRef = useRef(null);
  const raceFileRef = useRef(null);

  useEffect(() => {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = ch;

    ch.onmessage = (e) => {
      const msg = e.data;
      if (!msg || !msg.type) return;
      if (msg.type === 'PONG' || msg.type === 'STAGE_STATE') {
        setStageConnected(true);
        if (msg.activeScene) setActiveScene(msg.activeScene);
        if (typeof msg.bgmMuted === 'boolean') setBgmMuted(msg.bgmMuted);
        if (typeof msg.bgmVolume === 'number') setBgmVolume(msg.bgmVolume);
        if (msg.awardTrackName) setAwardTrackName(msg.awardTrackName);
        if (msg.breakTrackName) setBreakTrackName(msg.breakTrackName);
        if (msg.raceTrackName) setRaceTrackName(msg.raceTrackName);
        if (msg.bottleState) setBottleState(msg.bottleState);
        if (typeof msg.hotelShowcaseOpen === 'boolean') setHotelShowcaseOpen(msg.hotelShowcaseOpen);
        if (msg.agendaCfg) {
          setAgendaCfg(msg.agendaCfg);
          saveAgendaConfig(msg.agendaCfg);
        }
      } else if (msg.type === 'BOTTLE_STATE' && msg.state) {
        setStageConnected(true);
        setBottleState(msg.state);
      }
    };

    const onStorageSync = (ev) => {
      if (ev.key === BOTTLE_STORAGE_KEY && ev.newValue) {
        setBottleState(loadBottleState());
      } else if (ev.key === HOTEL_SHOWCASE_STORAGE_KEY && ev.newValue !== null) {
        setHotelShowcaseOpen(ev.newValue === '1');
      } else if (ev.key === AGENDA_STORAGE_KEY && ev.newValue) {
        setAgendaCfg(loadAgendaConfig());
      }
    };
    window.addEventListener('storage', onStorageSync);

    ch.postMessage({ type: 'PING' });
    const iv = setInterval(() => {
      ch.postMessage({ type: 'PING' });
    }, 2500);

    return () => {
      if (bingoClearArmTimerRef.current) clearTimeout(bingoClearArmTimerRef.current);
      clearInterval(iv);
      window.removeEventListener('storage', onStorageSync);
      ch.close();
    };
  }, []);

  const post = useCallback((payload) => {
    channelRef.current?.postMessage(payload);
  }, []);

  const updateRemoteAgenda = useCallback(
    (nextCfg) => {
      setAgendaCfg(nextCfg);
      saveAgendaConfig(nextCfg);
      post({ type: 'UPDATE_AGENDA', config: nextCfg });
    },
    [post]
  );

  const updateRemoteBottle = useCallback(
    (updater) => {
      setBottleState((prev) => {
        const partial = typeof updater === 'function' ? updater(prev) : updater;
        const next = { ...prev, ...partial };
        saveBottleState(next);
        post({ type: 'UPDATE_BOTTLE', state: next });
        return next;
      });
    },
    [post]
  );

  const remoteBottleActiveTeam =
    bottleState.teams?.find((t) => t.id === bottleState.activeTeamId) || bottleState.teams?.[0];
  const remoteBottleTop3 = computeBottleRankings(bottleState.teams, bottleState.scoreMode).top3;

  const triggerSwitch = useCallback(
    (sceneId) => {
      setActiveScene(sceneId);
      post({ type: 'SWITCH_SCENE', sceneId, transitionMode });
    },
    [post, transitionMode]
  );

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const matched = SCENES.find((s) => s.keyNum === e.key);
      if (matched) {
        e.preventDefault();
        triggerSwitch(matched.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerSwitch]);

  const openStageWindow = () => {
    window.open(
      window.location.pathname,
      'aver-director-stage',
      'width=1280,height=720'
    );
  };

  const handleCustomAudioUpload = (track, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      if (track === 'award') setAwardTrackName(`自訂：${file.name}`);
      if (track === 'break') setBreakTrackName(`自訂：${file.name}`);
      if (track === 'race') setRaceTrackName(`自訂：${file.name}`);
      post({
        type: 'BGM_CMD',
        action: 'set-custom-track',
        track,
        dataUrl: reader.result,
        fileName: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const liveSceneObj = SCENES.find((s) => s.id === activeScene);

  // 十三景與右側專屬操控區塊對應表（左側點選任一場景時，右側對應控盤同步紅金高亮並自動捲入視野）
  const SCENE_TO_PANEL_KEY = {
    opening: 'opening-video',
    'speech-video': 'opening-video',
    hosts: 'hosts',
    agenda: 'agenda',
    bingo: 'bingo',
    blessing: 'blessing',
    'bottle-push': 'bottle',
    'bottle-ranking': 'bottle',
    photobooth: 'photobooth',
    speech: 'speech',
    award: 'award',
    break: 'break',
    closing: 'closing',
  };
  const activePanelKey = SCENE_TO_PANEL_KEY[activeScene] || '';
  const panelRefs = useRef({});
  const isInitialPanelMountRef = useRef(true);
  const registerPanelRef = (key) => (el) => {
    panelRefs.current[key] = el;
  };

  useEffect(() => {
    if (!activePanelKey) return;
    if (isInitialPanelMountRef.current) {
      isInitialPanelMountRef.current = false;
      if (activeScene === 'opening') return;
    }
    const targetEl = panelRefs.current[activePanelKey];
    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activePanelKey, activeScene]);

  const renderActiveBadge = (panelKey) =>
    activePanelKey === panelKey ? (
      <span className="remote-active-pill">
        <span className="remote-active-pill-dot" />
        當前舞台控盤
      </span>
    ) : null;

  return (
    <div className="remote-console-root">
      <header className="remote-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <AverBrandSvg whiteMode width={108} />
          <div style={{ borderLeft: '1px solid rgba(255,255,255,0.18)', paddingLeft: '16px' }}>
            <div style={{ fontSize: '18px', fontWeight: 900, letterSpacing: '0.06em' }}>
              2026 AVer 耶誕活動・雙螢幕專業導播台
            </div>
            <div style={{ fontSize: '12px', color: '#9CA3C7', marginTop: '2px' }}>
              筆電後台遙控端（按 1～9、0、-、=、\ 秒切十三大舞台・可在後台即時輸分再一鍵揭曉大螢幕前三名）
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 700,
              padding: '6px 12px',
              borderRadius: '999px',
              background: stageConnected ? 'rgba(16, 185, 129, 0.16)' : 'rgba(245, 158, 11, 0.16)',
              border: `1px solid ${stageConnected ? 'rgba(16, 185, 129, 0.5)' : 'rgba(245, 158, 11, 0.5)'}`,
              color: stageConnected ? '#34D399' : '#FBBF24',
            }}
          >
            {stageConnected ? '● 大螢幕已連線同步' : '○ 尚未偵測到大螢幕視窗'}
          </span>

          <div className="on-air-pill">
            <span className="on-air-dot" />
            ON AIR：{liveSceneObj?.shortName}
          </div>

          <button className="remote-action-btn primary" onClick={openStageWindow}>
            🖥️ 開啟大螢幕投影視窗
          </button>
        </div>
      </header>

      <div className="remote-body">
        <div className="remote-left-col">
        <div className="remote-panel-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '0.06em' }}>
              📡 大螢幕場景切換（點選即執行 3D 視差轉場）
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '12px', color: '#9CA3C7' }}>轉場特效：</span>
              {TRANSITIONS.map((tr) => (
                <button
                  key={tr.id}
                  onClick={() => {
                    setTransitionMode(tr.id);
                    post({ type: 'SET_TRANSITION', transitionMode: tr.id });
                  }}
                  style={{
                    background: transitionMode === tr.id ? '#E60012' : '#191D36',
                    color: '#FFFFFF',
                    border: `1px solid ${transitionMode === tr.id ? '#FF5260' : '#313866'}`,
                    borderRadius: '6px',
                    padding: '5px 10px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {tr.label}
                </button>
              ))}
            </div>
          </div>

          <div className="scene-grid">
            {SCENES.map((sc) => {
              const isLive = activeScene === sc.id;
              return (
                <button
                  key={sc.id}
                  className={`scene-tile ${isLive ? 'is-live' : ''}`}
                  onClick={() => triggerSwitch(sc.id)}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '6px',
                      bottom: 0,
                      background: sc.accent,
                    }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', paddingLeft: '5px', minWidth: 0 }}>
                    <span style={{ fontSize: '14px', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>
                      <span style={{ flexShrink: 0 }}>{sc.icon}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{sc.name}</span>
                    </span>
                    <span
                      style={{
                        fontFamily: 'Inter, monospace',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: '5px',
                        background: isLive ? '#E60012' : 'rgba(255,255,255,0.12)',
                        color: '#FFFFFF',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {isLive ? 'ON' : sc.keyNum}
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#AEB6D8', paddingLeft: '5px', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {sc.desc}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 'auto',
              background: 'rgba(19, 66, 50, 0.28)',
              border: '1px solid rgba(226, 184, 87, 0.35)',
              borderRadius: '10px',
              padding: '12px 14px',
              fontSize: '12px',
              color: '#DCE8E2',
              lineHeight: 1.7,
            }}
          >
            <strong style={{ color: '#E2B857' }}>🎄 現場雙螢幕操作流程：</strong>
            1. 點擊右上角「🖥️ 開啟大螢幕投影視窗」並拖曳至延伸投影螢幕按 <code>F</code> 鍵全螢幕。
            2. 筆電保留在此遙控台，點選上方場景卡片即觸發 3D 視差色塊轉場（賓果與祝福抽獎進度會常駐保留）。
          </div>
        </div>
        </div>

        <div className="remote-right-col">
          {/* 全場場景配樂總控（六大舞台切入自動開聲／切出靜音） */}
          <div className="remote-panel-card" style={{ borderColor: 'rgba(226, 184, 87, 0.45)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#FDE68A' }}>
                🎵 全場場景配樂總控（切入自動開聲／切出靜音）
              </div>
              <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                拍拍印介紹／長官祝福自動靜音不搶麥
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <button
                className={`remote-action-btn ${!bgmMuted ? 'primary' : ''}`}
                style={
                  !bgmMuted
                    ? { background: '#15803D', borderColor: '#22C55E', color: '#FFFFFF' }
                    : undefined
                }
                onClick={() => {
                  const next = !bgmMuted;
                  setBgmMuted(next);
                  post({ type: 'BGM_CMD', action: 'set-muted', muted: next });
                }}
              >
                {bgmMuted ? '🔇 全場配樂：已靜音' : '🔊 全場配樂：自動開啟中'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '12.5px', color: '#CBD5E1', fontWeight: 700, minWidth: '58px' }}>
                配樂音量
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(bgmVolume * 100)}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  setBgmVolume(v);
                  post({ type: 'BGM_CMD', action: 'set-volume', volume: v });
                }}
                style={{ flex: 1, accentColor: '#E2B857', cursor: 'pointer' }}
              />
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#FDE68A', minWidth: '40px', textAlign: 'right' }}>
                {Math.round(bgmVolume * 100)}%
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', fontSize: '12px' }}>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: '8px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ color: '#FDE68A', fontWeight: 700, marginBottom: '4px' }}>🏆 頒獎曲目</div>
                <div style={{ color: '#CBD5E1', marginBottom: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {awardTrackName}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className="remote-action-btn"
                    style={{ padding: '4px 8px', fontSize: '11.5px' }}
                    onClick={() => awardFileRef.current?.click()}
                  >
                    📂 換 MP3
                  </button>
                  {awardTrackName.startsWith('自訂') && (
                    <button
                      className="remote-action-btn"
                      style={{ padding: '4px 8px', fontSize: '11.5px' }}
                      onClick={() => {
                        setAwardTrackName('內建：經典聖誕頌歌組曲');
                        post({ type: 'BGM_CMD', action: 'reset-track', track: 'award' });
                      }}
                    >
                      ↺ 恢復
                    </button>
                  )}
                </div>
                <input
                  ref={awardFileRef}
                  type="file"
                  accept="audio/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleCustomAudioUpload('award', e)}
                />
              </div>

              <div style={{ background: 'rgba(255,255,255,0.04)', padding: '8px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ color: '#7DD3FC', fontWeight: 700, marginBottom: '4px' }}>⏱️ 中場曲目</div>
                <div style={{ color: '#CBD5E1', marginBottom: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {breakTrackName}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className="remote-action-btn"
                    style={{ padding: '4px 8px', fontSize: '11.5px' }}
                    onClick={() => breakFileRef.current?.click()}
                  >
                    📂 換 MP3
                  </button>
                  {breakTrackName.startsWith('自訂') && (
                    <button
                      className="remote-action-btn"
                      style={{ padding: '4px 8px', fontSize: '11.5px' }}
                      onClick={() => {
                        setBreakTrackName('內建：暖冬爵士咖啡');
                        post({ type: 'BGM_CMD', action: 'reset-track', track: 'break' });
                      }}
                    >
                      ↺ 恢復
                    </button>
                  )}
                </div>
                <input
                  ref={breakFileRef}
                  type="file"
                  accept="audio/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleCustomAudioUpload('break', e)}
                />
              </div>

              <div style={{ background: 'rgba(255,255,255,0.04)', padding: '8px 10px', borderRadius: '8px', border: '1px solid rgba(220,38,38,0.32)' }}>
                <div style={{ color: '#FCA5A5', fontWeight: 700, marginBottom: '4px' }}>🍾 競賽曲目</div>
                <div style={{ color: '#CBD5E1', marginBottom: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {raceTrackName}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className="remote-action-btn"
                    style={{ padding: '4px 8px', fontSize: '11.5px' }}
                    onClick={() => raceFileRef.current?.click()}
                  >
                    📂 換 MP3
                  </button>
                  {raceTrackName.startsWith('自訂') && (
                    <button
                      className="remote-action-btn"
                      style={{ padding: '4px 8px', fontSize: '11.5px' }}
                      onClick={() => {
                        setRaceTrackName('內建：聖誕熱血競賽組曲');
                        post({ type: 'BGM_CMD', action: 'reset-track', track: 'race' });
                      }}
                    >
                      ↺ 恢復
                    </button>
                  )}
                </div>
                <input
                  ref={raceFileRef}
                  type="file"
                  accept="audio/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleCustomAudioUpload('race', e)}
                />
              </div>
            </div>
          </div>

          <div
            ref={registerPanelRef('opening-video')}
            className={`remote-panel-card ${activePanelKey === 'opening-video' ? 'is-active-panel' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>🎬 長官祝福影片（鍵 5）＆ 首頁待機（鍵 1）遙控</div>
                {renderActiveBadge('opening-video')}
              </div>
              <span style={{ fontSize: '11.5px', color: '#34D399', fontWeight: 700 }}>
                🔒 首頁已鎖定防誤觸
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                className="remote-action-btn primary"
                onClick={() => {
                  if (activeScene !== 'speech-video') triggerSwitch('speech-video');
                  else post({ type: 'SPEECH_VIDEO_CMD', cmd: 'play-main', fromStart: true });
                }}
              >
                ▶ 播放長官祝福影片（鍵 5）
              </button>
              <button
                className="remote-action-btn"
                onClick={() => post({ type: 'SPEECH_VIDEO_CMD', cmd: 'toggle-play' })}
              >
                ⏯ 暫停 / 繼續
              </button>
              <button
                className="remote-action-btn"
                onClick={() => post({ type: 'SPEECH_VIDEO_CMD', cmd: 'toggle-mute' })}
              >
                🔇 影片靜音切換
              </button>
              <button
                className="remote-action-btn blue"
                onClick={() => {
                  post({ type: 'OPENING_CMD', cmd: 'reset-standby' });
                  if (activeScene !== 'opening') triggerSwitch('opening');
                }}
              >
                ❄️ 回到首頁雪花待機（鍵 1）
              </button>
            </div>
          </div>

          <div
            ref={registerPanelRef('hosts')}
            className={`remote-panel-card ${activePanelKey === 'hosts' ? 'is-active-panel' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>🌟 主持人 Ken &amp; Candy・依序出場設定</div>
                {renderActiveBadge('hosts')}
              </div>
              <button
                className="remote-action-btn primary"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={() => {
                  post({ type: 'UPDATE_HOSTS', config: hostsCfg });
                  if (activeScene !== 'hosts') triggerSwitch('hosts');
                  else post({ type: 'REPLAY_ANIM' });
                }}
              >
                ↻ 重播依序出場動畫
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                className="remote-input"
                value={hostsCfg.kenName}
                onChange={(e) => {
                  const next = { ...hostsCfg, kenName: e.target.value };
                  setHostsCfg(next);
                  post({ type: 'UPDATE_HOSTS', config: next });
                }}
                placeholder="主持人 1 姓名"
              />
              <input
                className="remote-input"
                value={hostsCfg.candyName}
                onChange={(e) => {
                  const next = { ...hostsCfg, candyName: e.target.value };
                  setHostsCfg(next);
                  post({ type: 'UPDATE_HOSTS', config: next });
                }}
                placeholder="副主持人姓名"
              />
              <input
                className="remote-input"
                value={hostsCfg.kenTag}
                onChange={(e) => {
                  const next = { ...hostsCfg, kenTag: e.target.value };
                  setHostsCfg(next);
                  post({ type: 'UPDATE_HOSTS', config: next });
                }}
                placeholder="Ken 介紹詞"
              />
              <input
                className="remote-input"
                value={hostsCfg.candyTag}
                onChange={(e) => {
                  const next = { ...hostsCfg, candyTag: e.target.value };
                  setHostsCfg(next);
                  post({ type: 'UPDATE_HOSTS', config: next });
                }}
                placeholder="Candy 介紹詞"
              />
            </div>
          </div>

          {/* 📋 今日活動大綱（鍵 3）・文案與動態圖示控盤 */}
          <div
            ref={registerPanelRef('agenda')}
            className={`remote-panel-card ${activePanelKey === 'agenda' ? 'is-active-panel' : ''}`}
            style={{ borderColor: 'rgba(99, 102, 241, 0.55)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#93C5FD' }}>
                  📋 今日活動大綱（鍵 3）・文案與動態圖示控盤
                </div>
                {renderActiveBadge('agenda')}
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  className={`remote-action-btn ${activeScene === 'agenda' ? 'primary' : ''}`}
                  style={{ padding: '4px 9px', fontSize: '11.5px' }}
                  onClick={() => triggerSwitch('agenda')}
                >
                  📋 切活動大綱 (3)
                </button>
                <button
                  className="remote-action-btn"
                  style={{ padding: '4px 9px', fontSize: '11.5px' }}
                  onClick={() => {
                    post({ type: 'UPDATE_AGENDA', config: agendaCfg });
                    if (activeScene !== 'agenda') triggerSwitch('agenda');
                    else post({ type: 'REPLAY_ANIM' });
                  }}
                >
                  ↻ 重播進場動畫
                </button>
                <button
                  className="remote-action-btn"
                  style={{ padding: '4px 9px', fontSize: '11.5px', opacity: agendaCfg.items.length >= 7 ? 0.45 : 1 }}
                  disabled={agendaCfg.items.length >= 7}
                  onClick={() => {
                    if (agendaCfg.items.length >= 7) return;
                    const nextItems = [
                      ...agendaCfg.items,
                      {
                        id: `item-${Date.now()}`,
                        title: '新增精彩環節',
                        sub: '請輸入本環節一句話亮點說明',
                        iconId: 'sparkles',
                      },
                    ];
                    updateRemoteAgenda({ ...agendaCfg, items: nextItems });
                  }}
                >
                  ＋ 新增項目
                </button>
                <button
                  className="remote-action-btn"
                  style={{ padding: '4px 9px', fontSize: '11.5px' }}
                  onClick={() =>
                    updateRemoteAgenda({
                      ...DEFAULT_AGENDA_CONFIG,
                      items: DEFAULT_AGENDA_CONFIG.items.map((x) => ({ ...x })),
                    })
                  }
                >
                  ↺ 還原預設
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
              <input
                className="remote-input"
                value={agendaCfg.title}
                onChange={(e) => updateRemoteAgenda({ ...agendaCfg, title: e.target.value })}
                placeholder="大綱主標題"
              />
              <input
                className="remote-input"
                value={agendaCfg.subtitleLine1}
                onChange={(e) => updateRemoteAgenda({ ...agendaCfg, subtitleLine1: e.target.value })}
                placeholder="引導語第一行"
              />
              <input
                className="remote-input"
                value={agendaCfg.subtitleLine2}
                onChange={(e) => updateRemoteAgenda({ ...agendaCfg, subtitleLine2: e.target.value })}
                placeholder="引導語第二行"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {agendaCfg.items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '38px 1.1fr 1.6fr 122px 32px',
                    gap: '6px',
                    alignItems: 'center',
                    background: 'rgba(255, 255, 255, 0.04)',
                    padding: '6px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <div
                    style={{
                      textAlign: 'center',
                      fontFamily: 'Inter, monospace',
                      fontWeight: 900,
                      fontSize: '13px',
                      color: '#F7DE8A',
                      background: 'rgba(29, 32, 136, 0.72)',
                      border: '1px solid rgba(226, 184, 87, 0.5)',
                      borderRadius: '6px',
                      padding: '5px 0',
                    }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                  <input
                    className="remote-input"
                    value={item.title}
                    onChange={(e) => {
                      const nextItems = agendaCfg.items.map((x, i) =>
                        i === idx ? { ...x, title: e.target.value } : x
                      );
                      updateRemoteAgenda({ ...agendaCfg, items: nextItems });
                    }}
                    placeholder="環節標題"
                  />
                  <input
                    className="remote-input"
                    value={item.sub}
                    onChange={(e) => {
                      const nextItems = agendaCfg.items.map((x, i) =>
                        i === idx ? { ...x, sub: e.target.value } : x
                      );
                      updateRemoteAgenda({ ...agendaCfg, items: nextItems });
                    }}
                    placeholder="一句話亮點副標"
                  />
                  <select
                    className="remote-input"
                    value={item.iconId || 'sparkles'}
                    onChange={(e) => {
                      const nextItems = agendaCfg.items.map((x, i) =>
                        i === idx ? { ...x, iconId: e.target.value } : x
                      );
                      updateRemoteAgenda({ ...agendaCfg, items: nextItems });
                    }}
                    style={{ padding: '6px 6px', fontSize: '12px' }}
                  >
                    {AGENDA_ICON_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id} style={{ background: '#111542', color: '#FFFFFF' }}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    className="remote-action-btn"
                    title="移除此項目"
                    disabled={agendaCfg.items.length <= 1}
                    style={{
                      padding: '5px 0',
                      fontSize: '12px',
                      opacity: agendaCfg.items.length <= 1 ? 0.35 : 0.85,
                    }}
                    onClick={() => {
                      if (agendaCfg.items.length <= 1) return;
                      const nextItems = agendaCfg.items.filter((_, i) => i !== idx);
                      updateRemoteAgenda({ ...agendaCfg, items: nextItems });
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 🎄 聖誕幸運賓果（鍵 7）・提早掃碼防亂點控盤（防線一自動防護 ＋ 方案 B 福委 PIN 碼鎖一鍵清紅格不換卡） */}
          <div
            ref={registerPanelRef('bingo')}
            className={`remote-panel-card ${activePanelKey === 'bingo' ? 'is-active-panel' : ''}`}
            style={{
              borderColor: bingoClearArm ? '#FDE047' : 'rgba(52, 211, 153, 0.5)',
              background: bingoClearArm
                ? 'linear-gradient(145deg, rgba(15, 118, 110, 0.34) 0%, rgba(20, 23, 42, 0.92) 100%)'
                : undefined,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#6EE7B7' }}>
                  🎄 聖誕幸運賓果（鍵 7）・提早掃碼防亂點控盤
                </div>
                {renderActiveBadge('bingo')}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#A7F3D0' }}>
                  🛡️ 大螢幕戰況鎖定真實開出號碼
                </span>
                {remoteAdminUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      lockAdminPin();
                      setRemoteAdminUnlocked(false);
                      setBingoClearArm(false);
                      setShowRemotePinBox(false);
                    }}
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      border: '1px solid rgba(110, 231, 183, 0.6)',
                      background: 'rgba(16, 185, 129, 0.16)',
                      color: '#6EE7B7',
                      cursor: 'pointer',
                    }}
                    title="點擊重新上鎖福委 PIN 碼"
                  >
                    🔓 福委已解鎖
                  </button>
                ) : (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      border: '1px solid rgba(251, 191, 36, 0.6)',
                      background: 'rgba(180, 83, 9, 0.25)',
                      color: '#FDE68A',
                    }}
                  >
                    🔒 需福委 PIN 碼
                  </span>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                className="remote-action-btn"
                disabled={bingoClearing || !isFirebaseConfigured()}
                style={{
                  flex: 1,
                  minWidth: '250px',
                  background: bingoClearArm
                    ? 'linear-gradient(135deg, #D97706 0%, #B45309 100%)'
                    : 'linear-gradient(135deg, #0F766E 0%, #115E59 100%)',
                  borderColor: bingoClearArm ? '#FDE047' : '#5EEAD4',
                  color: '#FFFFFF',
                  fontWeight: 900,
                }}
                onClick={async () => {
                  if (bingoClearing) return;
                  if (!remoteAdminUnlocked) {
                    setShowRemotePinBox(true);
                    setRemotePinError('');
                    return;
                  }
                  if (!bingoClearArm) {
                    setBingoClearArm(true);
                    setBingoClearStatus('');
                    if (bingoClearArmTimerRef.current) clearTimeout(bingoClearArmTimerRef.current);
                    bingoClearArmTimerRef.current = setTimeout(() => {
                      setBingoClearArm(false);
                    }, 3500);
                    return;
                  }
                  if (bingoClearArmTimerRef.current) clearTimeout(bingoClearArmTimerRef.current);
                  setBingoClearArm(false);
                  setBingoClearing(true);
                  setBingoClearStatus('正在同步清空全場手機紅格...');
                  try {
                    const res = await clearAllPlayersMarksOnly();
                    if (res && res.ok) {
                      setBingoClearStatus(
                        `✅ 已清空全場手機紅格（共更新 ${res.clearedCards} 張已領卡），所有人專屬卡號維持不變！`
                      );
                    } else {
                      setBingoClearStatus(
                        '⚠️ 目前未連網或雲端逾時，無法遠端清空；請口頭提醒同仁直接點擊手機上誤點的格子取消即可（大螢幕戰況不受亂點影響）'
                      );
                    }
                  } finally {
                    setBingoClearing(false);
                  }
                }}
              >
                {bingoClearing
                  ? '⏳ 正在清空全場手機紅格...'
                  : !remoteAdminUnlocked
                  ? '🔒 驗證福委 PIN 碼以清空全場手機紅格'
                  : bingoClearArm
                  ? '⚠️ 再按一次確認：清空所有手機紅格（不換卡號）'
                  : '🧹 清空全場手機紅格（保留原卡號）'}
              </button>
              <button
                className="remote-action-btn"
                style={{ padding: '9px 12px', fontSize: '12px' }}
                onClick={() => triggerSwitch('bingo')}
              >
                🎄 切賓果遊戲 (7)
              </button>
            </div>
            {showRemotePinBox && !remoteAdminUnlocked && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (verifyAndUnlockAdminPin(remotePinInput)) {
                    setRemoteAdminUnlocked(true);
                    setShowRemotePinBox(false);
                    setRemotePinInput('');
                    setRemotePinError('');
                    setBingoClearStatus('🔓 福委驗證成功（PIN：1216｜現場備援密語：1216 / 2026）！現在可點擊上方按鈕清空全場紅格。');
                  } else {
                    setRemotePinError('❌ 福委 PIN 碼錯誤，禁止觸發全場雲端操作');
                  }
                }}
                style={{
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  background: 'rgba(15, 23, 42, 0.78)',
                  border: '1px solid rgba(251, 191, 36, 0.55)',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#FDE68A' }}>
                  🔐 福委管理 PIN 碼：
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="預設活動日期4碼"
                  value={remotePinInput}
                  onChange={(e) => {
                    setRemotePinInput(e.target.value);
                    if (remotePinError) setRemotePinError('');
                  }}
                  style={{
                    width: '146px',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: '1px solid rgba(251, 191, 36, 0.6)',
                    background: '#090D1A',
                    color: '#FFFFFF',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    textAlign: 'center',
                    letterSpacing: '0.08em',
                  }}
                />
                <button
                  type="submit"
                  className="remote-action-btn"
                  style={{
                    padding: '6px 14px',
                    fontSize: '12px',
                    background: '#B45309',
                    borderColor: '#FDE68A',
                    color: '#FFFFFF',
                    fontWeight: 800,
                  }}
                >
                  🔓 驗證解鎖
                </button>
                {remotePinError && (
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#FCA5A5', width: '100%' }}>
                    {remotePinError}
                  </span>
                )}
              </form>
            )}
            {bingoClearStatus && (
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: bingoClearStatus.startsWith('✅') || bingoClearStatus.startsWith('🔓') ? '#A7F3D0' : '#FDE68A',
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(148, 163, 184, 0.28)',
                  borderRadius: '8px',
                  padding: '7px 10px',
                }}
              >
                {bingoClearStatus}
              </div>
            )}
          </div>

          {/* 🍷 祝福卡抽獎（鍵 8）・神祕尾牙紅酒獎 × 頤品大飯店（新莊）搶先介紹控盤 */}
          <div
            ref={registerPanelRef('blessing')}
            className={`remote-panel-card ${activePanelKey === 'blessing' ? 'is-active-panel' : ''}`}
            style={{
              borderColor: hotelShowcaseOpen ? '#FDE047' : 'rgba(244, 63, 94, 0.55)',
              background: hotelShowcaseOpen
                ? 'linear-gradient(145deg, rgba(136, 19, 55, 0.36) 0%, rgba(20, 23, 42, 0.9) 100%)'
                : undefined,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#FDA4AF' }}>
                  🍷 祝福卡抽獎（鍵 8）・神祕尾牙紅酒獎 × 頤品大飯店介紹
                </div>
                {renderActiveBadge('blessing')}
              </div>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 800,
                  color: hotelShowcaseOpen ? '#FDE047' : '#94A3B8',
                }}
              >
                {hotelShowcaseOpen ? '● 大螢幕介紹展示中' : '抽中飯店紅酒獎時一鍵揭曉'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                className="remote-action-btn"
                style={{
                  flex: 1,
                  minWidth: '240px',
                  background: hotelShowcaseOpen
                    ? 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)'
                    : 'linear-gradient(135deg, #9F1239 0%, #6B0B26 100%)',
                  borderColor: '#F7DE8A',
                  color: '#FFFDF7',
                  fontWeight: 900,
                }}
                onClick={() => {
                  const nextOpen = !hotelShowcaseOpen;
                  setHotelShowcaseOpen(nextOpen);
                  try {
                    window.localStorage.setItem(HOTEL_SHOWCASE_STORAGE_KEY, nextOpen ? '1' : '0');
                  } catch {
                    // 忽略儲存限制
                  }
                  if (nextOpen && activeScene !== 'blessing') {
                    triggerSwitch('blessing');
                  }
                  post({ type: 'HOTEL_SHOWCASE_CMD', open: nextOpen });
                }}
              >
                {hotelShowcaseOpen
                  ? '✕ 關閉頤品大飯店介紹（返回抽獎畫面）'
                  : '🍷 揭曉尾牙場地：頤品大飯店（新莊）'}
              </button>
              <button
                className="remote-action-btn"
                style={{ padding: '9px 12px', fontSize: '12px' }}
                onClick={() => triggerSwitch('blessing')}
              >
                🎁 切祝福卡抽獎 (8)
              </button>
            </div>
          </div>

          {/* 🍾 推倒吧!水瓶君（鍵 9 / 0）後台計分、10 隊參賽名單與大螢幕前三名揭曉總控盤 */}
          <div
            ref={registerPanelRef('bottle')}
            className={`remote-panel-card ${activePanelKey === 'bottle' ? 'is-active-panel' : ''}`}
            style={{ borderColor: 'rgba(234, 179, 8, 0.55)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#FDE047' }}>
                  🍾 推倒吧!水瓶君・後台計分＆前三名揭曉控盤
                </div>
                {renderActiveBadge('bottle')}
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  className={`remote-action-btn ${activeScene === 'bottle-push' ? 'primary' : ''}`}
                  style={{ padding: '4px 9px', fontSize: '11.5px' }}
                  onClick={() => triggerSwitch('bottle-push')}
                >
                  🍾 切動態舞台 (9)
                </button>
                <button
                  className="remote-action-btn"
                  style={{
                    padding: '4px 9px',
                    fontSize: '11.5px',
                    background: bottleState.rosterOverlayOpen ? '#E60012' : '#0F5132',
                    borderColor: bottleState.rosterOverlayOpen ? '#FDE047' : '#34D399',
                  }}
                  onClick={() => {
                    const nextOpen = !bottleState.rosterOverlayOpen;
                    if (nextOpen && activeScene !== 'bottle-push') triggerSwitch('bottle-push');
                    updateRemoteBottle({ rosterOverlayOpen: nextOpen });
                  }}
                >
                  {bottleState.rosterOverlayOpen ? '✕ 關閉隊伍列表' : '📋 叫出隊伍列表(不排序)'}
                </button>
                <button
                  className={`remote-action-btn ${activeScene === 'bottle-ranking' ? 'primary' : ''}`}
                  style={{ padding: '4px 9px', fontSize: '11.5px', background: activeScene === 'bottle-ranking' ? '#B45309' : undefined, borderColor: '#F59E0B' }}
                  onClick={() => triggerSwitch('bottle-ranking')}
                >
                  🥇 切前三名排行 (0)
                </button>
              </div>
            </div>

            {remoteBottleActiveTeam && (
              <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '10px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <select
                    className="remote-input"
                    style={{ padding: '6px 10px', fontSize: '13px', fontWeight: 800, flex: 1, minWidth: '210px' }}
                    value={remoteBottleActiveTeam.id}
                    onChange={(e) => {
                      const target = bottleState.teams.find((x) => x.id === e.target.value);
                      const firstEmpty = (target?.rolls || []).findIndex((v) => v === null || v === '');
                      updateRemoteBottle({
                        activeTeamId: e.target.value,
                        activeRollIdx: firstEmpty >= 0 ? firstEmpty : 0,
                      });
                    }}
                  >
                    {bottleState.teams.map((tm) => {
                      const inf = getTeamScoreInfo(tm, bottleState.scoreMode);
                      return (
                        <option key={tm.id} value={tm.id}>
                          {tm.code}・{tm.name}（{inf.hasScore ? `${inf.total}分` : '尚未登分'}{tm.ranked ? '' : '｜示範'}）
                        </option>
                      );
                    })}
                  </select>
                  <button
                    className="remote-action-btn"
                    style={{ padding: '5px 8px', fontSize: '11.5px', background: remoteBottleActiveTeam.ranked ? '#065F46' : '#1E3A8A' }}
                    onClick={() =>
                      updateRemoteBottle((prev) => ({
                        teams: prev.teams.map((t) => (t.id === remoteBottleActiveTeam.id ? { ...t, ranked: !t.ranked } : t)),
                      }))
                    }
                  >
                    {remoteBottleActiveTeam.ranked ? '✓ 計排' : '☆ 示範'}
                  </button>
                  <button
                    className="remote-action-btn"
                    style={{ padding: '5px 8px', fontSize: '11.5px' }}
                    onClick={() =>
                      updateRemoteBottle((prev) => ({
                        scoreMode: prev.scoreMode === 'rolls' ? 'manual' : 'rolls',
                      }))
                    }
                  >
                    {bottleState.scoreMode === 'rolls' ? '切總分直輸' : '切3棒加總'}
                  </button>
                </div>

                {bottleState.scoreMode === 'rolls' ? (
                  <>
                    {/* 3 棒個別選擇與手輸格 */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                      {[0, 1, 2].map((rIdx) => {
                        const isSel = (bottleState.activeRollIdx || 0) === rIdx;
                        const val = remoteBottleActiveTeam.rolls?.[rIdx];
                        return (
                          <div
                            key={rIdx}
                            onClick={() => updateRemoteBottle({ activeRollIdx: rIdx })}
                            style={{
                              background: isSel ? 'rgba(230, 0, 18, 0.2)' : 'rgba(255,255,255,0.04)',
                              border: `1.5px solid ${isSel ? '#FF4D5A' : 'rgba(255,255,255,0.12)'}`,
                              borderRadius: '8px',
                              padding: '5px 6px',
                              cursor: 'pointer',
                              textAlign: 'center',
                            }}
                          >
                            <div style={{ fontSize: '11px', color: isSel ? '#FCA5A5' : '#94A3B8', fontWeight: 700 }}>
                              第{rIdx + 1}棒 {remoteBottleActiveTeam.members?.[rIdx] || ''}
                            </div>
                            <input
                              type="number"
                              step="0.5"
                              value={val === null || val === undefined ? '' : val}
                              placeholder="—"
                              onFocus={() => updateRemoteBottle({ activeRollIdx: rIdx })}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const cleaned = raw === '' ? null : Number(raw);
                                if (cleaned !== null && !Number.isFinite(cleaned)) return;
                                updateRemoteBottle((prev) => ({
                                  teams: prev.teams.map((tm) => {
                                    if (tm.id !== remoteBottleActiveTeam.id) return tm;
                                    const nr = [...(tm.rolls || [null, null, null])];
                                    nr[rIdx] = cleaned;
                                    return { ...tm, rolls: nr };
                                  }),
                                }));
                              }}
                              style={{
                                marginTop: '3px',
                                width: '100%',
                                textAlign: 'center',
                                background: '#0B0F20',
                                color: '#FDE047',
                                border: '1px solid rgba(255,255,255,0.16)',
                                borderRadius: '6px',
                                padding: '3px',
                                fontSize: '15px',
                                fontWeight: 900,
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* 快速 0~10 點分列 */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '5px' }}>
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, null].map((sc, idx) => (
                        <button
                          key={idx}
                          className="remote-action-btn"
                          style={{
                            padding: '5px 2px',
                            fontSize: '12px',
                            background: sc === 0 ? '#7F1D1D' : sc === 10 ? '#B91C1C' : sc === null ? '#334155' : '#134232',
                            borderColor: sc === 10 ? '#FDE047' : 'rgba(255,255,255,0.16)',
                          }}
                          onClick={() => {
                            if (sc !== null) playScoreSfx(sc, bottleState.sfxEnabled);
                            updateRemoteBottle((prev) => {
                              const rIdx = prev.activeRollIdx || 0;
                              const curT = prev.teams.find((x) => x.id === prev.activeTeamId) || prev.teams[0];
                              const nextTeams = prev.teams.map((tm) => {
                                if (tm.id !== curT.id) return tm;
                                const nr = [...(tm.rolls || [null, null, null])];
                                nr[rIdx] = sc;
                                return { ...tm, rolls: nr };
                              });
                              return {
                                teams: nextTeams,
                                activeRollIdx: sc !== null && rIdx < 2 ? rIdx + 1 : rIdx,
                                lastPushEvent:
                                  sc !== null
                                    ? {
                                        id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                                        score: sc,
                                        teamName: curT.name,
                                        memberName: curT.members?.[rIdx] || '',
                                      }
                                    : prev.lastPushEvent,
                              };
                            });
                          }}
                        >
                          {sc === 0 ? '0掉' : sc === 10 ? '★10' : sc === null ? '清' : sc}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#CBD5E1', whiteSpace: 'nowrap' }}>本隊總分：</span>
                    <input
                      type="number"
                      className="remote-input"
                      style={{ padding: '6px 10px', fontSize: '16px', fontWeight: 900, color: '#FDE047' }}
                      value={
                        remoteBottleActiveTeam.manualTotal === null || remoteBottleActiveTeam.manualTotal === undefined
                          ? ''
                          : remoteBottleActiveTeam.manualTotal
                      }
                      placeholder="直接輸入總分"
                      onChange={(e) => {
                        const raw = e.target.value;
                        const cleaned = raw === '' ? null : Number(raw);
                        if (cleaned !== null && !Number.isFinite(cleaned)) return;
                        updateRemoteBottle((prev) => ({
                          teams: prev.teams.map((tm) =>
                            tm.id === remoteBottleActiveTeam.id ? { ...tm, manualTotal: cleaned } : tm
                          ),
                        }));
                      }}
                    />
                  </div>
                )}

                {/* 完賽下一隊 ＋ 編輯 12 隊名單抽屜切換 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', color: '#93C5FD', fontWeight: 700 }}>
                    本隊總分：{getTeamScoreInfo(remoteBottleActiveTeam, bottleState.scoreMode).hasScore ? `${getTeamScoreInfo(remoteBottleActiveTeam, bottleState.scoreMode).total} 分` : '尚未登分'}
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      className="remote-action-btn"
                      style={{ padding: '4px 9px', fontSize: '11.5px', background: '#1D2088' }}
                      onClick={() => setRemoteRosterOpen((v) => !v)}
                    >
                      {remoteRosterOpen ? '▲ 收合 12 隊編輯' : '✏️ 編輯隊名/清空'}
                    </button>
                    <button
                      className="remote-action-btn"
                      style={{ padding: '4px 10px', fontSize: '11.5px', background: '#15803D', borderColor: '#22C55E' }}
                      onClick={() => {
                        playAnnounceSfx(bottleState.sfxEnabled);
                        updateRemoteBottle((prev) => {
                          const idx = Math.max(0, prev.teams.findIndex((x) => x.id === prev.activeTeamId));
                          const nextTeams = prev.teams.map((tm, i) => (i === idx ? { ...tm, finished: true } : tm));
                          const nextT = nextTeams[(idx + 1) % nextTeams.length];
                          const fe = (nextT.rolls || []).findIndex((v) => v === null || v === '');
                          return { teams: nextTeams, activeTeamId: nextT.id, activeRollIdx: fe >= 0 ? fe : 0 };
                        });
                      }}
                    >
                      ✓ 完賽進下一隊 ▶
                    </button>
                  </div>
                </div>

                {/* 展開式後台 12 隊隊名/隊員編輯與防呆清空區 */}
                {remoteRosterOpen && (
                  <div style={{ background: 'rgba(6, 14, 24, 0.72)', border: '1px solid rgba(147, 197, 253, 0.3)', borderRadius: '8px', padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>
                    {bottleState.teams.map((tm) => (
                      <div key={tm.id} style={{ display: 'grid', gridTemplateColumns: '64px 1.2fr 1fr 1fr 1fr', gap: '4px', alignItems: 'center' }}>
                        <span style={{ fontSize: '11px', color: '#FDE047', fontWeight: 800 }}>{tm.code}</span>
                        <input
                          className="remote-input"
                          style={{ padding: '4px 6px', fontSize: '11.5px' }}
                          value={tm.name}
                          onChange={(e) =>
                            updateRemoteBottle((prev) => ({
                              teams: prev.teams.map((x) => (x.id === tm.id ? { ...x, name: e.target.value } : x)),
                            }))
                          }
                        />
                        {[0, 1, 2].map((mi) => (
                          <input
                            key={mi}
                            className="remote-input"
                            style={{ padding: '4px 6px', fontSize: '11px' }}
                            value={tm.members?.[mi] || ''}
                            placeholder={`棒${mi + 1}`}
                            onChange={(e) =>
                              updateRemoteBottle((prev) => ({
                                teams: prev.teams.map((x) => {
                                  if (x.id !== tm.id) return x;
                                  const ms = [...(x.members || ['', '', ''])];
                                  ms[mi] = e.target.value;
                                  return { ...x, members: ms };
                                }),
                              }))
                            }
                          />
                        ))}
                      </div>
                    ))}
                    <div style={{ display: 'flex', gap: '6px', marginTop: '4px', justifyContent: 'flex-end' }}>
                      {remoteConfirmReset === 'scores' ? (
                        <button
                          className="remote-action-btn primary"
                          style={{ padding: '4px 10px', fontSize: '11.5px' }}
                          onClick={() => {
                            updateRemoteBottle((prev) => ({
                              teams: prev.teams.map((t) => ({ ...t, rolls: [null, null, null], manualTotal: null, finished: false })),
                              activeTeamId: prev.teams[0]?.id || 'team-01',
                              activeRollIdx: 0,
                              podiumRevealed: { r3: false, r2: false, r1: false },
                            }));
                            setRemoteConfirmReset(null);
                          }}
                        >
                          ⚠️ 確定清空全部分數
                        </button>
                      ) : (
                        <button
                          className="remote-action-btn"
                          style={{ padding: '4px 9px', fontSize: '11.5px', color: '#FCA5A5' }}
                          onClick={() => setRemoteConfirmReset('scores')}
                        >
                          🧹 清空分數
                        </button>
                      )}
                      {remoteConfirmReset === 'all' ? (
                        <button
                          className="remote-action-btn primary"
                          style={{ padding: '4px 10px', fontSize: '11.5px' }}
                          onClick={() => {
                            const fresh = createDefaultBottleTeams();
                            updateRemoteBottle({
                              teams: fresh,
                              activeTeamId: fresh[0].id,
                              activeRollIdx: 0,
                              scoreMode: 'rolls',
                              podiumRevealed: { r3: false, r2: false, r1: false },
                            });
                            setRemoteConfirmReset(null);
                          }}
                        >
                          ⚠️ 確定重置 12 隊預設
                        </button>
                      ) : (
                        <button
                          className="remote-action-btn"
                          style={{ padding: '4px 9px', fontSize: '11.5px' }}
                          onClick={() => setRemoteConfirmReset('all')}
                        >
                          ↺ 重置預設名單
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* 後台保密試算 TOP 3 預覽 ＋ 大螢幕第 11 頁逐名揭曉控鍵 */}
                <div style={{ borderTop: '1px dashed rgba(255,255,255,0.14)', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ fontSize: '11.5px', color: '#FDE68A', fontWeight: 700 }}>
                    🔍 後台試算 TOP 3：{remoteBottleTop3.length > 0 ? remoteBottleTop3.map((r, i) => `#${i + 1} ${r.team.name}(${r.total}分)`).join(' ／ ') : '尚未有計排隊伍成績'}
                  </div>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {[
                      { rk: 'r3', label: '🥉 揭曉第3名', bg: '#92400E' },
                      { rk: 'r2', label: '🥈 揭曉第2名', bg: '#475569' },
                      { rk: 'r1', label: '👑 揭曉第1名', bg: '#B91C1C' },
                    ].map((btn) => {
                      const done = Boolean(bottleState.podiumRevealed?.[btn.rk]);
                      return (
                        <button
                          key={btn.rk}
                          className="remote-action-btn"
                          style={{
                            padding: '4px 9px',
                            fontSize: '11.5px',
                            background: done ? '#15803D' : btn.bg,
                            borderColor: done ? '#4ADE80' : '#FBBF24',
                          }}
                          onClick={() => {
                            if (activeScene !== 'bottle-ranking') triggerSwitch('bottle-ranking');
                            updateRemoteBottle((prev) => ({
                              rankingView: 'podium',
                              podiumRevealed: { ...(prev.podiumRevealed || {}), [btn.rk]: true },
                            }));
                          }}
                        >
                          {done ? `✓ ${btn.label}` : btn.label}
                        </button>
                      );
                    })}
                    <button
                      className="remote-action-btn"
                      style={{ padding: '4px 8px', fontSize: '11.5px', background: '#134232', borderColor: '#E2B857' }}
                      onClick={() => {
                        if (activeScene !== 'bottle-ranking') triggerSwitch('bottle-ranking');
                        updateRemoteBottle({ rankingView: 'podium', podiumRevealed: { r3: true, r2: true, r1: true } });
                      }}
                    >
                      ✨ 全揭曉
                    </button>
                    <button
                      className="remote-action-btn"
                      style={{ padding: '4px 8px', fontSize: '11.5px' }}
                      onClick={() => updateRemoteBottle({ rankingView: 'podium', podiumRevealed: { r3: false, r2: false, r1: false } })}
                    >
                      ↺ 回等待統計
                    </button>
                    <button
                      className="remote-action-btn"
                      style={{
                        padding: '4px 9px',
                        fontSize: '11.5px',
                        background: bottleState.rankingView === 'all' ? '#E60012' : '#1D2088',
                        borderColor: '#E2B857',
                      }}
                      onClick={() => {
                        if (activeScene !== 'bottle-ranking') triggerSwitch('bottle-ranking');
                        updateRemoteBottle((prev) => ({
                          rankingView: prev.rankingView === 'all' ? 'podium' : 'all',
                        }));
                      }}
                    >
                      {bottleState.rankingView === 'all' ? '🏆 回頒獎台' : '📋 全隊總榜'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div
            ref={registerPanelRef('photobooth')}
            className={`remote-panel-card ${activePanelKey === 'photobooth' ? 'is-active-panel' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>📸 聖誕拍拍印介紹・即時字卡設定</div>
                {renderActiveBadge('photobooth')}
              </div>
              <button
                className="remote-action-btn primary"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={() => {
                  post({ type: 'UPDATE_PHOTOBOOTH', config: photoboothCfg });
                  if (activeScene !== 'photobooth') triggerSwitch('photobooth');
                  else post({ type: 'REPLAY_ANIM' });
                }}
              >
                ↻ 重播連拍吐片動畫
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                className="remote-input"
                value={photoboothCfg.openTime}
                onChange={(e) => {
                  const next = { ...photoboothCfg, openTime: e.target.value };
                  setPhotoboothCfg(next);
                  post({ type: 'UPDATE_PHOTOBOOTH', config: next });
                }}
                placeholder="開放時間（例：13:00 – 18:00）"
              />
              <input
                className="remote-input"
                value={photoboothCfg.location}
                onChange={(e) => {
                  const next = { ...photoboothCfg, location: e.target.value };
                  setPhotoboothCfg(next);
                  post({ type: 'UPDATE_PHOTOBOOTH', config: next });
                }}
                placeholder="活動地點（例：3F 員工餐廳）"
              />
              <input
                className="remote-input"
                style={{ gridColumn: '1 / -1' }}
                value={photoboothCfg.tagline}
                onChange={(e) => {
                  const next = { ...photoboothCfg, tagline: e.target.value };
                  setPhotoboothCfg(next);
                  post({ type: 'UPDATE_PHOTOBOOTH', config: next });
                }}
                placeholder="活動邀請標語"
              />
            </div>
          </div>

          <div
            ref={registerPanelRef('speech')}
            className={`remote-panel-card ${activePanelKey === 'speech' ? 'is-active-panel' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>🎤 長官祝福字卡（鍵 6）・即時字卡設定</div>
                {renderActiveBadge('speech')}
              </div>
              <button
                className="remote-action-btn"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={() => {
                  post({ type: 'UPDATE_SPEECH', config: speechCfg });
                  post({ type: 'REPLAY_ANIM' });
                }}
              >
                ↻ 重播進場動畫
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input
                className="remote-input"
                value={speechCfg.speaker}
                onChange={(e) => {
                  const next = { ...speechCfg, speaker: e.target.value };
                  setSpeechCfg(next);
                  post({ type: 'UPDATE_SPEECH', config: next });
                }}
                placeholder="祝福長官姓名或主題（即時同步大螢幕）"
              />
              <input
                className="remote-input"
                value={speechCfg.subtitle}
                onChange={(e) => {
                  const next = { ...speechCfg, subtitle: e.target.value };
                  setSpeechCfg(next);
                  post({ type: 'UPDATE_SPEECH', config: next });
                }}
                placeholder="副標語"
              />
            </div>
          </div>

          {/* 通用頒獎時刻字卡（適用賓果連線、幸運卡抽獎與各項得主頒獎！） */}
          <div
            ref={registerPanelRef('award')}
            className={`remote-panel-card ${activePanelKey === 'award' ? 'is-active-panel' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>🏆 頒獎時刻（通用）・即時獎項字卡</div>
                {renderActiveBadge('award')}
              </div>
              <button
                className="remote-action-btn"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={() => {
                  post({ type: 'UPDATE_AWARD', config: awardCfg });
                  post({ type: 'REPLAY_ANIM' });
                }}
              >
                ↻ 重播進場動畫
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {[
                { label: '通用得主頒獎', badge: '幸運頒獎', awardName: '恭喜幸運得主・請上台領獎' },
                { label: '聖誕賓果連線', badge: '賓果大獎', awardName: '聖誕賓果連線得主・請上台領獎' },
                { label: '幸運祝福抽獎', badge: '幸運卡抽獎', awardName: '幸運卡中獎得主・請上台領獎' },
                { label: '神祕加碼大獎', badge: '特別加碼', awardName: '神祕尾牙大獎得主・請上台領獎' },
                { label: '推水瓶優勝', badge: '榮耀優勝', awardName: '推倒吧!水瓶君優勝・請上台領獎' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => {
                    const next = { ...awardCfg, badge: preset.badge, awardName: preset.awardName };
                    setAwardCfg(next);
                    post({ type: 'UPDATE_AWARD', config: next });
                  }}
                  style={{
                    background: awardCfg.awardName === preset.awardName ? '#E2B857' : '#1A1E38',
                    color: awardCfg.awardName === preset.awardName ? '#111542' : '#D4DAF5',
                    border: '1px solid #353D6E',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              className="remote-input"
              value={awardCfg.awardName}
              onChange={(e) => {
                const next = { ...awardCfg, awardName: e.target.value };
                setAwardCfg(next);
                post({ type: 'UPDATE_AWARD', config: next });
              }}
              placeholder="自訂頒獎項目名稱（即時同步大螢幕）"
            />
          </div>

          <div
            ref={registerPanelRef('break')}
            className={`remote-panel-card ${activePanelKey === 'break' ? 'is-active-panel' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '14px', fontWeight: 800 }}>⏱️ 中場休息倒數控制</div>
              {renderActiveBadge('break')}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {[5, 10, 15].map((m) => (
                <button
                  key={m}
                  className="remote-action-btn"
                  onClick={() => {
                    setCountdownMin(m);
                    post({ type: 'COUNTDOWN_CMD', action: 'set', seconds: m * 60 });
                  }}
                >
                  設為 {m} 分鐘
                </button>
              ))}
              <button
                className="remote-action-btn primary"
                onClick={() => post({ type: 'COUNTDOWN_CMD', action: 'start' })}
              >
                ▶ 開始倒數
              </button>
              <button
                className="remote-action-btn"
                onClick={() => post({ type: 'COUNTDOWN_CMD', action: 'pause' })}
              >
                ⏸ 暫停
              </button>
            </div>
            <input
              className="remote-input"
              value={breakCfg.subtitle}
              onChange={(e) => {
                const next = { ...breakCfg, subtitle: e.target.value };
                setBreakCfg(next);
                post({ type: 'UPDATE_BREAK', config: next });
              }}
              placeholder={`中場副標語（目前預設 ${countdownMin} 分鐘）`}
            />
          </div>

          <div
            ref={registerPanelRef('closing')}
            className={`remote-panel-card ${activePanelKey === 'closing' ? 'is-active-panel' : ''}`}
            style={{
              background: 'linear-gradient(155deg, rgba(19, 28, 76, 0.92) 0%, rgba(12, 16, 40, 0.96) 100%)',
              borderColor: 'rgba(247, 204, 126, 0.45)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#F7CC7E' }}>
                  🎬 散場祝福結尾（鍵 \）・電影謝幕跑馬燈
                </div>
                {renderActiveBadge('closing')}
              </div>
              <span style={{ fontSize: '11px', color: 'rgba(226, 236, 255, 0.8)' }}>
                已收錄全體 {CLOSING_STAFF_MEMBERS.length} 位工作人員名單
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                className="remote-action-btn primary"
                onClick={() => triggerSwitch('closing')}
              >
                🎬 切散場謝幕 (\)
              </button>
              <button
                className="remote-action-btn"
                onClick={() => {
                  const next = {
                    ...closingCfg,
                    paused: false,
                    replayKey: (closingCfg.replayKey || 0) + 1,
                  };
                  setClosingCfg(next);
                  post({ type: 'UPDATE_CLOSING', config: next });
                }}
              >
                ↺ 從頭重播跑馬燈
              </button>
              <button
                className="remote-action-btn blue"
                onClick={() => {
                  const next = {
                    ...closingCfg,
                    paused: false,
                    jumpToEndKey: (closingCfg.jumpToEndKey || 0) + 1,
                  };
                  setClosingCfg(next);
                  post({ type: 'UPDATE_CLOSING', config: next });
                }}
              >
                ⏭ 直接定格結尾 Logo
              </button>
              <button
                className="remote-action-btn"
                onClick={() => {
                  const next = { ...closingCfg, paused: !closingCfg.paused };
                  setClosingCfg(next);
                  post({ type: 'UPDATE_CLOSING', config: next });
                }}
              >
                {closingCfg.paused ? '▶ 繼續滾動' : '⏸ 暫停定格'}
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '12px', color: '#CBD5E1' }}>滾動速度：</span>
              {[
                { sec: 46, label: '慢速溫馨 (46秒)' },
                { sec: 32, label: '標準電影 (32秒)' },
                { sec: 22, label: '輕快節奏 (22秒)' },
              ].map((opt) => (
                <button
                  key={opt.sec}
                  className={`remote-action-btn ${closingCfg.durationSec === opt.sec ? 'blue' : ''}`}
                  style={{ padding: '6px 11px', fontSize: '12px' }}
                  onClick={() => {
                    const next = { ...closingCfg, durationSec: opt.sec, paused: false };
                    setClosingCfg(next);
                    post({ type: 'UPDATE_CLOSING', config: next });
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input
              className="remote-input"
              value={closingCfg.seeYouLine}
              onChange={(e) => {
                const next = { ...closingCfg, seeYouLine: e.target.value };
                setClosingCfg(next);
                post({ type: 'UPDATE_CLOSING', config: next });
              }}
              placeholder="壓軸結尾標語（例如：2026 AVer 耶誕快樂・我們尾牙見！）"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DirectorApp() {
  const isRemote =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mode') === 'remote';

  return isRemote ? <RemoteConsoleView /> : <StageView />;
}
