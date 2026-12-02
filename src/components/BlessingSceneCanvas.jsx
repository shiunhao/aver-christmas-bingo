import React, { useEffect, useRef } from 'react';

/**
 * 1024x576 聖誕祝福抽獎 — V3 16-bit 像素級動態場景引擎
 * 精準對齊 V3 構圖座標：
 * 1. 雪景天空多層景深緩慢飄雪（自動避讓左側祝福卡片內部文字區，確保投影閱讀 100% 清晰）
 * 2. 拉近放大的左右兩座 16-bit 原木小木屋暖黃窗光呼吸 + 雙煙囪冉冉像素白煙
 * 3. 卡片四周小星星、麋鹿魯道夫紅鼻子呼吸紅光
 * 4. AVer PTZ 攝影機鏡頭星芒 + 開獎瞬間快門閃光 + 底部電光藍狀態燈呼吸
 * 5. 防撞安全走廊像素對話泡泡（100% 遠離右側按鈕與左側卡片，絕不遮擋任何文字！）
 */

const CARD_STARS = [
  { x: 147, y: 162, phase: 0.0 },
  { x: 96, y: 292, phase: 1.4 },
  { x: 96, y: 440, phase: 2.7 },
  { x: 416, y: 292, phase: 0.9 },
  { x: 374, y: 520, phase: 2.1 }
];

// 16-bit 像素大雪花晶片點陣圖譜（11x11 精美六角對稱像素雪晶 + 7x7 小雪晶）
const PIXEL_CRYSTAL_LG = [
  '.....#.....',
  '...#.#.#...',
  '....###....',
  '.#...#...#.',
  '..#..#..#..',
  '###########',
  '..#..#..#..',
  '.#...#...#.',
  '....###....',
  '...#.#.#...',
  '.....#.....'
];

const PIXEL_CRYSTAL_SM = [
  '...#...',
  '.#.#.#.',
  '..###..',
  '#######',
  '..###..',
  '.#.#.#.',
  '...#...'
];

const IDLE_BUBBLES = [
  { anchor: 'santa', text: '🎅 Ho Ho Ho~ 滿滿祝福在這喔！' },
  { anchor: 'reindeer', text: '🦌 下一個會抽到誰的卡片呢？' },
  { anchor: 'camera', text: '📸 AVer 鏡頭已鎖定幸運同仁！' },
  { anchor: 'reindeer', text: '✨ 大家寫的聖誕祝福好溫暖～' },
  { anchor: 'santa', text: '🎁 按空白鍵就能快速抽獎喔！' },
  { anchor: 'camera', text: '🎄 祝 AVer 夥伴們聖誕快樂！' }
];

// 經過防撞驗證的泡泡定位點（按鈕位於 x=596..898, y=225..296，角色頂緣 y=341，以下座標 100% 避開按鈕與卡片！）
const BUBBLE_ANCHORS = {
  santa: { x: 382, y: 62, align: 'left' },
  reindeer: { x: 586, y: 334, align: 'center' },
  camera: { x: 874, y: 336, align: 'center' },
  cabin: { x: 520, y: 356, align: 'center' }
};

export default function BlessingSceneCanvas({
  isRolling,
  justRevealed,
  revealSeq,
  customEmote
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    isRolling: false,
    justRevealed: false,
    flashUntil: 0,
    sparkleBoostUntil: 0,
    activeBubble: null
  });

  useEffect(() => {
    stateRef.current.isRolling = isRolling;
    // 抽獎翻卡過程清空舊泡泡，將視覺焦點 100% 集中在左側洗牌翻卡動畫
    if (isRolling) {
      stateRef.current.activeBubble = null;
    }
  }, [isRolling]);

  useEffect(() => {
    if (justRevealed) {
      const now = performance.now();
      stateRef.current.justRevealed = true;
      stateRef.current.flashUntil = now + 760;
      stateRef.current.sparkleBoostUntil = now + 2600;
      const timer = setTimeout(() => {
        stateRef.current.justRevealed = false;
      }, 2600);
      return () => clearTimeout(timer);
    }
  }, [justRevealed, revealSeq]);

  useEffect(() => {
    if (customEmote) {
      stateRef.current.activeBubble = {
        ...customEmote,
        born: performance.now(),
        duration: 3000
      };
    }
  }, [customEmote]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const W = 1024;
    const H = 576;

    // 初始化多層次 16-bit 像素細雪粒子
    const flakes = Array.from({ length: 78 }, (_, i) => {
      const layer = i % 3;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        r: layer === 0 ? 2 : layer === 1 ? 3 : 4,
        speedY:
          layer === 0
            ? 0.24 + Math.random() * 0.2
            : layer === 1
              ? 0.46 + Math.random() * 0.32
              : 0.76 + Math.random() * 0.4,
        drift: (Math.random() - 0.5) * 0.28,
        wobblePhase: Math.random() * Math.PI * 2,
        alpha: layer === 0 ? 0.42 : layer === 1 ? 0.66 : 0.86
      };
    });

    // 初始化 11 顆真正會緩慢飄落＋左右搖擺＋微閃的 16-bit 像素大／小雪花晶片！
    const crystals = Array.from({ length: 11 }, (_, i) => {
      const isLarge = i % 2 === 0;
      // 初始均勻散佈在天空各處，畫面一打開就自然美麗
      return {
        x: ((i * 97 + 42) % (W - 40)) + 20,
        y: ((i * 53 + 28) % (H - 80)) + 16,
        isLarge,
        cell: isLarge ? 2 : 2,
        speedY: isLarge ? 0.28 + (i % 3) * 0.08 : 0.38 + (i % 3) * 0.1,
        swayAmp: isLarge ? 0.32 : 0.24,
        swayFreq: 0.7 + (i % 4) * 0.22,
        phase: i * 1.13,
        baseAlpha: isLarge ? 0.82 : 0.72
      };
    });

    const drawPixelCrystal = (cx, cy, pattern, cell, alpha) => {
      if (alpha <= 0.03) return;
      const rows = pattern.length;
      const cols = pattern[0].length;
      const startX = Math.round(cx - (cols * cell) / 2);
      const startY = Math.round(cy - (rows * cell) / 2);

      // 柔和淡藍白外微光
      ctx.save();
      ctx.globalAlpha = alpha * 0.28;
      ctx.fillStyle = '#c8dcff';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (pattern[r][c] === '#') {
            ctx.fillRect(startX + c * cell - 1, startY + r * cell - 1, cell + 2, cell + 2);
          }
        }
      }

      // 銳利 16-bit 純白雪晶像素本體
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (pattern[r][c] === '#') {
            ctx.fillRect(startX + c * cell, startY + r * cell, cell, cell);
          }
        }
      }
      ctx.restore();
    };

    // 左右兩座像素小木屋的煙囪炊煙粒子
    const smokePuffs = [];
    let lastSmokeSpawn = 0;
    let nextAutoBubbleAt = performance.now() + 9000;
    let bubbleIdx = 0;
    let rafId = 0;

    // 繪製 4 向像素星芒
    const drawPixelStar = (cx, cy, size, color, alpha) => {
      if (alpha <= 0.02 || size <= 0.5) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.fillStyle = color;
      const s = Math.round(size);
      const px = Math.round(cx);
      const py = Math.round(cy);
      ctx.fillRect(px - s, py - 1, s * 2 + 1, 2);
      ctx.fillRect(px - 1, py - s, 2, s * 2 + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 1, py - 1, 2, 2);
      ctx.restore();
    };

    // 繪製 16-bit 像素風對話泡泡（附自動邊界防撞保護，絕不超出畫面或蓋到右側按鈕！）
    const drawPixelBubble = (anchorKey, text, alpha) => {
      const pos = BUBBLE_ANCHORS[anchorKey] || BUBBLE_ANCHORS.reindeer;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.font = 'bold 14px "Cubic 11", "Noto Sans TC", monospace';
      const metrics = ctx.measureText(text);
      const padX = 12;
      const bw = Math.ceil(metrics.width) + padX * 2;
      const bh = 30;

      // 安全水平定位（右側泡泡嚴格限定在左側卡片右緣 x=458 之外）
      const minX = anchorKey === 'santa' ? 14 : 458;
      let bx = Math.round(pos.x - bw / 2);
      bx = Math.max(minX, Math.min(W - bw - 14, bx));

      // 安全垂直定位（reindeer / camera / cabin 泡泡強制低於按鈕底緣 y=300！）
      let by = Math.round(pos.y - bh);
      if (anchorKey !== 'santa') {
        by = Math.max(304, by);
      } else {
        by = Math.max(12, by);
      }

      // 外陰影
      ctx.fillStyle = 'rgba(18, 22, 64, 0.48)';
      ctx.fillRect(bx + 3, by + 3, bw, bh);

      // 黑色像素外框
      ctx.fillStyle = '#19204d';
      ctx.fillRect(bx - 2, by, bw + 4, bh);
      ctx.fillRect(bx, by - 2, bw, bh + 4);

      // 奶油米白底
      ctx.fillStyle = '#fff9ec';
      ctx.fillRect(bx, by, bw, bh);

      // 內頂像素高光線
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 2, by + 2, bw - 4, 2);

      // 下方像素小尾巴（指向角色方向）
      const tailTargetX =
        anchorKey === 'reindeer' ? 632 : anchorKey === 'camera' ? 842 : Math.round(pos.x);
      const tailX = Math.max(bx + 14, Math.min(bx + bw - 18, tailTargetX));
      ctx.fillStyle = '#19204d';
      ctx.fillRect(tailX - 4, by + bh, 10, 4);
      ctx.fillRect(tailX - 2, by + bh + 4, 6, 4);
      ctx.fillStyle = '#fff9ec';
      ctx.fillRect(tailX - 2, by + bh - 1, 6, 5);
      ctx.fillRect(tailX, by + bh + 3, 2, 3);

      // 文字
      ctx.fillStyle = '#183d20';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(text, bx + padX, by + bh / 2 + 1);
      ctx.restore();
    };

    const render = (now) => {
      ctx.clearRect(0, 0, W, H);
      const t = now * 0.001;
      const { isRolling: rolling, flashUntil, sparkleBoostUntil } = stateRef.current;
      const isBoosted = now < sparkleBoostUntil;

      // 1. 拉近放大的左右兩座 16-bit 原木小木屋暖黃窗光呼吸
      const cabinGlow = 0.2 + 0.11 * Math.sin(t * 2.1);
      const drawWarmGlow = (cx, cy, radius) => {
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
        grad.addColorStop(0, `rgba(255, 224, 118, ${cabinGlow})`);
        grad.addColorStop(1, 'rgba(255, 204, 80, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      };
      // 左側小木屋窗戶 (x=518, y=421)
      drawWarmGlow(518, 421, 34);
      // 右側大原木小木屋：閣樓窗 (x=858, y=370) + 一樓右窗 (x=946, y=414)
      drawWarmGlow(858, 370, 24);
      drawWarmGlow(946, 414, 34);

      // 2. 兩座小木屋煙囪緩緩飄升的 16-bit 像素方塊白煙
      if (now - lastSmokeSpawn > 580) {
        lastSmokeSpawn = now;
        const fromLeft = Math.random() > 0.55;
        smokePuffs.push({
          x: fromLeft ? 535 : 922,
          y: fromLeft ? 360 : 302,
          vx: fromLeft ? 0.2 + Math.random() * 0.14 : 0.28 + Math.random() * 0.16,
          vy: -0.32 - Math.random() * 0.14,
          size: fromLeft ? 4 : 6,
          born: now,
          life: 3000 + Math.random() * 1100
        });
      }

      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const p = smokePuffs[i];
        const age = (now - p.born) / p.life;
        if (age >= 1) {
          smokePuffs.splice(i, 1);
          continue;
        }
        p.x += p.vx + Math.sin(t * 2.2 + i) * 0.06;
        p.y += p.vy;
        // 像素格對齊 (3px 網格) 讓炊煙完全呈現復古點陣味
        const sz = Math.max(3, Math.round((p.size + age * 7) / 3) * 3);
        const gx = Math.round((p.x - sz / 2) / 3) * 3;
        const gy = Math.round((p.y - sz / 2) / 3) * 3;
        ctx.fillStyle = `rgba(235, 242, 255, ${(1 - age) * 0.32})`;
        ctx.fillRect(gx, gy, sz, sz);
      }

      // 3. 飄雪粒子（避開左側白色卡片區域 x=64..448, y=108..576，讓卡片文字永遠清晰！）
      const snowBoost = rolling ? 1.5 : 1.0;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * snowBoost;
        f.x += f.drift + Math.sin(t * 0.9 + f.wobblePhase) * 0.25;
        if (f.y > H + 6) {
          f.y = -6;
          f.x = Math.random() * W;
        }
        if (f.x < -6) f.x = W + 6;
        if (f.x > W + 6) f.x = -6;

        if (f.x > 64 && f.x < 448 && f.y > 108) continue;

        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        const px = Math.round(f.x);
        const py = Math.round(f.y);
        const sz = f.r;
        ctx.fillRect(px, py, sz, sz);
      }

      // 4. 動態緩慢飄落的 16-bit 像素雪花晶片（全天空自然降落＋微擺盪＋微閃爍，避開左側卡片文字區！）
      for (let i = 0; i < crystals.length; i++) {
        const cr = crystals[i];
        cr.y += cr.speedY * snowBoost;
        cr.x += Math.sin(t * cr.swayFreq + cr.phase) * cr.swayAmp;
        if (cr.y > H + 18) {
          cr.y = -18;
          cr.x = Math.random() * (W - 40) + 20;
        }
        if (cr.x < -16) cr.x = W + 16;
        if (cr.x > W + 16) cr.x = -16;

        // 避讓左側祝福卡片本體（包含左右邊框外擴 10px），確保雪晶不遮擋卡片閱讀
        if (cr.x > 54 && cr.x < 458 && cr.y > 98) continue;

        const twinkle = 0.78 + 0.22 * Math.sin(t * 2.2 + cr.phase);
        drawPixelCrystal(
          cr.x,
          cr.y,
          cr.isLarge ? PIXEL_CRYSTAL_LG : PIXEL_CRYSTAL_SM,
          cr.cell,
          cr.baseAlpha * twinkle
        );
      }

      // 5. 卡片邊框小星星閃爍（抽卡與開獎時加速閃耀）
      CARD_STARS.forEach((s) => {
        const speed = rolling ? 9.0 : isBoosted ? 6.8 : 2.6;
        const pulse = 0.5 + 0.5 * Math.sin(t * speed + s.phase);
        if (pulse > 0.45 || isBoosted) {
          const sz = isBoosted ? 5 + pulse * 5 : 3 + pulse * 4;
          drawPixelStar(s.x, s.y, sz, '#ffe761', isBoosted ? 0.92 : (pulse - 0.4) * 1.4);
        }
      });

      // 6. V3 新位置：麋鹿魯道夫紅鼻子溫暖呼吸光暈 (中心 x=691, y=464)
      const noseSpeed = rolling ? 10 : isBoosted ? 7 : 2.5;
      const noseAlpha =
        0.16 + (rolling || isBoosted ? 0.24 : 0.12) * (0.5 + 0.5 * Math.sin(t * noseSpeed));
      const noseR = rolling || isBoosted ? 28 : 19;
      const noseGrad = ctx.createRadialGradient(691, 464, 2, 691, 464, noseR);
      noseGrad.addColorStop(0, `rgba(255, 70, 70, ${noseAlpha})`);
      noseGrad.addColorStop(1, 'rgba(255, 40, 40, 0)');
      ctx.fillStyle = noseGrad;
      ctx.beginPath();
      ctx.arc(691, 464, noseR, 0, Math.PI * 2);
      ctx.fill();

      // 7. V3 新位置：AVer PTZ 攝影機底部電光藍狀態燈呼吸 (中心 x=884, y=553)
      const ledPulse = 0.45 + 0.55 * Math.sin(t * (rolling ? 14 : 3.2));
      const ledGrad = ctx.createRadialGradient(884, 553, 2, 884, 553, 20);
      ledGrad.addColorStop(0, `rgba(56, 189, 255, ${0.46 * ledPulse})`);
      ledGrad.addColorStop(1, 'rgba(56, 189, 255, 0)');
      ctx.fillStyle = ledGrad;
      ctx.beginPath();
      ctx.arc(884, 553, 20, 0, Math.PI * 2);
      ctx.fill();

      // 8. V3 新位置：AVer PTZ 攝影機鏡頭星芒 (中心 x=820, y=444) + 開獎瞬間快門閃光
      const lensPulse = 0.5 + 0.5 * Math.sin(t * (rolling ? 9 : 2.8));
      drawPixelStar(820, 444, 5 + lensPulse * 5, '#fff4b0', 0.45 + lensPulse * 0.45);

      if (now < flashUntil) {
        const remain = (flashUntil - now) / 760;
        const flashRadius = 32 + (1 - remain) * 135;
        const flashGrad = ctx.createRadialGradient(820, 444, 2, 820, 444, flashRadius);
        flashGrad.addColorStop(0, `rgba(255, 255, 240, ${remain * 0.95})`);
        flashGrad.addColorStop(0.35, `rgba(255, 242, 168, ${remain * 0.55})`);
        flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(820, 444, flashRadius, 0, Math.PI * 2);
        ctx.fill();
        drawPixelStar(820, 444, Math.round(12 + remain * 26), '#ffffff', remain);
      }

      // 9. 開獎定格瞬間：左側祝福卡片周圍閃耀金星
      if (isBoosted) {
        const boostRemain = Math.min(1, (sparkleBoostUntil - now) / 1400);
        const burstStars = [
          { x: 118, y: 88, p: 0 },
          { x: 342, y: 74, p: 1.2 },
          { x: 454, y: 154, p: 2.3 },
          { x: 460, y: 392, p: 0.7 },
          { x: 52, y: 170, p: 1.9 },
          { x: 50, y: 468, p: 2.8 }
        ];
        burstStars.forEach((bs) => {
          const bPulse = 0.5 + 0.5 * Math.sin(t * 9 + bs.p);
          drawPixelStar(bs.x, bs.y, 4 + bPulse * 6, '#ffe978', boostRemain * (0.4 + bPulse * 0.6));
        });
      }

      // 10. 角色安全防撞對話泡泡（抽卡中絕不跳出干擾！）
      if (!rolling && !stateRef.current.activeBubble && now > nextAutoBubbleAt) {
        const nextItem = IDLE_BUBBLES[bubbleIdx % IDLE_BUBBLES.length];
        bubbleIdx += 1;
        stateRef.current.activeBubble = {
          ...nextItem,
          born: now,
          duration: 3400
        };
        nextAutoBubbleAt = now + 15000 + Math.random() * 8000;
      }

      const activeBubble = stateRef.current.activeBubble;
      if (activeBubble && !rolling) {
        const elapsed = now - activeBubble.born;
        if (elapsed >= activeBubble.duration) {
          stateRef.current.activeBubble = null;
        } else {
          const fadeIn = Math.min(1, elapsed / 220);
          const fadeOut = Math.min(1, (activeBubble.duration - elapsed) / 360);
          drawPixelBubble(activeBubble.anchor, activeBubble.text, Math.min(fadeIn, fadeOut));
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={1024}
      height={576}
      className="blessing-scene-canvas"
      aria-hidden="true"
    />
  );
}
