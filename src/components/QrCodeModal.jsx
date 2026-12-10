import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { PixelUiIcon, PixelCloseIcon } from './PixelOrnamentArt';
import { buildAuthorizedPlayerUrl } from '../config/accessGuard';

const PRODUCTION_PLAYER_URL = 'https://shiunhao.github.io/aver-christmas-bingo/player.html';

export default function QrCodeModal({ isOpen, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // 每次重開彈窗一律預設回到正常線上領卡 QR Code，緊急救場時再手動切換離線備援碼
  useEffect(() => {
    if (!isOpen) {
      setIsOfflineMode(false);
    }
  }, [isOpen]);

  // 在 localhost 開發時自動指向線上正式網址，方便同仁直接使用手機 4G/5G 掃描領卡
  const currentOriginUrl =
    typeof window !== 'undefined'
      ? new URL('./player.html', window.location.href).href
      : PRODUCTION_PLAYER_URL;

  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // 一般模式嚴格強制現場 4 碼入場 PIN（1216）；緊急離線備援模式則帶 ?offline=1 免連網 0ms 秒開本機卡
  const onlineTargetUrl = buildAuthorizedPlayerUrl(isLocalhost ? PRODUCTION_PLAYER_URL : currentOriginUrl);
  const targetUrl = (() => {
    if (!isOfflineMode) return onlineTargetUrl;
    try {
      const u = new URL(onlineTargetUrl);
      u.searchParams.set('offline', '1');
      return u.href;
    } catch {
      return `${onlineTargetUrl}${onlineTargetUrl.includes('?') ? '&' : '?'}offline=1`;
    }
  })();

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
    link.download = isOfflineMode
      ? 'AVer-2026-聖誕賓果緊急離線備援QR.png'
      : 'AVer-2026-聖誕賓果專屬領卡QR.png';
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
            <PixelUiIcon name={isOfflineMode ? 'warn' : 'phone'} className="modal-title-pixel-icon" />
            <span>
              {isOfflineMode ? '緊急離線備援碼（百人即掃即玩）' : '掃描專屬 QR Code 領取賓果卡'}
            </span>
          </div>
          <button className="pixel-close-btn" onClick={onClose} title="關閉 (ESC)">
            <PixelCloseIcon className="modal-close-pixel-svg" color="#fff6e8" />
            <span>關閉</span>
          </button>
        </div>

        <div className="qr-modal-body">
          <div className={`qr-code-frame ${isOfflineMode ? 'is-offline-mode' : ''}`}>
            {isOfflineMode && (
              <div className="qr-offline-banner">
                <PixelUiIcon name="warn" className="modal-inline-pixel-icon" />
                <span>離線備援 (?offline=1)・0 雲端・秒開 B-XXXX 備援卡</span>
              </div>
            )}
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={isOfflineMode ? '緊急離線備援賓果卡 QR Code' : '掃描進入玩家賓果卡'}
                className="qr-code-img"
              />
            )}
            <div className="qr-scan-caption">
              {isOfflineMode
                ? '免輸入 PIN・不連線 Firebase，於手機本機即時產生 B-XXXX 備援卡（重整不掉進度）'
                : '請使用手機相機或 LINE 掃描，並輸入現場 4 碼入場 PIN 碼領取賓果卡'}
            </div>
          </div>

          <div className="qr-modal-actions-row">
            {qrDataUrl && (
              <button
                type="button"
                className="qr-download-btn"
                onClick={handleDownloadPosterQr}
                title="下載高解析度 QR Code 圖片供張貼海報或簡報使用"
              >
                {isOfflineMode
                  ? '⬇ 下載緊急備援 QR Code（PNG）'
                  : '⬇ 下載海報用高解析 QR Code（PNG）'}
              </button>
            )}
            <button
              type="button"
              className={`qr-offline-switch-btn ${isOfflineMode ? 'is-active' : ''}`}
              onClick={() => setIsOfflineMode((prev) => !prev)}
              title="遇現場網路壅塞或卡片異常時，可一鍵切換百人緊急離線備援碼救場"
            >
              {isOfflineMode ? '↩ 返回線上標準領卡碼' : '▸ 切換緊急離線備援碼'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
