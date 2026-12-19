(function () {
  'use strict';
  var APP_VER = 2;

  /* ---------- yardımcılar ---------- */
  var KEY = 'planlayici-v1';
  var DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  var DAYS_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var CATS = ['İş', 'Sağlık', 'Kişisel'];
  var PRESET_REM = ['12:00', '15:00', '18:00', '21:00'];
  var NOTE_COLORS = [['lilac', 'lila'], ['pink', 'pembe'], ['blue', 'mavi'], ['mint', 'nane'], ['gray', 'gri']];
  var TEXT_COLORS = [['ink', 'normal'], ['purple', 'mor'], ['magenta', 'pembe'], ['teal', 'yeşil']];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(iso) { var p = iso.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
  function toISO(d) { return d.toISOString().slice(0, 10); }
  function addDays(iso, n) { var d = parseISO(iso); d.setUTCDate(d.getUTCDate() + n); return toISO(d); }
  function todayISO() { return localISO(new Date()); }
  function longLabel(iso) {
    var d = parseISO(iso);
    return DAYS_LONG[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel) { return document.querySelector(sel); }
  function occurs(t, iso) { return t.date === iso || (t.daily && iso > t.date); }
  function isDone(t, iso) { return t.doneDates.indexOf(iso) >= 0; }
  function catIndex(c) { var i = CATS.indexOf(c); return i < 0 ? 3 : i + 1; }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- durum ---------- */
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }

  var S = {
    tab: 'today',
    selDate: todayISO(),
    tasks: saved.tasks || [],
    notes: saved.notes || [],
    nextId: saved.nextId || 1,
    settings: Object.assign({ theme: 'mor', snow: !reduceMotion, speed: 2 }, saved.settings || {}),
    ui: { sheet: null, note: null, banner: null, perm: 'unknown', upd: { busy: false, ready: false, msg: '', newVer: 0 } }
  };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ tasks: S.tasks, notes: S.notes, nextId: S.nextId, settings: S.settings }));
    } catch (e) { /* depolama dolu olabilir */ }
  }
  function newId() { return S.nextId++; }

  /* ---------- simgeler ---------- */
  var ICON = {
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    plus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    left: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    pencil: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/></svg>',
    trash: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
    today: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/></svg>',
    plan: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    notes: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M9 12h6M9 16h6"/></svg>',
    settings: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>'
  };

  /* ---------- ekranlar ---------- */
  function taskRow(t, iso) {
    var done = isDone(t, iso);
    var remLine = t.rem.length ? '<div class="remline">Hatırlat: ' + esc(t.rem.join(' · ')) + '</div>' : '';
    return '<div class="task' + (done ? ' done' : '') + '">' +
      '<button class="chk' + (done ? ' on' : '') + '" data-act="toggle" data-id="' + t.id + '" aria-pressed="' + done + '" aria-label="' + esc((done ? 'Tamamlandı, geri al: ' : 'Tamamla: ') + t.title) + '"><i>' + (done ? ICON.check.replace('currentColor', 'var(--accent-text)') : '') + '</i></button>' +
      '<button class="task-main" data-act="edittask" data-id="' + t.id + '" aria-label="' + esc('Düzenle: ' + t.title) + '">' +
      '<div class="task-title">' + esc(t.title) + '</div>' +
      '<div class="meta"><span class="time">' + esc(t.time) + '</span><span class="tag c' + catIndex(t.cat) + '">' + esc(t.cat) + '</span>' + (t.daily ? '<span class="tag daily">Her gün</span>' : '') + '</div>' +
      remLine + '</button></div>';
  }

  function dayTasks(iso) {
    return S.tasks.filter(function (t) { return occurs(t, iso); }).sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; });
  }

  function viewToday(TODAY) {
    var sel = S.selDate;
    var list = dayTasks(sel);
    var total = list.length;
    var doneCount = list.filter(function (t) { return isDone(t, sel); }).length;
    var ratio = total ? doneCount / total : 0;
    var C = 2 * Math.PI * 35;
    var title = DAYS_LONG[parseISO(sel).getUTCDay()];
    if (sel === TODAY) title = 'Bugün';
    else if (sel === addDays(TODAY, 1)) title = 'Yarın';
    else if (sel === addDays(TODAY, -1)) title = 'Dün';
    var headline = 'Güne başla, ilk adımı at';
    if (total === 0) headline = 'Bu gün boş, plan ekle';
    else if (ratio >= 1) headline = 'Hepsi tamam, harikasın!';
    else if (ratio >= 0.5) headline = 'Yarıyı geçtin, devam et';
    else if (ratio > 0) headline = 'İyi başladın, böyle devam';

    var ws = addDays(sel, -((parseISO(sel).getUTCDay() + 6) % 7));
    var days = '';
    for (var i = 0; i < 7; i++) {
      var iso = addDays(ws, i), d = parseISO(iso);
      var has = S.tasks.some(function (t) { return occurs(t, iso); });
      days += '<button class="day' + (iso === sel ? ' on' : '') + (has ? ' has' : '') + '" data-act="day" data-v="' + iso + '" aria-label="' + esc(longLabel(iso)) + '" aria-pressed="' + (iso === sel) + '">' +
        '<span class="dn">' + DAYS_SHORT[d.getUTCDay()] + '</span><span class="dd">' + d.getUTCDate() + '</span><span class="dot"></span></button>';
    }

    return '<div class="head"><div style="min-width:0"><div class="eyebrow">' + esc(longLabel(sel)) + '</div><h1>' + title + '</h1></div>' +
      '<div class="row" style="gap:6px"><button class="circle-btn" data-act="week" data-v="-1" aria-label="Önceki hafta">' + ICON.left + '</button>' +
      '<button class="circle-btn" data-act="week" data-v="1" aria-label="Sonraki hafta">' + ICON.right + '</button></div></div>' +
      '<div class="week">' + days + '</div>' +
      (sel !== TODAY ? '<button class="ghost-btn" data-act="gotoday">Bugüne dön</button>' : '') +
      '<div class="hero"><div class="ring"><svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label="Günlük ilerleme">' +
      '<circle cx="42" cy="42" r="35" fill="none" stroke="var(--ring-track)" stroke-width="9"/>' +
      '<circle cx="42" cy="42" r="35" fill="none" stroke="var(--ring)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (ratio * C).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 42 42)"/></svg>' +
      '<div class="pct">' + Math.round(ratio * 100) + '%</div></div>' +
      '<div><div class="t1">' + headline + '</div><div class="t2">' + doneCount + ' / ' + total + ' görev tamamlandı</div></div></div>' +
      '<div class="row between" style="align-items:baseline;margin-bottom:10px"><h2>Görevlerim</h2><span class="eyebrow" style="font-size:13px">' + (total - doneCount) + ' kaldı</span></div>' +
      (total === 0 ? '<div class="empty">Bu güne henüz görev yok. Sağ alttaki + ile bu tarihe görev ya da hatırlatıcı ekleyebilirsin.</div>' : '') +
      '<div class="list">' + list.map(function (t) { return taskRow(t, sel); }).join('') + '</div>';
  }

  function viewPlan() {
    var sel = S.selDate;
    var list = dayTasks(sel);
    var rows = list.map(function (t) {
      var done = isDone(t, sel);
      return '<div class="tl"><div class="tm">' + esc(t.time) + '</div>' +
        '<div class="rail"><b style="background:' + (done ? 'var(--check-off)' : 'var(--t' + catIndex(t.cat) + '-dot)') + '"></b><s></s></div>' +
        '<div class="box"><button data-act="edittask" data-id="' + t.id + '" aria-label="' + esc('Düzenle: ' + t.title) + '">' +
        '<div class="task-title" style="' + (done ? 'text-decoration:line-through;color:var(--done-text)' : '') + '">' + esc(t.title) + '</div>' +
        '<div class="meta"><span class="tag c' + catIndex(t.cat) + '">' + esc(t.cat) + '</span>' + (t.daily ? '<span class="tag daily">Her gün</span>' : '') + '</div></button></div></div>';
    }).join('');
    return '<div class="eyebrow">' + esc(longLabel(sel)) + '</div><h1 style="margin-bottom:22px">Gün planı</h1>' +
      (list.length === 0 ? '<div class="empty">Bu güne henüz görev yok.</div>' : '') + rows;
  }

  function blockCardHTML(n, b, i) {
    if (b.type === 'text') return '<div class="blk-text" style="' + textStyle(b) + '">' + esc(b.text) + '</div>';
    var struck = b.type === 'check' && b.checked;
    return '<button class="blk-mark' + (struck ? ' struck' : '') + '" role="' + (b.type === 'radio' ? 'radio' : 'checkbox') + '" aria-checked="' + !!b.checked + '" data-act="cardmark" data-id="' + n.id + '" data-i="' + i + '">' +
      markHTML(b) + '<span class="blk-text" style="' + textStyle(b) + ';padding:0">' + esc(b.text) + '</span></button>';
  }
  function textStyle(b) {
    return 'font-weight:' + (b.bold ? 800 : 500) + ';font-style:' + (b.italic ? 'italic' : 'normal') + ';color:var(--c-' + (b.color || 'ink') + ')';
  }
  function markHTML(b) {
    if (b.type === 'check') return '<span class="mark check' + (b.checked ? ' on' : '') + '">' + (b.checked ? ICON.check.replace('currentColor', 'var(--accent-text)').replace('width="16" height="16"', 'width="14" height="14"') : '') + '</span>';
    return '<span class="mark radio' + (b.checked ? ' on' : '') + '">' + (b.checked ? '<i></i>' : '') + '</span>';
  }

  function viewNotes() {
    var cards = S.notes.map(function (n) {
      return '<div class="ncard" style="background:var(--n-' + n.color + ')"><div class="row between" style="gap:8px;align-items:flex-start"><div class="nt">' + esc(n.title) + '</div>' +
        '<button class="nedit" data-act="noteedit" data-id="' + n.id + '" aria-label="' + esc('Notu düzenle: ' + n.title) + '">' + ICON.pencil + '</button></div>' +
        '<div style="display:flex;flex-direction:column;gap:2px">' + n.blocks.map(function (b, i) { return blockCardHTML(n, b, i); }).join('') + '</div></div>';
    }).join('');
    return '<div class="head" style="margin-bottom:20px"><div><div class="eyebrow">' + S.notes.length + ' not</div><h1>Notlar</h1></div>' +
      '<button class="pill-btn" data-act="notenew">Yeni not</button></div>' +
      (S.notes.length === 0 ? '<div class="empty">Henüz not yok. “Yeni not” ile kalın, italik, renkli yazılı notlar, kutucuklu listeler ve seçenekler oluşturabilirsin.</div>' : '') +
      '<div class="list" style="gap:12px">' + cards + '</div>';
  }

  function permText() {
    var p = S.ui.perm;
    if (!nativeLN()) return 'Bildirimler yalnızca telefondaki uygulamada çalışır.';
    if (p === 'granted') return 'Bildirim izni verildi.';
    if (p === 'denied') return 'Bildirim izni kapalı. iPhone Ayarlar > Planlayıcı > Bildirimler bölümünden açabilirsin.';
    return 'Hatırlatmaların gelmesi için bildirim izni gerekiyor.';
  }

  function viewSettings() {
    var st = S.settings;
    var themes = [['mor', 'Mor'], ['siyah', 'Siyah'], ['mono', 'Siyah-beyaz']].map(function (t) {
      return '<button class="theme-opt' + (st.theme === t[0] ? ' on' : '') + '" data-act="theme" data-v="' + t[0] + '" aria-pressed="' + (st.theme === t[0]) + '"><i class="sw-' + t[0] + '"></i>' + t[1] + '</button>';
    }).join('');
    var speeds = [[1, 'Yavaş'], [2, 'Orta'], [3, 'Hızlı']].map(function (s) {
      return '<button class="chip' + (st.speed === s[0] ? ' on' : '') + '" data-act="speed" data-v="' + s[0] + '" aria-pressed="' + (st.speed === s[0]) + '">' + s[1] + '</button>';
    }).join('');
    return '<div class="eyebrow">Görünüm ve bildirimler</div><h1 style="margin-bottom:20px">Ayarlar</h1>' +
      '<div class="panel"><h2>Tema</h2><div class="themes">' + themes + '</div></div>' +
      '<div class="panel"><div class="switch-row"><span class="sl" id="snow-lbl">Kar yağışı</span>' +
      '<button class="switch' + (st.snow ? ' on' : '') + '" role="switch" aria-checked="' + st.snow + '" aria-labelledby="snow-lbl" data-act="snow"><i></i></button></div>' +
      (st.snow ? '<div class="field"><div class="lbl" id="spd-lbl">Kar hızı</div><div class="seg" role="group" aria-labelledby="spd-lbl">' + speeds + '</div></div>' : '') + '</div>' +
      '<div class="panel"><h2>Bildirimler</h2><div class="status">' + esc(permText()) + '</div>' +
      '<div class="chips">' + (nativeLN() && S.ui.perm !== 'granted' ? '<button class="chip on" data-act="perm">İzin ver</button>' : '') +
      '<button class="chip" data-act="testnotif">Test bildirimi</button></div>' +
      '<div class="hint">Her gün tekrarlayan görevler, seçtiğin saatlerde (örneğin 12:00, 18:00, 21:00) yapılmadıysa “Bu görevi yapmayı unuttun” diye hatırlatır. Görevi tamamlayınca o günün kalan hatırlatmaları iptal olur.</div></div>' +
      '<div class="panel"><h2>Güncelleme</h2><div class="status">' + esc(updText()) + '</div>' +
      '<div class="chips"><button class="chip" data-act="updcheck">Güncellemeyi denetle</button>' +
      (S.ui.upd.ready ? '<button class="chip on" data-act="updapply">Şimdi yenile</button>' : '') + '</div></div>' +
      '<div class="hint" style="padding:0 6px">Verilerin yalnızca bu telefonda saklanır.</div>';
  }

  function tabbar() {
    var tabs = [['today', 'Bugün', ICON.today], ['plan', 'Plan', ICON.plan], ['notes', 'Notlar', ICON.notes], ['settings', 'Ayarlar', ICON.settings]];
    return '<nav class="tabbar" aria-label="Ana menü">' + tabs.map(function (t) {
      return '<button data-act="tab" data-v="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '>' + t[2] + '<span>' + t[1] + '</span></button>';
    }).join('') + '</nav>';
  }

  function chip(label, on, act, data) {
    return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" ' + (data || '') + ' aria-pressed="' + !!on + '">' + esc(label) + '</button>';
  }

  function sheetView() {
    var f = S.ui.sheet;
    if (!f) return '';
    var allRem = PRESET_REM.slice();
    f.rem.forEach(function (r) { if (allRem.indexOf(r) < 0) allRem.push(r); });
    allRem.sort();
    return '<button class="scrim" data-act="sheetclose" aria-label="Kapat"></button>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + (f.id ? 'Görevi düzenle' : 'Yeni görev') + '">' +
      '<div class="grip"></div><h2 style="font-size:22px">' + (f.id ? 'Görevi düzenle' : 'Yeni görev') + '</h2>' +
      '<div class="field"><label for="f-title">Ne yapacaksın?</label><input class="input" id="f-title" type="text" data-in="sh.title" value="' + esc(f.title) + '" placeholder="Örn. Vitamin al" autocomplete="off"></div>' +
      '<div class="row" style="gap:10px"><div class="field" style="flex:1 1 0;min-width:0"><label for="f-date">Tarih</label><input class="input" id="f-date" type="date" data-in="sh.date" value="' + esc(f.date) + '"></div>' +
      '<div class="field" style="flex:1 1 0;min-width:0"><label for="f-time">Saat</label><input class="input" id="f-time" type="time" data-in="sh.time" value="' + esc(f.time) + '"></div></div>' +
      '<div class="field"><div class="lbl">Kategori</div><div class="chips">' + CATS.map(function (c) { return chip(c, f.cat === c, 'shcat', 'data-v="' + esc(c) + '"'); }).join('') + '</div></div>' +
      '<div class="field"><div class="lbl">Tekrar</div><div class="chips">' + chip('Bir kez', !f.daily, 'shdaily', 'data-v="0"') + chip('Her gün', f.daily, 'shdaily', 'data-v="1"') + '</div></div>' +
      '<div class="field"><div class="lbl">Hatırlatma saatleri (yapmadıysam bildirim gönder)</div><div class="chips">' +
      allRem.map(function (r) { return chip(r, f.rem.indexOf(r) >= 0, 'shrem', 'data-v="' + r + '"'); }).join('') + '</div>' +
      '<div class="addrem"><input class="input" id="rem-custom" type="time" aria-label="Başka bir hatırlatma saati"><button class="chip" data-act="shremadd">Saat ekle</button></div></div>' +
      '<button class="big-btn" data-act="sheetsave">' + (f.id ? 'Kaydet' : 'Ekle') + '</button>' +
      (f.id ? '<button class="del-btn" data-act="sheetdel">Görevi sil</button>' : '') + '</div>';
  }

  function editorView() {
    var n = S.ui.note;
    if (!n) return '';
    var swatches = NOTE_COLORS.map(function (c) {
      return '<button class="sw' + (n.color === c[0] ? ' on' : '') + '" data-act="ncolor" data-v="' + c[0] + '" aria-label="Not rengi: ' + c[1] + '" aria-pressed="' + (n.color === c[0]) + '"><i style="background:var(--n-' + c[0] + ')"></i></button>';
    }).join('');
    var blocks = n.blocks.map(function (b, i) {
      var ph = b.type === 'text' ? 'Yazmaya başla…' : b.type === 'check' ? 'Yapılacak şey' : 'Seçenek';
      var inputStyle = b.type === 'text' ? textStyle(b) : 'font-weight:600';
      var mk = b.type === 'text' ? '' : '<button class="mk" data-act="nmark" data-i="' + i + '" role="' + (b.type === 'radio' ? 'radio' : 'checkbox') + '" aria-checked="' + !!b.checked + '" aria-label="' + (b.type === 'radio' ? 'Seçili yap' : 'İşaretle') + '">' + markHTML(b) + '</button>';
      var fmt = b.type !== 'text' ? '' : '<div class="fmt">' +
        '<button class="fb' + (b.bold ? ' on' : '') + '" style="font-weight:800" data-act="nbold" data-i="' + i + '" aria-pressed="' + !!b.bold + '" aria-label="Kalın">K</button>' +
        '<button class="fb' + (b.italic ? ' on' : '') + '" style="font-style:italic;font-weight:700" data-act="nital" data-i="' + i + '" aria-pressed="' + !!b.italic + '" aria-label="İtalik">İ</button><span class="sep"></span>' +
        TEXT_COLORS.map(function (c) {
          var on = (b.color || 'ink') === c[0];
          return '<button class="cw' + (on ? ' on' : '') + '" data-act="ntcol" data-i="' + i + '" data-v="' + c[0] + '" aria-label="Yazı rengi: ' + c[1] + '" aria-pressed="' + on + '"><i style="background:var(--c-' + c[0] + ')"></i></button>';
        }).join('') + '</div>';
      return '<div class="eb"><div class="r1">' + mk +
        '<textarea rows="1" data-in="nb.text" data-i="' + i + '" placeholder="' + ph + '" aria-label="' + ph + '" style="' + inputStyle + '" autocomplete="off" enterkeyhint="enter">' + esc(b.text) + '</textarea>' +
        '<button class="rm" data-act="nrm" data-i="' + i + '" aria-label="Bu satırı sil">' + ICON.trash + '</button></div>' + fmt + '</div>';
    }).join('');
    return '<div class="editor" role="dialog" aria-modal="true" aria-label="Not düzenleyici">' +
      '<div class="ed-top"><button class="cancel" data-act="notecancel">İptal</button><div class="ttl">' + (n.id ? 'Notu düzenle' : 'Yeni not') + '</div><button class="pill-btn" data-act="notesave">Kaydet</button></div>' +
      '<div class="ed-body"><input class="ed-title" type="text" data-in="n.title" value="' + esc(n.title) + '" placeholder="Başlık" aria-label="Not başlığı" autocomplete="off">' +
      '<div class="swatches"><span class="lbl">Not rengi</span>' + swatches + '</div>' + blocks +
      (n.id ? '<button class="del-btn" data-act="notedel">Notu sil</button>' : '') + '</div>' +
      '<div class="ed-bar"><button data-act="nadd" data-v="text">+ Metin</button><button data-act="nadd" data-v="check">+ Kutucuk</button><button data-act="nadd" data-v="radio">+ Seçenek</button></div></div>';
  }

  function bannerView() {
    var b = S.ui.banner;
    if (!b) return '';
    return '<div class="banner" role="alert"><div class="b1">PLANLAYICI · ' + esc(b.time) + '</div><div class="b2">' + esc(b.title) + '</div><div class="b3">' + esc(b.body) + '</div>' +
      '<button data-act="bannerclose">Tamam</button></div>';
  }

  /* ---------- çizim ---------- */
  var SCROLLERS = ['.content', '.sheet', '.ed-body'];
  function render() {
    var root = $('#app');
    var scrolls = SCROLLERS.map(function (s) { var el = root.querySelector(s); return el ? el.scrollTop : 0; });
    var TODAY = todayISO();
    var body = S.tab === 'today' ? viewToday(TODAY) : S.tab === 'plan' ? viewPlan() : S.tab === 'notes' ? viewNotes() : viewSettings();
    var showFab = S.tab !== 'settings';
    document.body.setAttribute('data-theme', S.settings.theme);
    root.innerHTML = '<main class="content">' + body + '</main>' +
      (showFab ? '<button class="fab" data-act="fab" aria-label="' + (S.tab === 'notes' ? 'Yeni not ekle' : 'Yeni görev ekle') + '">' + ICON.plus + '</button>' : '') +
      tabbar() + sheetView() + editorView() + bannerView();
    autosizeAll();
    SCROLLERS.forEach(function (s, i) { var el = root.querySelector(s); if (el && scrolls[i]) el.scrollTop = scrolls[i]; });
    applyChrome();
  }

  /* ---------- görev/not işlemleri ---------- */
  function openSheet(task) {
    var now = new Date();
    S.ui.sheet = task
      ? { id: task.id, title: task.title, date: task.date, time: task.time, cat: task.cat, daily: task.daily, rem: task.rem.slice() }
      : { id: null, title: '', date: S.selDate, time: pad(now.getHours()) + ':00', cat: 'Kişisel', daily: false, rem: [] };
  }
  function openNote(note) {
    S.ui.note = note
      ? { id: note.id, title: note.title, color: note.color, blocks: note.blocks.map(function (b) { return Object.assign({}, b); }) }
      : { id: null, title: '', color: 'lilac', blocks: [{ type: 'text', text: '', bold: false, italic: false, color: 'ink' }] };
  }
  function findTask(id) { return S.tasks.filter(function (t) { return t.id === id; })[0]; }
  function findNote(id) { return S.notes.filter(function (n) { return n.id === id; })[0]; }

  function toggleMark(blocks, i) {
    if (blocks[i].type === 'radio') {
      blocks.forEach(function (x, j) { if (x.type === 'radio') x.checked = (j === i); });
    } else {
      blocks[i].checked = !blocks[i].checked;
    }
  }

  var H = {
    tab: function (d) { S.tab = d.v; },
    day: function (d) { S.selDate = d.v; },
    week: function (d) { S.selDate = addDays(S.selDate, Number(d.v) * 7); },
    gotoday: function () { S.selDate = todayISO(); },
    toggle: function (d) {
      var t = findTask(Number(d.id)); if (!t) return;
      var i = t.doneDates.indexOf(S.selDate);
      if (i >= 0) t.doneDates.splice(i, 1); else t.doneDates.push(S.selDate);
      save(); scheduleNotifs();
    },
    fab: function () { if (S.tab === 'notes') openNote(null); else openSheet(null); },
    edittask: function (d) { var t = findTask(Number(d.id)); if (t) openSheet(t); },
    sheetclose: function () { S.ui.sheet = null; },
    shcat: function (d) { S.ui.sheet.cat = d.v; },
    shdaily: function (d) { S.ui.sheet.daily = d.v === '1'; },
    shrem: function (d) {
      var r = S.ui.sheet.rem, i = r.indexOf(d.v);
      if (i >= 0) r.splice(i, 1); else r.push(d.v);
      r.sort();
    },
    shremadd: function () {
      var el = $('#rem-custom'); var v = el && el.value;
      if (v && S.ui.sheet.rem.indexOf(v) < 0) { S.ui.sheet.rem.push(v); S.ui.sheet.rem.sort(); }
    },
    sheetsave: function () {
      var f = S.ui.sheet;
      var date = f.date || S.selDate;
      var data = { date: date, time: f.time || '09:00', title: f.title.trim() || 'Yeni görev', cat: f.cat, daily: f.daily, rem: f.rem.slice().sort() };
      if (f.id) {
        var t = findTask(f.id); if (t) Object.assign(t, data);
      } else {
        S.tasks.push(Object.assign({ id: newId(), doneDates: [] }, data));
      }
      S.selDate = date; S.tab = S.tab === 'plan' ? 'plan' : 'today';
      S.ui.sheet = null; save();
      if (data.rem.length) ensurePermission().then(scheduleNotifs); else scheduleNotifs();
    },
    sheetdel: function () {
      var id = S.ui.sheet.id;
      S.tasks = S.tasks.filter(function (t) { return t.id !== id; });
      S.ui.sheet = null; save(); scheduleNotifs();
    },
    notenew: function () { openNote(null); },
    noteedit: function (d) { var n = findNote(Number(d.id)); if (n) openNote(n); },
    notecancel: function () { S.ui.note = null; },
    notesave: function () {
      var e = S.ui.note;
      var note = { id: e.id || newId(), title: e.title.trim() || 'Başlıksız not', color: e.color, blocks: e.blocks.filter(function (b) { return b.text.trim() !== ''; }) };
      if (e.id) S.notes = S.notes.map(function (n) { return n.id === e.id ? note : n; });
      else S.notes.unshift(note);
      S.ui.note = null; S.tab = 'notes'; save();
    },
    notedel: function () {
      var id = S.ui.note.id;
      S.notes = S.notes.filter(function (n) { return n.id !== id; });
      S.ui.note = null; save();
    },
    ncolor: function (d) { S.ui.note.color = d.v; },
    nadd: function (d) {
      var b = d.v === 'text' ? { type: 'text', text: '', bold: false, italic: false, color: 'ink' } : { type: d.v, text: '', checked: false };
      S.ui.note.blocks.push(b);
    },
    nrm: function (d) { S.ui.note.blocks.splice(Number(d.i), 1); },
    nbold: function (d) { var b = S.ui.note.blocks[Number(d.i)]; b.bold = !b.bold; },
    nital: function (d) { var b = S.ui.note.blocks[Number(d.i)]; b.italic = !b.italic; },
    ntcol: function (d) { S.ui.note.blocks[Number(d.i)].color = d.v; },
    nmark: function (d) { toggleMark(S.ui.note.blocks, Number(d.i)); },
    cardmark: function (d) {
      var n = findNote(Number(d.id)); if (!n) return;
      toggleMark(n.blocks, Number(d.i)); save();
    },
    theme: function (d) { S.settings.theme = d.v; save(); },
    snow: function () { S.settings.snow = !S.settings.snow; save(); },
    speed: function (d) { S.settings.speed = Number(d.v); save(); },
    perm: function () { ensurePermission(true).then(function () { render(); }); },
    testnotif: function () { testNotification(); },
    updcheck: function () { checkUpdate(true); },
    updapply: function () { location.reload(); },
    bannerclose: function () { S.ui.banner = null; }
  };

  var NEED_RENDER_SNOW = { theme: 1, snow: 1, speed: 1 };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = H[el.dataset.act];
    if (!fn) return;
    fn(el.dataset);
    render();
    if (NEED_RENDER_SNOW[el.dataset.act]) snowRestart();
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    var k = el.dataset && el.dataset.in;
    if (!k) return;
    if (k === 'sh.title') S.ui.sheet.title = el.value;
    else if (k === 'sh.date') S.ui.sheet.date = el.value;
    else if (k === 'sh.time') S.ui.sheet.time = el.value;
    else if (k === 'n.title') S.ui.note.title = el.value;
    else if (k === 'nb.text') { S.ui.note.blocks[Number(el.dataset.i)].text = el.value; autosize(el); }
  });

  /* not satırları: çok satırlı, yazdıkça uzayan kutu */
  function autosize(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
  function autosizeAll() {
    var list = document.querySelectorAll('.eb textarea');
    for (var i = 0; i < list.length; i++) autosize(list[i]);
  }

  /* ---------- bildirimler (Capacitor LocalNotifications) ---------- */
  function plugin(name) {
    var c = window.Capacitor;
    return c && c.Plugins && c.Plugins[name] ? c.Plugins[name] : null;
  }
  function nativeLN() {
    var c = window.Capacitor;
    return !!(c && c.isNativePlatform && c.isNativePlatform() && plugin('LocalNotifications'));
  }
  function refreshPerm() {
    if (!nativeLN()) return Promise.resolve();
    return plugin('LocalNotifications').checkPermissions().then(function (r) { S.ui.perm = r.display; }).catch(function () {});
  }
  function ensurePermission(force) {
    if (!nativeLN()) return Promise.resolve(false);
    var LN = plugin('LocalNotifications');
    return LN.checkPermissions().then(function (r) {
      S.ui.perm = r.display;
      if (r.display === 'prompt' || r.display === 'prompt-with-rationale' || (force && r.display !== 'granted' && r.display !== 'denied')) {
        return LN.requestPermissions().then(function (r2) { S.ui.perm = r2.display; return r2.display === 'granted'; });
      }
      return r.display === 'granted';
    }).catch(function () { return false; });
  }

  function scheduleNotifs() {
    if (!nativeLN()) return Promise.resolve();
    var LN = plugin('LocalNotifications');
    return LN.checkPermissions().then(function (perm) {
      S.ui.perm = perm.display;
      if (perm.display !== 'granted') return null;
      return LN.getPending().then(function (p) {
        var cancel = p.notifications && p.notifications.length ? LN.cancel({ notifications: p.notifications.map(function (n) { return { id: n.id }; }) }) : Promise.resolve();
        return cancel.then(function () {
          var now = new Date(), items = [];
          for (var k = 0; k < 14; k++) {
            var iso = addDays(localISO(now), k);
            S.tasks.forEach(function (t) {
              if (!occurs(t, iso) || isDone(t, iso)) return;
              t.rem.forEach(function (r) {
                var at = new Date(iso + 'T' + r + ':00');
                if (at > now) items.push({ at: at, body: (t.daily ? 'Bu görevi yapmayı unuttun: ' : 'Hatırlatma: ') + t.title });
              });
            });
          }
          items.sort(function (a, b) { return a.at - b.at; });
          items = items.slice(0, 60);
          if (!items.length) return null;
          return LN.schedule({ notifications: items.map(function (it, i) { return { id: i + 1, title: 'Planlayıcı', body: it.body, schedule: { at: it.at, allowWhileIdle: true } }; }) });
        });
      });
    }).catch(function () {});
  }

  function testNotification() {
    var body = 'Bu görevi yapmayı unuttun: Vitamin al';
    if (nativeLN()) {
      ensurePermission(true).then(function (ok) {
        if (!ok) { render(); return; }
        plugin('LocalNotifications').schedule({ notifications: [{ id: 9999, title: 'Planlayıcı', body: body, schedule: { at: new Date(Date.now() + 5000) } }] });
        S.ui.banner = { time: 'şimdi', title: 'Test bildirimi 5 saniye içinde gelecek', body: 'Uygulamadan çıkıp ana ekrana dönersen bildirimi görürsün.' };
        render();
      });
    } else {
      var d = new Date();
      S.ui.banner = { time: pad(d.getHours()) + ':' + pad(d.getMinutes()), title: 'Bu görevi yapmayı unuttun!', body: 'Telefondaki uygulamada bu bildirim kilit ekranında görünür. (Örnek: Vitamin al)' };
    }
  }

  /* ---------- durum çubuğu ---------- */
  function applyChrome() {
    var dark = S.settings.theme !== 'mor';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = dark ? '#000000' : '#F6F1FF';
    var SB = plugin('StatusBar');
    if (SB && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
      try { SB.setStyle({ style: dark ? 'DARK' : 'LIGHT' }); } catch (e) { /* yok say */ }
    }
  }

  /* ---------- kar yağışı ---------- */
  var cv = $('#snow'), cx = cv.getContext('2d');
  var flakes = [], W = 0, H_ = 0, raf = 0, lastT = 0;
  var SPEEDS = [0.55, 1, 1.9];
  var COUNTS = [55, 90, 140];

  function snowResize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H_ = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H_ * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function snowInit() {
    var n = COUNTS[S.settings.speed - 1] || 90;
    flakes = [];
    for (var i = 0; i < n; i++) {
      flakes.push({ x: Math.random() * W, y: Math.random() * H_, r: 1.2 + Math.random() * 2.8, v: 28 + Math.random() * 52, ph: Math.random() * 6.28, sw: 8 + Math.random() * 22, a: 0.55 + Math.random() * 0.4 });
    }
  }
  function snowFrame(t) {
    var dt = Math.min((t - lastT) / 1000, 0.05) || 0.016; lastT = t;
    var m = SPEEDS[S.settings.speed - 1] || 1;
    cx.clearRect(0, 0, W, H_);
    var light = S.settings.theme === 'mor';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * m * dt;
      f.ph += dt * 0.9 * (0.6 + m * 0.4);
      var x = f.x + Math.sin(f.ph) * f.sw;
      if (f.y - f.r > H_) { f.y = -f.r * 2; f.x = Math.random() * W; }
      cx.beginPath();
      cx.arc(x, f.y, f.r, 0, 6.2832);
      cx.fillStyle = light ? 'rgba(130,90,215,' + (f.a * 0.62).toFixed(2) + ')' : 'rgba(255,255,255,' + f.a.toFixed(2) + ')';
      cx.fill();
    }
    raf = requestAnimationFrame(snowFrame);
  }
  function snowStop() { if (raf) cancelAnimationFrame(raf); raf = 0; cx.clearRect(0, 0, W, H_); }
  function snowRestart() {
    snowStop();
    if (!S.settings.snow || document.hidden) return;
    snowResize(); snowInit(); lastT = performance.now(); raf = requestAnimationFrame(snowFrame);
  }
  window.addEventListener('resize', function () { if (S.settings.snow) snowRestart(); });

  /* ---------- uzaktan güncelleme ---------- */
  var UPD_BASE = 'https://raw.githubusercontent.com/iamvuxy/planlayici/main/www/';
  var lastCheck = 0;
  function fetchText(name, v) {
    return fetch(UPD_BASE + name + '?v=' + v, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.text();
    });
  }
  function storedVer() {
    try { var u = JSON.parse(localStorage.getItem('pl-upd') || 'null'); return u && u.v ? Number(u.v) : 0; } catch (e) { return 0; }
  }
  function checkUpdate(manual) {
    var U = S.ui.upd;
    if (U.busy) return Promise.resolve();
    U.busy = true; lastCheck = Date.now();
    if (manual) { U.msg = 'Denetleniyor…'; render(); }
    return fetch(UPD_BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (m) {
        var v = Number(m.v);
        if (!v) throw new Error('sürüm yok');
        if (v <= Math.max(APP_VER, storedVer())) return 'uptodate';
        if (v === Number(localStorage.getItem('pl-bad') || 0)) return 'bad';
        return Promise.all([fetchText('app.js', v), fetchText('style.css', v)]).then(function (f) {
          var mm = /var APP_VER = (\d+);/.exec(f[0]);
          if (!mm || Number(mm[1]) !== v || f[0].length < 5000 || f[1].length < 500) throw new Error('bozuk dosya');
          localStorage.setItem('pl-upd', JSON.stringify({ v: v, js: f[0], css: f[1] }));
          U.newVer = v;
          return 'ready';
        });
      })
      .catch(function () { return 'fail'; })
      .then(function (res) {
        U.busy = false;
        if (res === 'ready') {
          U.ready = true; U.msg = 'Yeni sürüm (' + U.newVer + ') indirildi.';
          if (!manual) S.ui.banner = { time: 'GÜNCELLEME', title: 'Yeni sürüm hazır', body: 'Ayarlar sekmesinden “Şimdi yenile”ye bas ya da uygulamayı kapatıp aç.' };
        }
        else if (res === 'uptodate') U.msg = 'Uygulama güncel.';
        else if (res === 'bad') U.msg = 'Son sürüm bu telefonda çalışmadı, atlandı.';
        else U.msg = 'Denetlenemedi. İnternet bağlantısını kontrol et.';
        if (manual || res === 'ready') render();
      });
  }
  function updText() {
    var U = S.ui.upd;
    return 'Sürüm ' + APP_VER + (window.__PL && window.__PL.updated ? ' (internetten güncellendi)' : '') + (U.msg ? ' · ' + U.msg : '');
  }

  /* ---------- açılış ---------- */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { snowStop(); return; }
    if (Date.now() - lastCheck > 30 * 60 * 1000) checkUpdate(false);
    var today = todayISO();
    if (S.lastToday && S.lastToday !== today) S.selDate = today;
    S.lastToday = today;
    snowRestart();
    refreshPerm().then(function () { scheduleNotifs(); render(); });
  });

  S.lastToday = todayISO();
  render();
  snowRestart();
  refreshPerm().then(function () { scheduleNotifs(); if (S.tab === 'settings') render(); });
  // açılış başarılı: yükleyiciye haber ver, güncelleme varsa denetle
  if (window.__PL) {
    window.__PL.ok = true;
    setTimeout(function () { localStorage.removeItem('pl-boot'); }, 3000);
  }
  checkUpdate(false);
  // geliştirme/test için
  window.__planner = { S: S, render: render, checkUpdate: checkUpdate };
})();
