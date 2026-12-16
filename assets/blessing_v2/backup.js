/* ===========================================================================
   完整備份與官方正式名單自動載入 — 附加模組
   ---------------------------------------------------------------------------
   1. 內建預載 2026 官方正式 438 位同仁祝福卡與 4 張無損手繪圖（./data/blessing_official_2026.json），
      任意新電腦或示範資料狀態開啟即自動升級為正式名單，並妥善保護已開抽之正式紀錄不被覆蓋。
   2. 支援「📦 完整備份（含手繪圖）」、「📥 匯入完整備份」與「🎄 還原官方正式名單 (438)」。
   =========================================================================== */
(function () {
  'use strict';
  var TYPE = 'aver-xmas-wish-backup';
  var DBN = 'xmasArt', ST = 'art';
  var SEED_KEY = 'aver_xmas_official_seed_v1';
  var RESET_TAG_KEY = 'aver_xmas_blessing_reset_tag';
  var RESET_TAG_VAL = '20261216_1140';
  var OFFICIAL_SEED_URL = './data/blessing_official_2026.json?v=20261215';
  var IMG_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

  function $(id) { return document.getElementById(id); }
  function state() { try { return window.__XMAS.db(); } catch (e) { return null; } }

  function say(msg, bad) {
    try {
      var t = document.createElement('div');
      t.textContent = msg;
      t.style.cssText = 'position:fixed;left:50%;bottom:42px;transform:translateX(-50%);z-index:99999;'
        + 'padding:12px 20px;border-radius:10px;white-space:pre-line;max-width:70vw;'
        + 'font:15px/1.6 "Microsoft JhengHei",sans-serif;color:#fff;'
        + 'background:' + (bad ? '#a9342f' : '#2c6e3f') + ';box-shadow:0 6px 20px rgba(0,0,0,.4)';
      document.body.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, bad ? 7000 : 4500);
    } catch (e) {}
  }

  /* ---- 手繪圖的存放處（和手繪模組用同一個資料庫） ---- */
  function openArt() {
    return new Promise(function (res, rej) {
      var rq = indexedDB.open(DBN, 1);
      rq.onupgradeneeded = function () {
        if (!rq.result.objectStoreNames.contains(ST)) rq.result.createObjectStore(ST);
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  function readArts() {
    return openArt().then(function (d) {
      return new Promise(function (res, rej) {
        var c = d.transaction(ST, 'readonly').objectStore(ST).openCursor(), o = {};
        c.onsuccess = function () {
          var cur = c.result;
          if (!cur) { d.close(); res(o); return; }
          o[cur.key] = cur.value; cur['continue']();
        };
        c.onerror = function () { rej(c.error); };
      });
    });
  }
  /* 整批換掉：先清空再寫入，在同一個交易裡完成，中途失敗就整個不算 */
  function replaceArts(map) {
    return openArt().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(ST, 'readwrite'), s = t.objectStore(ST);
        s.clear();
        for (var k in map) { if (Object.prototype.hasOwnProperty.call(map, k)) s.put(map[k], k); }
        t.oncomplete = function () { d.close(); res(); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('寫入被中止')); };
      });
    });
  }
  /* 僅補寫缺少的手繪圖（不覆蓋使用者既有手繪圖） */
  function mergeArts(map) {
    return openArt().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(ST, 'readwrite'), s = t.objectStore(ST);
        for (var k in map) { if (Object.prototype.hasOwnProperty.call(map, k)) s.put(map[k], k); }
        t.oncomplete = function () { d.close(); res(); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('補寫手繪圖失敗')); };
      });
    });
  }
  function keyOf(c) { return (c.name || '') + '|' + (c.dept || ''); }
  /* 和手繪模組同一套找法：先比「姓名|部門」，找不到再只比姓名 */
  function artOf(c, map) {
    var k = keyOf(c);
    if (map[k]) return map[k];
    var pre = (c.name || '') + '|';
    for (var key in map) { if (key.indexOf(pre) === 0) return map[key]; }
    return '';
  }

  /* 將靜態圖檔 URL 轉成 DataURL，供 IndexedDB 與完整備份 100% 相容 */
  function fetchImageAsDataUrl(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.blob();
    }).then(function (blob) {
      return new Promise(function (res, rej) {
        var fr = new FileReader();
        fr.onload = function () { res(String(fr.result || '')); };
        fr.onerror = function () { rej(fr.error || new Error('圖片讀取失敗')); };
        fr.readAsDataURL(blob);
      });
    });
  }

  function loadOfficialArtFiles(artFiles, existingMap, onlyMissing) {
    var list = Array.isArray(artFiles) ? artFiles : [];
    var out = {};
    var tasks = list.map(function (item) {
      if (!item || !item.key || !item.url) return Promise.resolve();
      if (onlyMissing && existingMap && existingMap[item.key]) return Promise.resolve();
      return fetchImageAsDataUrl(item.url).then(function (dataUrl) {
        if (IMG_RE.test(dataUrl)) out[item.key] = dataUrl;
      })['catch'](function () {});
    });
    return Promise.all(tasks).then(function () { return out; });
  }

  function fetchOfficialSeed() {
    return fetch(OFFICIAL_SEED_URL, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('讀取官方名單失敗 (HTTP ' + r.status + ')');
      return r.json();
    });
  }

  /* 套用 2026 官方正式名單（force=true 時用於手動一鍵還原；預設自動判斷避免覆蓋已抽獎進度） */
  function applyOfficialSeed(seed, force) {
    var db = state();
    if (!db || !seed || !Array.isArray(seed.cards) || !seed.cards.length) return Promise.resolve(false);

    var artFiles = Array.isArray(seed.artFiles) ? seed.artFiles : [];
    var artUrlByKey = {};
    artFiles.forEach(function (a) {
      if (a && a.key && a.url) artUrlByKey[a.key] = a.url;
    });

    var seedVer = String(seed.seedVersion || '2026-12-15');
    var appliedVer = '';
    var needFreshReset = false;
    try {
      appliedVer = localStorage.getItem(SEED_KEY) || '';
      needFreshReset = localStorage.getItem(RESET_TAG_KEY) !== RESET_TAG_VAL;
    } catch (e) {}

    var drawnCount = Array.isArray(db.cards)
      ? db.cards.filter(function (c) { return c && c.drawn; }).length
      : 0;

    var shouldReplaceCards = force
      || needFreshReset
      || db.isDemo === true
      || !Array.isArray(db.cards)
      || db.cards.length === 0
      || (appliedVer !== seedVer && drawnCount === 0);

    if (!shouldReplaceCards) {
      // 已有正式名單或已開抽紀錄：絕對不覆蓋名單，僅靜默檢查並補齊缺少的 4 張官方手繪圖
      return readArts()['catch'](function () { return {}; }).then(function (existing) {
        var missingCount = artFiles.filter(function (a) { return a && a.key && !existing[a.key]; }).length;
        if (!missingCount) return false;
        return loadOfficialArtFiles(artFiles, existing, true).then(function (toAdd) {
          if (!Object.keys(toAdd).length) return false;
          return mergeArts(toAdd).then(function () {
            if (window.__XMAS_ART && typeof window.__XMAS_ART.attach === 'function') {
              return window.__XMAS_ART.attach().then(function () {
                if (window.__XMAS && window.__XMAS.refresh) window.__XMAS.refresh();
                return true;
              });
            }
            return true;
          });
        });
      });
    }

    // 組裝 438 筆正式同仁卡片，先掛靜態圖片 URL 確保第 0 秒抽中即顯圖
    var nowPrefix = 'c' + Date.now().toString(36);
    var cards = [];
    seed.cards.forEach(function (c, i) {
      if (!c || typeof c !== 'object') return;
      var name = String(c.name == null ? '' : c.name).trim();
      if (!name) return;
      var dept = String(c.dept == null ? '' : c.dept);
      var item = {
        id: nowPrefix + '_' + i,
        name: name,
        dept: dept,
        wish: String(c.wish == null ? '' : c.wish),
        drawn: false,
        order: null,
        drawnAt: null
      };
      var k = keyOf(item);
      if (artUrlByKey[k]) item.art = artUrlByKey[k];
      cards.push(item);
    });
    if (!cards.length) return Promise.resolve(false);

    var q = parseInt(seed.quota, 10);
    db.cards = cards;
    db.isDemo = false;
    if (isFinite(q) && q >= 1) db.quota = Math.min(q, 9999);

    window.__XMAS.save();
    try {
      localStorage.setItem(SEED_KEY, seedVer);
      localStorage.setItem(RESET_TAG_KEY, RESET_TAG_VAL);
    } catch (e) {}
    if (window.__XMAS.toIdle) window.__XMAS.toIdle();
    if (window.__XMAS.refresh) window.__XMAS.refresh();

    // 背景將 4 張原圖無損寫入 IndexedDB 並與手繪模組同步
    return loadOfficialArtFiles(artFiles, null, false).then(function (artMap) {
      return replaceArts(artMap).then(function () {
        if (window.__XMAS_ART && typeof window.__XMAS_ART.attach === 'function') {
          return window.__XMAS_ART.attach().then(function () {
            if (window.__XMAS && window.__XMAS.refresh) window.__XMAS.refresh();
            return true;
          });
        }
        return true;
      });
    })['catch'](function () { return true; });
  }

  function ensureOfficialSeed() {
    if (!state()) return;
    fetchOfficialSeed().then(function (seed) {
      return applyOfficialSeed(seed, false);
    })['catch'](function () {
      // 離線或找不到預載檔時保持現狀，不影響既有功能
    });
  }

  function doRestoreOfficial() {
    fetchOfficialSeed().then(function (seed) {
      var body = '即將還原 2026 官方正式名單：共 ' + seed.count + ' 位同仁、' + seed.artCount + ' 張手繪圖，並重置所有抽獎紀錄為未抽出狀態。\n\n確定要還原嗎？';
      ask('還原 2026 官方正式名單？', body, '確定還原', '取消', function () {
        applyOfficialSeed(seed, true).then(function () {
          say('已還原官方正式名單：' + seed.count + ' 位同仁、' + seed.artCount + ' 張手繪圖');
        });
      });
    })['catch'](function (e) {
      say('讀取官方名單失敗：' + (e && e.message ? e.message : e), true);
    });
  }

  /* ---- 匯出 ---- */
  function buildBackup() {
    var db = state();
    if (!db || !db.cards) return Promise.reject(new Error('讀不到名單'));
    return readArts().then(function (map) {
      var withArt = 0;
      var cards = db.cards.map(function (c) {
        var o = {
          name: String(c.name || ''), dept: String(c.dept || ''), wish: String(c.wish || ''),
          drawn: !!c.drawn, order: c.drawn ? (c.order || null) : null, drawnAt: c.drawn ? (c.drawnAt || null) : null
        };
        var a = artOf(c, map);
        if (a && IMG_RE.test(a)) { o.art = a; withArt++; }
        return o;
      });
      return {
        app: 'AVer 2026 聖誕祝福抽獎', type: TYPE, version: 1,
        exportedAt: new Date().toISOString(),
        quota: db.quota, isDemo: !!db.isDemo,
        count: cards.length, artCount: withArt,
        drawnCount: cards.filter(function (c) { return c.drawn; }).length,
        cards: cards
      };
    });
  }

  function saveFile(text, filename) {
    var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    /* 線上版要透過平台的下載功能；離線單檔沒有這個函式，走一般的瀏覽器下載 */
    if (typeof window.__xmasSaveFile === 'function') { window.__xmasSaveFile(blob, filename, 'application/json'); return; }
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
  }

  function doExport() {
    var db = state();
    if (!db || !db.cards || !db.cards.length) { say('目前沒有名單可以備份', true); return; }
    buildBackup().then(function (p) {
      var text = JSON.stringify(p);
      var d = new Date(), p2 = function (n) { return n < 10 ? '0' + n : '' + n; };
      var fn = 'AVer聖誕祝福_完整備份_' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '.json';
      saveFile(text, fn);
      say('完整備份：' + p.count + ' 位同仁、' + p.artCount + ' 張手繪圖'
        + (p.drawnCount ? '、' + p.drawnCount + ' 筆中獎紀錄' : '')
        + '\n檔案大小約 ' + (text.length / 1048576).toFixed(1) + ' MB');
    })['catch'](function (e) { say('備份失敗：' + (e && e.message ? e.message : e), true); });
  }

  /* ---- 匯入 ---- */
  function parseBackup(text) {
    var p;
    try { p = JSON.parse(String(text).replace(/^\uFEFF/, '')); }
    catch (e) { throw new Error('檔案內容不是有效的備份格式'); }
    if (!p || p.type !== TYPE || !Array.isArray(p.cards)) {
      throw new Error('這不是「完整備份」檔。\n一般的名單（xlsx／csv）請用上面的匯入區');
    }
    var cards = [], arts = {}, badArt = 0;
    p.cards.forEach(function (c) {
      if (!c || typeof c !== 'object') return;
      var name = String(c.name == null ? '' : c.name).trim();
      if (!name) return;
      var o = {
        id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
        name: name, dept: String(c.dept == null ? '' : c.dept), wish: String(c.wish == null ? '' : c.wish),
        drawn: !!c.drawn, order: c.drawn ? (parseInt(c.order, 10) || 0) : null,
        drawnAt: c.drawn ? String(c.drawnAt || '') : null
      };
      cards.push(o);
      if (c.art) {
        /* 圖只收瀏覽器畫得出來的圖片資料，其他一律不收 */
        if (typeof c.art === 'string' && IMG_RE.test(c.art)) arts[keyOf(o)] = c.art;
        else badArt++;
      }
    });
    if (!cards.length) throw new Error('備份檔裡沒有任何同仁資料');
    /* 名次重新編成連號，避免備份檔被改過後出現跳號或重號 */
    cards.filter(function (c) { return c.drawn; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); })
      .forEach(function (c, i) { c.order = i + 1; });
    var q = parseInt(p.quota, 10);
    return {
      cards: cards, arts: arts, badArt: badArt,
      quota: (isFinite(q) && q >= 1) ? Math.min(q, 9999) : null,
      artCount: Object.keys(arts).length,
      drawnCount: cards.filter(function (c) { return c.drawn; }).length
    };
  }

  /* 借用畫面上原本的確認對話框。onNo 的第二個參數表示「是不是按 Esc 取消的」 */
  function ask(title, body, yesText, noText, onYes, onNo) {
    var mask = $('confirmMask'), yes = $('cfYes'), no = $('cfNo');
    if (!mask || !yes || !no) { onYes(); return; }
    var oldNo = no.textContent;
    $('cfTitle').textContent = title;
    $('cfBody').textContent = body;
    yes.textContent = yesText; no.textContent = noText;
    function done() { mask.classList.remove('open'); yes.onclick = null; no.onclick = null; no.textContent = oldNo; }
    yes.onclick = function () { done(); onYes(); };
    /* 主程式的 Esc 是用程式去按「取消」鍵，那種點擊的 isTrusted 是 false */
    no.onclick = function (e) { done(); if (onNo) onNo(!(e && e.isTrusted)); };
    mask.classList.add('open');
    try { no.focus(); } catch (e) {}
  }

  function applyBackup(b, keepRecords) {
    var db = state();
    if (!db) { say('讀不到目前的名單，無法匯入', true); return; }
    if (!keepRecords) b.cards.forEach(function (c) { c.drawn = false; c.order = null; c.drawnAt = null; });
    var old = { cards: db.cards, isDemo: db.isDemo, quota: db.quota };
    db.cards = b.cards; db.isDemo = false;
    if (b.quota) db.quota = b.quota;
    if (!window.__XMAS.save()) {
      /* 名單存不進去：退回原狀，圖也不要動 */
      db.cards = old.cards; db.isDemo = old.isDemo; db.quota = old.quota;
      say('匯入失敗：名單存不進瀏覽器，原本的資料沒有被更動', true);
      return;
    }
    try { localStorage.setItem(SEED_KEY, 'manual_import_' + Date.now()); } catch (e) {}
    replaceArts(b.arts).then(function () {
      location.reload();           // 重新載入最乾淨：舞台、名單、手繪圖都從剛存好的資料重建
    })['catch'](function (e) {
      say('名單已匯入，但手繪圖寫入失敗（' + (e && e.message ? e.message : e) + '）\n請重新匯入一次', true);
    });
  }

  function doImport(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onerror = function () { say('檔案讀取失敗', true); };
    fr.onload = function () {
      var b;
      try { b = parseBackup(fr.result); } catch (e) { say(e.message, true); return; }
      var db = state(), cur = (db && db.cards) ? db.cards.length : 0;
      var body = '備份檔內容：' + b.cards.length + ' 位同仁、' + b.artCount + ' 張手繪圖'
        + (b.drawnCount ? '、' + b.drawnCount + ' 筆中獎紀錄' : '') + '。\n\n'
        + '匯入後會取代這台電腦目前的 ' + cur + ' 份名單、中獎紀錄與全部手繪圖，無法復原。'
        + (b.badArt ? '\n\n（有 ' + b.badArt + ' 張圖的格式不正確，會略過）' : '');
      ask('匯入完整備份？', body, '確定匯入', '取消', function () {
        if (!b.drawnCount) { applyBackup(b, false); return; }
        ask('要保留中獎紀錄嗎？',
          '備份檔裡有 ' + b.drawnCount + ' 筆中獎紀錄。\n'
          + '保留：這些人維持「已抽出」，接著往下抽。\n'
          + '不保留：所有人回到抽獎箱，從第 1 位開始抽。',
          '保留紀錄', '不保留，從頭開始',
          function () { applyBackup(b, true); },
          function (byEsc) { if (byEsc) { say('已取消匯入，資料沒有更動'); return; } applyBackup(b, false); });
      });
    };
    fr.readAsText(file, 'utf-8');
  }

  /* ---- 把按鈕放到「匯出名單備份」旁邊，並啟動官方正式名單預載 ---- */
  function mount() {
    var anchor = $('btnExportList');
    if (anchor && !$('btnBackupOut')) {
      var picker = document.createElement('input');
      picker.type = 'file'; picker.accept = '.json,application/json'; picker.id = 'backupPicker'; picker.style.display = 'none';
      picker.addEventListener('change', function () { var f = picker.files && picker.files[0]; picker.value = ''; doImport(f); });
      document.body.appendChild(picker);

      function mk(id, label, title, fn) {
        var b = document.createElement('button');
        b.className = anchor.className; b.id = id; b.type = 'button';
        b.textContent = label; b.title = title;
        b.addEventListener('click', fn);
        return b;
      }
      var out = mk('btnBackupOut', '📦 完整備份（含手繪圖）', '名單、中獎紀錄、手繪圖包成一個檔案，可拿到別台電腦匯入', doExport);
      var inn = mk('btnBackupIn', '📥 匯入完整備份', '選擇先前匯出的完整備份檔（.json）', function () { picker.click(); });
      var rst = mk('btnRestoreOfficial', '🎄 還原官方正式名單', '一鍵還原 2026 官方正式名單與手繪圖', doRestoreOfficial);
      anchor.parentNode.insertBefore(out, anchor.nextSibling);
      anchor.parentNode.insertBefore(inn, out.nextSibling);
      anchor.parentNode.insertBefore(rst, inn.nextSibling);
    }
    ensureOfficialSeed();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.__XMAS_BACKUP = { build: buildBackup, parse: parseBackup, restoreOfficial: doRestoreOfficial };
})();
