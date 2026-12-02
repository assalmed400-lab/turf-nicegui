var currentH = [];
var currentMeta = { name: '', track: '', alloc: 0, type: '', isPrestige: false, archiveNotes: [] };
var lastPick = null;
var tracksList = ['Vincennes', 'Auteuil', 'Enghien', 'Longchamp', 'Chantilly', 'Deauville', 'Cagnes-sur-Mer', 'Saint-Cloud', 'Lyon-Parilly', 'Bordeaux', 'Toulouse', 'Marseille', 'Flemington', 'Randwick', 'Sha Tin', 'Ascot', 'Newmarket'];
var prosList = ['Lefebvre', 'Cottin', 'Pitart', 'Raffin', 'Bazire', 'Abrivard', 'Nivard', 'Rochard', 'Thomain', 'Mottier', 'Giles', 'Charron', 'McDonald', 'Moore', 'Dettori', 'Purton', 'Bowman', 'Lane'];

function run() {
  currentH = [];
  lastPick = null;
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
  var raceType = 'Trot';
  var archiveList = [];

  var headerText = L.slice(0, 25).join(' ');
  for (var tIdx = 0; tIdx < tracksList.length; tIdx++) {
    if (headerText.indexOf(tracksList[tIdx]) !== -1) {
      trackName = tracksList[tIdx];
      break;
    }
  }

  if (/Haies|Steeple|Cross/i.test(headerText)) raceType = 'Obstacles';
  else if (/Plat/i.test(headerText)) raceType = 'Plat';

  var allocMatch = headerText.match(/(\d{2,3}\s?\d{3})\s*€/);
  if (allocMatch) {
    allocVal = parseInt(allocMatch[1].replace(/\s/g, ''), 10);
  }

  var inArchive = false;
  for (var i = 0; i < L.length; i++) {
    if ((L[i].indexOf('Prix ') === 0 || L[i].indexOf('Race ') === 0) && raceName.indexOf('سباق') === 0) {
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
      if (L[i].indexOf('PRONOSTIC') !== -1 || L[i].indexOf('Bon à savoir') !== -1) break;
      var n = parseInt(L[i], 10);
      if (n >= 1 && n <= 24 && String(n) === L[i] && L[i + 1] === 'Casaque') {
        var nm = L[i + 2] || '';
        var jk = L[i + 3] || '';
        var tr = L[i + 4] || '';
        var mu = 'Inédit';
        var ct = 18.0;
        var shoe = 'F';
        var cotesFound = [];

        for (var j = i + 3; j < Math.min(i + 13, L.length); j++) {
          if (L[j + 1] === 'Casaque') break;
          if (L[j] === 'Inédit' || /[0-9Atd][pahc]/i.test(L[j])) {
            if (L[j].indexOf(' ') === -1 && L[j].indexOf('kg') === -1) mu = L[j];
          }
          if (L[j] === 'D4' || L[j] === 'DA' || L[j] === 'DP') {
            shoe = L[j];
          }
          // التقاط النسبة بدقة (تجنب المسافات مثل 2 700m والأوزان مثل 68kg)
          if (/^\d{1,3}([.,]\d{1,2})?$/.test(L[j])) {
            var v = parseFloat(L[j].replace(',', '.'));
            if (v >= 1.2 && v <= 150) {
              cotesFound.push(v);
            }
          }
        }
        if (cotesFound.length > 0) {
          ct = cotesFound[cotesFound.length - 1];
        }
        var exists = false;
        for (var x = 0; x < H.length; x++) {
          if (H[x].n === n) exists = true;
        }
        if (!exists) {
          H.push({ n: n, nm: nm, jk: jk, tr: tr, mu: mu, shoe: shoe, ct: ct, bonus: false });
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
          var ct2 = om ? parseFloat(om[1]) : 12.0;
          var rt = blk.match(/\b(8\d|9\d|1[0-3]\d)\b/);
          var rtB = rt ? (parseInt(rt[1], 10) - 75) * 0.5 : 0;
          H.push({ n: candN, nm: candNm.toUpperCase(), jk: blk, tr: '', mu: mu2, shoe: 'F', ct: ct2, rt: rtB, bonus: false });
        }
      }
    }
  }

  if (H.length < 2) {
    alert('لم يتم العثور على خيول كافية، تأكد من نسخ جدول المشاركين');
    return;
  }

  currentH = H;
  currentMeta = { name: raceName, track: trackName, alloc: allocVal, type: raceType, isPrestige: !!trackName, archiveNotes: archiveList };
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

function scoreMusique(mu) {
  if (!mu || mu === 'Inédit' || mu === '-') return 6;
  var clean = mu.replace(/\(\d+\)/g, '');
  var races = clean.match(/[0-9Atd][pahc]/gi);
  if (!races) {
    var digits = clean.slice(0, 4).split('');
    var s = 8;
    for (var i = 0; i < digits.length; i++) {
      var w = (4 - i) * 0.45;
      if (digits[i] === '1') s += 14 * w;
      else if (digits[i] === '2') s += 9 * w;
      else if (digits[i] === '3') s += 6 * w;
    }
    return s;
  }
  var total = 10;
  var limit = Math.min(4, races.length);
  for (var i = 0; i < limit; i++) {
    var pos = races[i].charAt(0).toUpperCase();
    var weight = (4 - i) * 0.45;
    if (pos === '1') total += 18 * weight;
    else if (pos === '2') total += 12 * weight;
    else if (pos === '3') total += 8 * weight;
    else if (pos === '4' || pos === '5') total += 4 * weight;
    else if (pos === '0' || pos === 'A' || pos === 'T' || pos === 'D') total -= 4;
  }
  return Math.max(2, total);
}

function recalc() {
  var H = currentH.slice();
  var trackBonus = currentMeta.isPrestige ? 5 : 0;
  var allocBonus = (currentMeta.alloc >= 35000) ? 5 : (currentMeta.alloc >= 20000 ? 2 : 0);
  var isIneditArchive = currentMeta.archiveNotes.join(' ').indexOf('Inéd') !== -1;

  for (var i = 0; i < H.length; i++) {
    var h = H[i];
    var sc = trackBonus + allocBonus;

    // 1. تقييم الأداء
    if (h.mu === 'Inédit' || h.mu === '-') {
      sc += isIneditArchive ? 16 : 6;
    } else {
      sc += scoreMusique(h.mu);
    }

    // 2. التنعيل في سباقات Trot
    if (currentMeta.type === 'Trot') {
      if (h.shoe === 'D4') sc += 16;
      else if (h.shoe === 'DA' || h.shoe === 'DP') sc += 9;
    }

    // 3. تقييم النسبة بمعادلة متدرجة دقيقة (تمنع تكرار الأرقام)
    var coteScore = Math.max(0, 32 - (h.ct * 1.1));
    sc += coteScore;

    // 4. كفاءة الفارس والمدرب
    var jt = h.jk + ' ' + h.tr;
    for (var pIdx = 0; pIdx < prosList.length; pIdx++) {
      if (jt.indexOf(prosList[pIdx]) !== -1) {
        sc += 8;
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
  var decTxt = (g >= 7.5 && H[0].sc >= 50) ? 'راهن (BET) ✅' : 'لا تراهن 🛑';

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
    var shoeTag = (H[i].shoe && H[i].shoe !== 'F') ? ' <small style="color:#059669">[' + H[i].shoe + ']</small>' : '';
    html += '<tr style="' + rowBg + '"><td>' + (i + 1) + '</td><td>' + H[i].n + '</td><td>' + H[i].nm + shoeTag + '</td><td>' + H[i].mu + '</td><td>' + H[i].ct + '</td><td><button class="' + sCls + '" onclick="toggleBonus(' + H[i].n + ')">⭐</button></td><td>' + H[i].sc + '</td></tr>';
  }
  document.getElementById('tb').innerHTML = html;
  document.getElementById('resbox').style.display = 'block';
}

function saveBet() {
  if (!lastPick) return;
  var list = JSON.parse(localStorage.getItem('turf_hist') || '[]');
  list.unshift(lastPick);
  localStorage.setItem('turf_hist', JSON.stringify(list));
