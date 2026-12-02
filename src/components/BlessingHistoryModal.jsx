import React from 'react';
import { buildWinnersCsv, downloadTextFile } from '../utils/blessingData';
import { soundEngine } from '../utils/soundEngine';
import { PixelUiIcon, PixelCloseIcon } from './PixelOrnamentArt';

export default function BlessingHistoryModal({
  isOpen,
  onClose,
  winners,
  totalCards,
  activeHistoryIndex,
  onSelectWinnerToDisplay,
  onPutBackWinner
}) {
  if (!isOpen) return null;

  const handleExportCsv = () => {
    soundEngine.playClick();
    const csv = buildWinnersCsv(winners);
    downloadTextFile(`AVer聖誕祝福中獎名單_${winners.length}位.csv`, csv);
  };

  return (
    <div className="blessing-modal-backdrop" onClick={onClose}>
      <div className="blessing-modal-card history-blessing-modal" onClick={(e) => e.stopPropagation()}>
        <div className="blessing-modal-header">
          <div className="blessing-modal-title">
            <PixelUiIcon name="party" className="blessing-modal-icon" />
            <span>幸運中獎同仁紀錄（已抽出 {winners.length} / {totalCards}）</span>
          </div>
          <button
            type="button"
            className="blessing-close-btn"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="關閉視窗"
          >
            <PixelCloseIcon className="blessing-close-svg" />
          </button>
        </div>

        <div className="history-toolbar">
          <span className="history-hint">
            點擊任一筆「投影顯示」可立即在左側卡片重新展示該同仁的完整聖誕祝福
          </span>
          <div className="history-export-group">
            <button
              type="button"
              className="snow-btn is-gold"
              disabled={winners.length === 0}
              onClick={handleExportCsv}
            >
              ⬇️ 匯出 Excel CSV
            </button>
          </div>
        </div>

        <div className="blessing-modal-body">
          {winners.length === 0 ? (
            <div className="empty-list-hint">
              目前尚未抽出任何幸運同仁，快點擊主畫面「開始抽獎」抽出第 1 位得主吧！
            </div>
          ) : (
            <div className="winners-list">
              {[...winners].reverse().map((w, revIdx) => {
                const realIndex = winners.length - 1 - revIdx;
                const orderNo = realIndex + 1;
                const isViewing = activeHistoryIndex === realIndex;
                return (
                  <div
                    key={`${w.id}-${realIndex}`}
                    className={`winner-row ${isViewing ? 'is-viewing' : ''}`}
                  >
                    <div className="winner-rank-badge">第 {orderNo} 位</div>
                    <div className="winner-info-col">
                      <div className="winner-head-line">
                        <strong className="winner-name">{w.name}</strong>
                        <span className="winner-dept">{w.department}</span>
                        {w.drawnAt && <span className="winner-time">{w.drawnAt}</span>}
                      </div>
                      <div className="winner-msg-text">{w.message}</div>
                    </div>
                    <div className="winner-ops-col">
                      <button
                        type="button"
                        className="mini-op-btn is-accent"
                        onClick={() => {
                          soundEngine.playClick();
                          onSelectWinnerToDisplay(realIndex);
                          onClose();
                        }}
                      >
                        📺 投影顯示
                      </button>
                      <button
                        type="button"
                        className="mini-op-btn is-danger"
                        title="若該同仁不在現場需補抽，可將此紀錄移除並放回抽獎箱"
                        onClick={() => {
                          soundEngine.playClick();
                          onPutBackWinner(realIndex);
                        }}
                      >
                        放回重抽
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
