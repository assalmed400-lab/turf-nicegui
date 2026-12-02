var currentH = [];
var currentMeta = { name: '', track: '', alloc: 0, archiveNotes: [] };
var lastPick = null;

function run() {
  var txtEl = document.getElementById('txt');
  var s = txtEl ? txtEl.value : '';
  if (!s || s.trim().length < 10) {
    alert('الرجاء لصق نص السباق أولاً');
    return;
  }

  var rawLines = s.split('\n');
  var L = [];
  for (var i = 0; i < rawLines.length; i++) {
    var clean = rawLines[i].trim();
    if (clean.length > 0) L.push(clean);
  }

  var isGeny = s.indexOf('Casaque') !== -1;
  var raceName = isGeny ? 'سباق Geny' : 'سباق Racing & Sports';
  var trackName = '';
  var allocVal = 0;
  var archiveList = [];

  var tracks = ['Vincennes', 'Auteuil', 'Enghien', 'Longchamp', 'Chantilly', 'Deauville', 'Cagnes-sur-Mer', 'Saint-Cloud', 'Lyon-Parilly'];
  var topTxt = L.slice(0, 25).join(' ');
  for (var t = 0; t < tracks.length; t++) {
    if (topTxt.indexOf(tracks[t]) !== -1) {
      trackName = tracks[t];
      break;
    }
  }

  var allocMatch = topTxt.match(/(\d{2,3}\s?\d{3})\s*€/);
  if (allocMatch) allocVal = parseInt(allocMatch[1].replace(/\s/g, ''), 10);

  var inArch = false;
  for (var i = 0; i < L.length; i++) {
    if ((L[i].indexOf('Prix ') === 0 || L[i].indexOf('Race ') === 0) && raceName.indexOf('سباق') === 0) {
      raceName = L[i].substring(0, 26);
    }
    if (L[i].indexOf('PASSÉ DE LA COURSE') !== -1) {
      inArch = true;
      continue;
    }
    if (inArch && /^\d{2}\/\d{2}/.test(L[i]) && archiveList.length < 3) {
      archiveList.push(L.slice(i, i + 5).join(' - '));
    }
  }

  var H = [];
  for (var i = 0; i < L.length; i++) {
    if (isGeny) {
      if (L[i].indexOf('PRONOSTIC') !== -1) break;
      var num = parseInt(L[i], 10);
      if (num >= 1 && num <= 24 && String(num) === L[i] && L[i + 1] === 'Casaque') {
        var nm = L[i + 2] || '';
        var jk = L[i + 3] || '';
        var tr = L[i + 4] || '';
        var mu = 'Inédit';
        var shoe = 'F';
        var cotes = [];

        for (var j = i + 3; j < Math.min(i + 13, L.length); j++) {
          if (L[j + 1] === 'Casaque') break;
          if (L[j] === 'Inédit' || /[0-9Atd][pahc]/i.test(L[j])) {
            if (L[j].indexOf(' ') === -1) mu = L[j];
          }
          if (L[j] === 'D4' || L[j] === 'DA' || L[j] === 'DP') shoe = L[j];
          if (/^\d{1,3}([.,]\d{1,2})?$/.test(L[j])) {
            var v = parseFloat(L[j].replace(',', '.'));
            if (v >= 1.2 && v <= 150) cotes.push(v);
          }
        }
        var ct = cotes.length > 0 ? cotes[cotes.length - 1] : 15;
        if (!H.some(function(x) { return x.n === num; })) {
          H.push({ n: num, nm: nm, jk: jk, tr: tr, mu: mu, shoe: shoe, ct: ct, bonus: false });
        }
      }
    } else {
      var m = L[i].match(/^(\d{1,2})[\.\)\s-]+([A-Za-z][A-Za-z\s'-]{2,24})/);
      var n2 = parseInt(L[i], 10);
      var cN = 0, cNm = '', blk = '';
      if (m) {
        cN = parseInt(m[1], 10); cNm = m[2].trim(); blk = L.slice(i, i + 6).join(' ');
      } else if (n2 >= 1 && n2 <= 24 && String(n2) === L[i] && L[i + 1] && /^[A-Za-z]/.test(L[i + 1])) {
        cN = n2; cNm = L[i + 1].trim(); blk = L.slice(i, i + 7).join(' ');
      }
      if (cN >= 1 && cN <= 24 && !H.some(function(x) { return x.n === cN; })) {
        var fm = blk.match(/\b([0-9xXfF]{3,8})\b/);
        var om = blk.match(/\$?(\d{1,3}\.\d{1,2})\b/);
        H.push({ n: cN, nm: cNm.toUpperCase(), jk: blk, tr: '', mu: fm ? fm[1] : '-', shoe: 'F', ct: om ? parseFloat(om[1]) : 12, bonus: false });
      }
    }
  }

  if (H.length < 2) {
    alert('لم يتم العثور على خيول كافية');
    return;
  }

  currentH = H;
  currentMeta = { name: raceName, track: trackName, alloc: allocVal, archiveNotes: archiveList };
  recalc();
}

function toggleBonus(num) {
  for (var i = 0; i < currentH.length; i++) {
    if (currentH[i].n === num) currentH[i].bonus = !currentH[i].bonus;
  }
  recalc();
}

function recalc() {
  var H = currentH.slice();
  var tBonus = currentMeta.track ? 5 : 0;
  var aBonus = currentMeta.alloc >= 30000 ? 5 : 0;

  for (var i = 0; i < H.length; i++) {
    var h = H[i];
    var sc = tBonus + aBonus;

    if (h.mu === 'Inédit' || h.mu === '-') {
      sc += 8;
    } else {
      sc += 15;
      if (h.mu.indexOf('1') === 0) sc += 18;
      else if (/^[23]/.test(h.mu)) sc += 12;
      if (h.mu.indexOf('1') !== -1) sc += 8;
    }

    if (h.shoe === 'D4') sc += 14;
    else if (h.shoe === 'DA' || h.shoe === 'DP') sc += 8;

    sc += Math.max(0, 30 - (h.ct * 1.1));
    if (/Lefebvre|Cottin|Pitart|Raffin|Bazire|Abrivard|Nivard|Rochard|Giles|Charron/.test(h.jk + h.tr)) sc += 8;
    if (h.bonus) sc += 15;

    h.sc = Math.round(sc * 10) / 10;
  }

  H.sort(function(a, b) { return b.sc - a.sc; });
  var g = Math.round((H[0].sc - (H[2] ? H[2].sc : 0)) * 10) / 10;
  var decTxt = (g >= 7 && H[0].sc >= 48) ? 'راهن (BET) ✅' : 'لا تراهن 🛑';

  document.getElementById('rtitle').textContent = currentMeta.name + (currentMeta.track ? ' | 🏟️ ' + currentMeta.track : '');
  document.getElementById('top2').textContent = H[0].n + ' - ' + H[1].n;

  var d = document.getElementById('dec');
  d.textContent = decTxt;
  d.style.background = decTxt.indexOf('BET') !== -1 ? '#dcfce7' : '#fee2e2';
  d.style.color = decTxt.indexOf('BET') !== -1 ? '#15803d' : '#b91c1c';

  document.getElementById('info').textContent = 'الأقوى: #' + H[0].n + ' (' + H[0].nm + ') و #' + H[1].n + ' (' + H[1].nm + ') | الفارق: +' + g;

  var archEl = document.getElementById('archive-panel');
  if (currentMeta.archiveNotes.length > 0) {
    archEl.style.display = 'block';
    archEl.innerHTML = '<b>📜 أرشيف الجائزة:</b><br>' + currentMeta.archiveNotes.join('<br>');
  } else {
    archEl.style.display = 'none';
  }

  lastPick = { date: new Date().toLocaleDateString('ar-MA', { month: 'numeric', day: 'numeric' }), race: currentMeta.name, nums: H[0].n + ' - ' + H[1].n, status: 'قيد الانتظار ⏳' };
  document.getElementById('savebtn').style.display = 'block';

  var html = '';
  for (var i = 0; i < H.length; i++) {
    var sCls = H[i].bonus ? 'star-btn star-active' : 'star-btn';
    var rowBg = i < 2 ? 'background:#dcfce7;font-weight:bold' : '';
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
  if (confirm('مسح السجل؟')) {
    localStorage.removeItem('turf_hist');
    renderHist();
  }
}

function renderHist() {
  var list = JSON.parse(localStorage.getItem('turf_hist') || '[]');
  var wins = 0, done = 0, html = '';
  for (var i = 0; i < list.length; i++) {
    if (list[i].status.indexOf('✅') !== -1) { wins++; done++; }
    else if (list[i].status.indexOf('❌') !== -1) { done++; }
    html += '<tr><td>' + list[i].date + '</td><td>' + list[i].race + '</td><td style="font-weight:bold;color:#1d4ed8">' + list[i].nums + '</td><td>' + list[i].status + '</td><td><button class="mini-btn" style="background:#16a34a" onclick="setRes(' + i + ',true)">✅</button><button class="mini-btn" style="background:#dc2626" onclick="setRes(' + i + ',false)">❌</button></td></tr>';
  }
  var rate = done > 0 ? Math.round((wins / done) * 100) : 0;
  document.getElementById('stats').textContent = 'نسبة النجاح: ' + rate + '% (' + wins + ' فوز / ' + done + ' منتهي)';
  document.getElementById('hist-tb').innerHTML = html || '<tr><td colspan="5">لا توجد رهانات محفوظة</td></tr>';
}

renderHist();
