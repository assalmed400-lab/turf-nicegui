var currentH = [];
var currentMeta = { name: '', track: '', alloc: 0, isPrestige: false, archiveNotes: [] };
var lastPick = null;
var tracksList = ['Vincennes', 'Auteuil', 'Enghien', 'Longchamp', 'Chantilly', 'Deauville', 'Cagnes-sur-Mer', 'Saint-Cloud', 'Lyon-Parilly', 'Flemington', 'Randwick', 'Sha Tin', 'Ascot', 'Newmarket'];
var prosList = ['Lefebvre', 'Cottin', 'Pitart', 'Raffin', 'Bazire', 'Abrivard', 'Giles', 'Charron', 'McDonald', 'Moore', 'Dettori', 'Purton', 'Bowman', 'Lane'];

function run() {
  var s = document.getElementById('txt').value;
  if (!s || s.trim().length < 10) {
    alert('الرجاء لصق نص السباق في المربع أولاً');
    return;
  }
  var lines = s.split(/\r?\n/);
  var L = [];
  var H = [];
  for (var i = 0; i < lines.length; i++) {
    var t = lines[i].trim();
    if (t.length > 0) L.push(t);
  }

  var isGeny = s.indexOf('Casaque') !== -1;
  var raceName = isGeny ? 'سباق Geny' : 'سباق Racing & Sports';
  var trackName = '';
  var allocVal = 0;
  var archiveList = [];

  for (var tIdx = 0; tIdx < tracksList.length; tIdx++) {
    if (s.indexOf(tracksList[tIdx]) !== -1) {
      trackName = tracksList[tIdx];
      break;
    }
  }

  var allocMatch = s.match(/(\d{2,3}\s?\d{3})\s*€/);
  if (allocMatch) {
    allocVal = parseInt(allocMatch[1].replace(/\s/g, ''), 10);
  }

  var inArchive = false;
  for (var i = 0; i < L.length; i++) {
    if (L[i].indexOf('Prix ') === 0 || L[i].indexOf('Race ') === 0) {
      raceName = L[i].substring(0, 26);
    }
    if (L[i].indexOf('PASSÉ DE LA COURSE') !== -1) {
      inArchive = true;
      continue;
    }
    if (inArchive) {
      if (/^\d{2}\/\d{2}/.test(L[i]) && archiveList.length < 4) {
        archiveList.push(L.slice(i, i + 6).join(' - '));
      }
      if (L[i].indexOf('Copyright') !== -1 || L[i].indexOf('bonus') !== -1) {
        inArchive = false;
      }
    }
  }

  for (var i = 0; i < L.length; i++) {
    if (isGeny) {
      if (L[i].indexOf('PRONOSTIC') !== -1) break;
      var n = parseInt(L[i], 10);
      if (n >= 1 && n <= 24 && String(n) === L[i] && L[i + 1] === 'Casaque') {
        var nm = L[i + 2] || '';
        var jk = L[i + 3] || '';
        var tr = L[i + 4] || '';
        var mu = 'Inédit';
        var ct = 15;
        var cs = [];
        for (var j = i + 3; j < Math.min(i + 12, L.length); j++) {
          if (L[j + 1] === 'Casaque') break;
          if (L[j] === 'Inédit' || /[0-9][pahc]/.test(L[j])) {
            mu = L[j];
          }
          var v = parseFloat(L[j].replace(',', '.'));
          if (!isNaN(v) && L[j].indexOf('kg') === -1 && v >= 1.1 && v <= 150) {
            cs.push(v);
          }
        }
        if (cs.length > 0) ct = cs[cs.length - 1];
        var exists = false;
        for (var x = 0; x < H.length; x++) {
          if (H[x].n === n) exists = true;
        }
        if (!exists) {
          H.push({ n: n, nm: nm, jk: jk, tr: tr, mu: mu, ct: ct, bonus: false });
        }
      }
    } else {
      var m = L[i].match(/^(\d{1,2})[\.\)\s-]+([A-Za-z][A-Za-z\s'-]{2,24})/);
      var n2 = parseInt(L[i], 10);
      var candN = 0;
      var candNm = '';
      var blk = '';
      if (m) {
        candN = parseInt(m[1], 10);
        candNm = m[2].trim();
        blk = L.slice(i, i + 6).join(' ');
      } else if (n2 >= 1 && n2 <= 24 && String(n2) === L[i] && L[i + 1] && /^[A-Za-z][A-Za-z\s'-]{2,24}$/.test(L[i + 1])) {
        candN = n2;
        candNm = L[i + 1].trim();
        blk = L.slice(i, i + 7).join(' ');
      }
      if (candN >= 1 && candN <= 24) {
        var exists2 = false;
        for (var y = 0; y < H.length; y++) {
          if (H[y].n === candN) exists2 = true;
        }
        if (!exists2) {
          var fm = blk.match(/\b([0-9xXfF]{3,8})\b/);
          var mu2 = fm ? fm[1] : '-';
          var om = blk.match(/\$?(\d{1,3}\.\d{1,2})\b/);
          var ct2 = om ? parseFloat(om[1]) : 10;
          var rt = blk.match(/\b(8\d|9\d|1[0-3]\d)\b/);
          var rtB = rt ? (parseInt(rt[1], 10) - 75) * 0.5 : 0;
          H.push({ n: candN, nm: candNm.toUpperCase(), jk: blk, tr: '', mu: mu2, ct: ct2, rt: rtB, bonus: false });
        }
      }
    }
  }

  if (H.length < 2) {
    alert('لم يتم العثور على خيول كافية، تأكد من نسخ جدول المشاركين');
    return;
  }

  currentH = H;
  currentMeta = { name: raceName, track: trackName, alloc: allocVal, isPrestige: !!trackName, archiveNotes: archiveList };
  recalc();
}

function toggleBonus(num) {
  for (var i = 0; i < currentH.length; i++) {
    if (currentH[i].n === num) {
      currentH[i].bonus = !currentH[i].bonus;
      break;
    }
  }
  recalc();
}

function recalc() {
  var H = currentH.slice();
  var trackBonus = currentMeta.isPrestige ? 8 : 0;
  var allocBonus = (currentMeta.alloc >= 30000) ? 7 : (currentMeta.alloc >= 20000 ? 4 : 0);
  var isIneditArchive = currentMeta.archiveNotes.join(' ').indexOf('Inéd') !== -1;

  for (var i = 0; i < H.length; i++) {
    var h = H[i];
    var sc = trackBonus + allocBonus;
    if (h.mu === 'Inédit' || h.mu === '-') {
      sc += isIneditArchive ? 22 : 10;
    } else {
      sc += 22;
      if (h.mu.indexOf('1') === 0) sc += 20;
      else if (/^[23]/.test(h.mu)) sc += 14;
      if (h.mu.indexOf('1') !== -1) sc += 10;
    }
    if (h.ct >= 1.8 && h.ct <= 9) sc += 32;
    else if (h.ct < 1.8) sc += 26;
    else if (h.ct <= 15) sc += 18;
    else if (h.ct <= 25) sc += 8;

    var jt = h.jk + ' ' + h.tr;
    for (var pIdx = 0; pIdx < prosList.length; pIdx++) {
      if (jt.indexOf(prosList[pIdx]) !== -1) {
        sc += 14;
        break;
      }
    }
    if (h.rt) sc += h.rt;
    if (h.bonus) sc += 15;
    h.sc = Math.round(sc * 10) / 10;
  }

  H.sort(function(a, b) { return b.sc - a.sc; });
  var thirdSc = H[2] ? H[2].sc : 0;
  var g = Math.round((H[0].sc - thirdSc) * 10) / 10;
  var decTxt = (g >= 10 && H[0].sc >= 70) ? 'راهن (BET) ✅' : 'لا تراهن 🛑';

  var metaTxt = currentMeta.name;
  if (currentMeta.track) metaTxt += ' | 🏟️ ' + currentMeta.track;
  if (currentMeta.alloc) metaTxt += ' | 💰 ' + currentMeta.alloc + '€';
  document.getElementById('rtitle').textContent = metaTxt;

  document.getElementById('top2').textContent = H[0].n + ' - ' + H[1].n;
  var d = document.getElementById('dec');
  d.textContent = decTxt;
  if (decTxt.indexOf('BET') !== -1) {
    d.style.background = '#dcfce7';
    d.style.color = '#15803d';
  } else {
    d.style.background = '#fee2e2';
    d.style.color = '#b91c1c';
  }
  document.getElementById('info').textContent = 'الأقوى: #' + H[0].n + ' (' + H[0].nm + ') و #' + H[1].n + ' (' + H[1].nm + ') | الفارق: +' + g;

  var archEl = document.getElementById('archive-panel');
  if (currentMeta.archiveNotes.length > 0) {
    archEl.style.display = 'block';
    archEl.innerHTML = '<b>📜 بصمة أرشيف الجائزة (السنوات السابقة):</b><br>' + currentMeta.archiveNotes.join('<br>');
  } else {
    archEl.style.display = 'none';
  }

  lastPick = {
    date: new Date().toLocaleDateString('ar-MA', { month: 'numeric', day: 'numeric' }),
    race: currentMeta.name,
    nums: H[0].n + ' - ' + H[1].n,
    status: 'قيد الانتظار ⏳'
  };
  document.getElementById('savebtn').style.display = 'block';

  var html = '';
  for (var i = 0; i < H.length; i++) {
    var sCls = H[i].bonus ? 'star-btn star-active' : 'star-btn';
    var rowBg = (i < 2) ? 'background:#dcfce7;font-weight:bold' : '';
    html += '<tr style="' + rowBg + '"><td>' + (i + 1) + '</td><td>' + H[i].n + '</td><td>' + H[i].nm + '</td><td>' + H[i].mu + '</td><td>' + H[i].ct + '</td><td><button class="' + sCls + '" onclick="toggleBonus(' + H[i].n + ')">⭐</button></td><td>' + H[i].sc + '</td></tr>';
  }
  document.getElementById('tb').innerHTML = html;
  document.getElementById('resbox').style.display = 'block';
}

function saveBet() {
  if (!lastPick) return;
  var list = JSON.parse(localStorage.getItem('turf_hist') || '[]');
  list.unshift(lastPick);
  localStorage.setItem('turf_hist', JSON.stringify(list));
  document.getElementById('savebtn').style.display = 'none';
  renderHist();
}

function setRes(idx, win) {
  var list = JSON.parse(localStorage.getItem('turf_hist') || '[]');
  list[idx].status = win ? 'فاز ✅' : 'خسر ❌';
  localStorage.setItem('turf_hist', JSON.stringify(list));
  renderHist();
}

function clearHist() {
  if (confirm('هل تريد مسح جميع السجلات؟')) {
    localStorage.removeItem('turf_hist');
    renderHist();
  }
}

function renderHist() {
  var list = JSON.parse(localStorage.getItem('turf_hist') || '[]');
  var wins = 0;
  var done = 0;
  var html = '';
  for (var i = 0; i < list.length; i++) {
    if (list[i].status.indexOf('✅') !== -1) { wins++; done++; }
    else if (list[i].status.indexOf('❌') !== -1) { done++; }
    html += '<tr><td>' + list[i].date + '</td><td>' + list[i].race + '</td><td style="font-weight:bold;color:#1d4ed8">' + list[i].nums + '</td><td>' + list[i].status + '</td><td><button class="mini-btn" style="background:#16a34a" onclick="setRes(' + i + ',true)">✅</button><button class="mini-btn" style="background:#dc2626" onclick="setRes(' + i + ',false)">❌</button></td></tr>';
  }
  var rate = done > 0 ? Math.round((wins / done) * 100) : 0;
  document.getElementById('stats').textContent = 'نسبة النجاح: ' + rate + '% (' + wins + ' فوز / ' + done + ' منتهي)';
  document.getElementById('hist-tb').innerHTML = html || '<tr><td colspan="5">لا توجد رهانات محفوظة بعد</td></tr>';
}

renderHist();
