import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { PixelUiIcon, PixelCloseIcon } from './PixelOrnamentArt';
import { buildAuthorizedPlayerUrl } from '../config/accessGuard';

const PRODUCTION_PLAYER_URL = 'https://shiunhao.github.io/aver-christmas-bingo/player.html';

export default function QrCodeModal({ isOpen, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  // 在 localhost 開發時自動指向線上正式網址，方便同仁直接使用手機 4G/5G 掃描領卡
  const currentOriginUrl =
    typeof window !== 'undefined'
      ? new URL('./player.html', window.location.href).href
      : PRODUCTION_PLAYER_URL;

  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // 掃描 QR Code 進場後一律強制顯示門禁畫面，要求輸入現場 4 碼入場 PIN 碼（1216）才可領卡
  const targetUrl = buildAuthorizedPlayerUrl(isLocalhost ? PRODUCTION_PLAYER_URL : currentOriginUrl);

  // 100% 本機前端離線產生高解析度 QR Code (900px 適合直接下載列印海報)，絕不依賴外部免費 API
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 900,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#141414',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, targetUrl]);

  const handleDownloadPosterQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'AVer-2026-聖誕賓果專屬領卡QR.png';
    link.click();
  };

  if (!isOpen) return null;

  return (
    <div className="pixel-modal-backdrop" onClick={onClose}>
      <div
        className="pixel-modal-card qr-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pixel-modal-header">
          <div className="pixel-modal-title">
            <PixelUiIcon name="phone" className="modal-title-pixel-icon" />
            <span>掃描專屬 QR Code 領取賓果卡</span>
          </div>
          <button className="pixel-close-btn" onClick={onClose} title="關閉 (ESC)">
            <PixelCloseIcon className="modal-close-pixel-svg" color="#fff6e8" />
            <span>關閉</span>
          </button>
        </div>

        <div className="qr-modal-body">
          <div className="qr-code-frame">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt="掃描進入玩家賓果卡"
                className="qr-code-img"
              />
            )}
            <div className="qr-scan-caption">請使用手機相機或 LINE 掃描，並輸入現場 4 碼入場 PIN 碼領取賓果卡</div>
          </div>
          {qrDataUrl && (
            <button
              type="button"
              className="qr-download-btn"
              onClick={handleDownloadPosterQr}
              title="下載高解析度 QR Code 圖片供張貼海報或簡報使用"
            >
              ⬇ 下載海報用高解析 QR Code（PNG）
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
