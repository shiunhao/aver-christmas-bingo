import React, { useState, useRef } from 'react';
import {
  DEMO_BLESSING_CARDS,
  parseBlessingContent,
  readFileWithSmartEncoding,
  buildCardsCsv,
  downloadTextFile,
  createCardId
} from '../utils/blessingData';
import { soundEngine } from '../utils/soundEngine';
import { PixelUiIcon, PixelCloseIcon } from './PixelOrnamentArt';

export default function BlessingRosterModal({
  isOpen,
  initialTab = 'import',
  onClose,
  cards,
  drawnIds,
  isDemoMode,
  allowRepeat,
  onReplaceCards,
  onAppendCards,
  onUpdateCard,
  onDeleteCard,
  onAddSingleCard,
  onResetToDemo
}) {
  const [activeTab, setActiveTab] = useState(initialTab); // 'import' | 'list'
  const [importMode, setImportMode] = useState('replace'); // 'replace' | 'append'
  const [pasteText, setPasteText] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'ok' | 'err', text: string }
  const [isDragging, setIsDragging] = useState(false);

  // 名單檢視與編輯狀態
  const [searchQuery, setSearchQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newMsg, setNewMsg] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ name: '', department: '', message: '' });

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const drawnSet = new Set(drawnIds);
  const remainingCount = allowRepeat
    ? cards.length
    : cards.filter((c) => !drawnSet.has(c.id)).length;

  const applyImportedCards = (imported, sourceLabel) => {
    soundEngine.playDrawReveal();
    if (importMode === 'replace') {
      onReplaceCards(imported);
      setFeedback({
        type: 'ok',
        text: `已成功從${sourceLabel}匯入 ${imported.length} 份同仁祝福卡片（已切換為正式名單並重置抽獎進度）！`
      });
    } else {
      onAppendCards(imported);
      setFeedback({
        type: 'ok',
        text: `已成功從${sourceLabel}追加 ${imported.length} 份同仁祝福卡片！`
      });
    }
    setPasteText('');
  };

  const handleFilePicked = async (file) => {
    if (!file) return;
    setFeedback(null);
    try {
      const content = await readFileWithSmartEncoding(file);
      const { cards: parsed, error } = parseBlessingContent(content);
      if (error) {
        setFeedback({ type: 'err', text: error });
        return;
      }
      applyImportedCards(parsed, `「${file.name}」`);
    } catch {
      setFeedback({ type: 'err', text: '讀取檔案時發生錯誤，請確認檔案未受損或改用複製貼上匯入。' });
    }
  };

  const handlePasteImport = () => {
    soundEngine.playClick();
    setFeedback(null);
    const { cards: parsed, error } = parseBlessingContent(pasteText);
    if (error) {
      setFeedback({ type: 'err', text: error });
      return;
    }
    applyImportedCards(parsed, '貼上文字');
  };

  const handleDownloadTemplate = () => {
    soundEngine.playClick();
    const csv = buildCardsCsv(DEMO_BLESSING_CARDS.slice(0, 3));
    downloadTextFile('AVer聖誕祝福卡片名單範本.csv', csv);
    setFeedback({
      type: 'ok',
      text: '已下載「AVer聖誕祝福卡片名單範本.csv」，用 Excel 填寫完成後直接拖進上方匯入即可！'
    });
  };

  const handleExportCurrentCsv = () => {
    soundEngine.playClick();
    const csv = buildCardsCsv(cards);
    downloadTextFile(`AVer聖誕祝福名單備份_${cards.length}份.csv`, csv);
  };

  const handleAddOne = (e) => {
    e.preventDefault();
    const n = newName.trim();
    const d = newDept.trim();
    const m = newMsg.trim();
    if (!n || !m) {
      setFeedback({ type: 'err', text: '請至少填寫「姓名」與「聖誕祝福」內容喔！' });
      return;
    }
    soundEngine.playClick();
    onAddSingleCard({
      id: createCardId('manual'),
      name: n,
      department: d || 'AVer 夥伴',
      message: m
    });
    setNewName('');
    setNewDept('');
    setNewMsg('');
    setFeedback({ type: 'ok', text: `已新增「${n}」的聖誕祝福卡片！` });
  };

  const startEdit = (card) => {
    soundEngine.playClick();
    setEditingId(card.id);
    setEditDraft({
      name: card.name,
      department: card.department,
      message: card.message
    });
  };

  const saveEdit = () => {
    if (!editDraft.name.trim() || !editDraft.message.trim()) return;
    soundEngine.playClick();
    onUpdateCard(editingId, {
      name: editDraft.name.trim(),
      department: editDraft.department.trim() || 'AVer 夥伴',
      message: editDraft.message.trim()
    });
    setEditingId(null);
  };

  const filteredCards = cards.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.department.toLowerCase().includes(q) ||
      c.message.toLowerCase().includes(q)
    );
  });

  return (
    <div className="blessing-modal-backdrop" onClick={onClose}>
      <div className="blessing-modal-card roster-modal" onClick={(e) => e.stopPropagation()}>
        {/* 頂部標題列 */}
        <div className="blessing-modal-header">
          <div className="blessing-modal-title">
            <PixelUiIcon name="gift" className="blessing-modal-icon" />
            <span>員工祝福卡片名單管理</span>
            <span className={`mode-chip ${isDemoMode ? 'is-demo' : 'is-live'}`}>
              {isDemoMode ? '示範資料模式' : '正式活動名單'}
            </span>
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

        {/* 摘要列 + 分頁切換 */}
        <div className="roster-topbar">
          <div className="roster-tabs">
            <button
              type="button"
              className={`roster-tab-btn ${activeTab === 'import' ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setActiveTab('import');
                setFeedback(null);
              }}
            >
              📂 匯入檔案 / Excel 貼上
            </button>
            <button
              type="button"
              className={`roster-tab-btn ${activeTab === 'list' ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setActiveTab('list');
                setFeedback(null);
              }}
            >
              📋 卡片清單與補登 ({cards.length})
            </button>
          </div>

          <div className="roster-summary-badges">
            <span className="summary-pill">總份數：{cards.length}</span>
            <span className="summary-pill is-accent">待抽：{remainingCount}</span>
          </div>
        </div>

        {/* 操作提示訊息條 */}
        {feedback && (
          <div className={`roster-feedback ${feedback.type === 'err' ? 'is-err' : 'is-ok'}`}>
            {feedback.type === 'err' ? '⚠️ ' : '✅ '}
            {feedback.text}
          </div>
        )}

        {/* 內容區 */}
        <div className="blessing-modal-body">
          {activeTab === 'import' && (
            <div className="import-panel">
              {/* 匯入模式與範本下載列 */}
              <div className="import-toolbar">
                <div className="import-mode-group">
                  <span className="toolbar-label">匯入方式：</span>
                  <label className="radio-pill">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    <span>取代現有名單（建立新活動名單）</span>
                  </label>
                  <label className="radio-pill">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                    />
                    <span>追加到現有名單</span>
                  </label>
                </div>

                <button
                  type="button"
                  className="snow-btn is-gold"
                  onClick={handleDownloadTemplate}
                >
                  ⬇️ 下載 Excel/CSV 範本
                </button>
              </div>

              {/* 檔案拖放上傳框 */}
              <div
                className={`file-dropzone ${isDragging ? 'dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFilePicked(file);
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.json"
                  className="hidden-file-input"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFilePicked(file);
                    e.target.value = '';
                  }}
                />
                <div className="dropzone-title">📁 點擊選擇檔案，或直接將 CSV / JSON 拖曳到此處</div>
                <div className="dropzone-sub">
                  支援 Excel 另存 CSV（自動相容 UTF-8 與 Big5 繁體中文零亂碼、支援多行祝福換行）
                  <br />
                  欄位格式：<code>姓名, 部門, 聖誕祝福</code>
                </div>
              </div>

              {/* 直接從 Excel / Google Sheets 複製貼上 */}
              <div className="paste-import-box">
                <div className="paste-header">
                  <span>✨ 或直接從 Excel / Google 試算表「複製三欄」貼到下方：</span>
                  <button
                    type="button"
                    className="snow-btn is-primary"
                    onClick={handlePasteImport}
                    disabled={!pasteText.trim()}
                  >
                    立即解析並匯入
                  </button>
                </div>
                <textarea
                  className="paste-textarea"
                  rows={5}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={`範例（可直接貼上 Excel 三欄，或用逗號分隔）：\n王小明\t行政部\t謝謝大家這一年的照顧，祝大家聖誕快樂！\n林怡君\t行銷部\t願大家平安健康、新的一年一起加油！`}
                />
              </div>
            </div>
          )}

          {activeTab === 'list' && (
            <div className="list-panel">
              {/* 手動單筆快速新增手寫卡片 */}
              <form className="quick-add-form" onSubmit={handleAddOne}>
                <div className="quick-add-title">➕ 手動新增單張員工手寫祝福卡</div>
                <div className="quick-add-row">
                  <input
                    type="text"
                    className="snow-input"
                    placeholder="同仁姓名（例：王小明）"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                  <input
                    type="text"
                    className="snow-input"
                    placeholder="部門（例：行政部）"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                  />
                </div>
                <div className="quick-add-msg-row">
                  <textarea
                    className="snow-textarea"
                    rows={2}
                    placeholder="輸入同仁手寫的聖誕祝福內容（可按 Enter 換行排版）..."
                    value={newMsg}
                    onChange={(e) => setNewMsg(e.target.value)}
                  />
                  <button type="submit" className="snow-btn is-primary add-submit-btn">
                    加入抽獎箱
                  </button>
                </div>
              </form>

              {/* 搜尋與備份工具列 */}
              <div className="list-toolbar">
                <input
                  type="text"
                  className="snow-input search-input"
                  placeholder="🔍 搜尋姓名、部門或祝福關鍵字..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <div className="list-toolbar-actions">
                  <button type="button" className="snow-btn" onClick={handleExportCurrentCsv}>
                    💾 匯出名單備份
                  </button>
                  <button
                    type="button"
                    className="snow-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      onResetToDemo();
                      setFeedback({ type: 'ok', text: '已還原為內建 10 筆示範祝福名單。' });
                    }}
                  >
                    🎅 載入示範名單
                  </button>
                </div>
              </div>

              {/* 卡片清單 */}
              <div className="roster-cards-list">
                {filteredCards.length === 0 ? (
                  <div className="empty-list-hint">找不到符合條件的祝福卡片。</div>
                ) : (
                  filteredCards.map((card, index) => {
                    const isDrawn = drawnSet.has(card.id);
                    const isEditing = editingId === card.id;
                    return (
                      <div key={card.id} className={`roster-card-item ${isDrawn ? 'is-drawn' : ''}`}>
                        {isEditing ? (
                          <div className="edit-inline-box">
                            <div className="quick-add-row">
                              <input
                                type="text"
                                className="snow-input"
                                value={editDraft.name}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({ ...prev, name: e.target.value }))
                                }
                              />
                              <input
                                type="text"
                                className="snow-input"
                                value={editDraft.department}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({ ...prev, department: e.target.value }))
                                }
                              />
                            </div>
                            <textarea
                              className="snow-textarea"
                              rows={3}
                              value={editDraft.message}
                              onChange={(e) =>
                                setEditDraft((prev) => ({ ...prev, message: e.target.value }))
                              }
                            />
                            <div className="edit-inline-actions">
                              <button type="button" className="snow-btn" onClick={() => setEditingId(null)}>
                                取消
                              </button>
                              <button type="button" className="snow-btn is-primary" onClick={saveEdit}>
                                儲存修改
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="roster-card-main">
                              <div className="roster-card-head">
                                <span className="roster-idx">#{index + 1}</span>
                                <strong className="roster-name">{card.name}</strong>
                                <span className="roster-dept">{card.department}</span>
                                {isDrawn && <span className="drawn-tag">已抽出</span>}
                              </div>
                              <div className="roster-msg-preview">{card.message}</div>
                            </div>
                            <div className="roster-card-ops">
                              <button
                                type="button"
                                className="mini-op-btn"
                                onClick={() => startEdit(card)}
                              >
                                編輯
                              </button>
                              <button
                                type="button"
                                className="mini-op-btn is-danger"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onDeleteCard(card.id);
                                }}
                              >
                                刪除
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
