import React, { useEffect, useRef } from 'react';

/**
 * Antigravity 風格高解析 Retina 細塵微光飄雪背景畫布
 * - 支援 devicePixelRatio 清晰不模糊，響應式自動適配任何手機／平板尺寸
 * - 以稀疏錯落的細膩微白雪塵（0.8 ~ 2.2px）伴隨輕微自然微風垂直緩降
 * - 純背景氛圍層 (pointer-events: none)，低耗電且不干擾賓果格閱讀與觸控
 */
export default function PlayerSnowCanvas({ lineCount = 0 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // 依螢幕面積配置恰到好處的稀疏細塵微光雪粒（3 層景深：遠微塵 / 中柔點 / 少量近微光）
    const totalCount = Math.min(95, Math.max(58, Math.round((width * height) / 5600)));
    const flakes = Array.from({ length: totalCount }, (_, i) => {
      const layer = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0; // 0: 遠細塵, 1: 中雪點, 2: 近柔光點
      return {
        layer,
        x: Math.random() * width,
        y: Math.random() * height,
        r:
          layer === 0
            ? 0.7 + Math.random() * 0.65
            : layer === 1
              ? 1.15 + Math.random() * 0.75
              : 1.7 + Math.random() * 0.75,
        vy:
          layer === 0
            ? 0.14 + Math.random() * 0.16
            : layer === 1
              ? 0.24 + Math.random() * 0.22
              : 0.36 + Math.random() * 0.26,
        vx: (Math.random() - 0.5) * (layer === 2 ? 0.16 : 0.09),
        swayAmp: layer === 0 ? 0.08 : layer === 1 ? 0.18 : 0.28,
        swayFreq: 0.45 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        baseAlpha:
          layer === 0
            ? 0.24 + Math.random() * 0.28
            : layer === 1
              ? 0.44 + Math.random() * 0.34
              : 0.58 + Math.random() * 0.32,
        twinkleFreq: 0.8 + Math.random() * 1.4
      };
    });

    let rafId;
    const startTime = performance.now();

    const render = (now) => {
      const t = (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // 完成連線時讓雪光略增一絲絲靈動微亮
      const boost = lineCount > 0 ? 1.12 : 1.0;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.y += f.vy;
        f.x += f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x < -6) f.x = width + 6;
        if (f.x > width + 6) f.x = -6;

        const twinkle = 0.78 + 0.22 * Math.sin(t * f.twinkleFreq + f.phase);
        const alpha = Math.min(0.95, f.baseAlpha * twinkle * boost);

        if (f.layer === 2) {
          // 近景柔和微光點（Antigravity 同款柔焦感）
          const glowR = f.r * 2.7;
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, glowR);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(225, 240, 255, ${(alpha * 0.45).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(210, 232, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 遠／中景極細微白雪塵
          ctx.fillStyle = `rgba(244, 249, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [lineCount]);

  return <canvas ref={canvasRef} className="player-snow-canvas" aria-hidden="true" />;
}
