/* Edge Smart Space — site visit quote tool. Customer prices are public; supplier costs are encrypted in data.js. */
(function () {
'use strict';
var D = window.ESS, CAT = {}, GROUPS = [];
D.cat.forEach(function (c) { CAT[c.id] = c; if (GROUPS.indexOf(c.g) < 0) GROUPS.push(c.g); });
var RATE = 0.08, MIN = 2500, KEY = 'ess-visits-v1', CUR = 'ess-visit-current';
var $ = function (id) { return document.getElementById(id); };
var inr = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var uid = function () { return Math.random().toString(36).slice(2, 9); };
var today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

/* ---------- icons by device group ---------- */
var IC = {
  'Hidden modules': '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3"/>',
  'Glass touch panels': '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 9h.01M9 15h.01M15 15h.01" stroke-width="3.4"/>',
  'Wall displays and hubs': '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 14l3-3 2 2 4-4"/>',
  'Sensors and safety': '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  'AC and appliances': '<path d="M12 3v18M4 7.5l16 9M20 7.5l-16 9"/>',
  'Curtains and blinds': '<path d="M3 4h18M5 4v16c3-3 4-8 4-16M19 4v16c-3-3-4-8-4-16"/>',
  'Lighting': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  'Door locks': '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  'Metal and slim switches': '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16M4 12h16"/>',
  'Wi-Fi touch switches': '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12a5.7 5.7 0 0 1 8 0M10 14.4a2.8 2.8 0 0 1 4 0M12 17h.01"/>',
  'Video door phone': '<rect x="3" y="5" width="12" height="14" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M19 8v8M8 16h2"/>',
  'Priced on site': '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 11l5-3v8l-5-3"/>'
};
var COL = { 'Hidden modules': '#5B6B82', 'Glass touch panels': '#2F6FB0', 'Wall displays and hubs': '#5A55B5', 'Sensors and safety': '#0F8A7E', 'AC and appliances': '#0E7FA8', 'Curtains and blinds': '#8A4FA0', 'Lighting': '#B7791F', 'Door locks': '#B4443A', 'Metal and slim switches': '#6A6250', 'Wi-Fi touch switches': '#1F7A5C', 'Video door phone': '#A3476B', 'Priced on site': '#6B6F76' };
var ico = function (g) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[g] || IC['Priced on site']) + '</svg>'; };

/* ---------- room types ---------- */
var TYPES = {
  living: ['Living room', ['g6f', 'dis4', 'ir', 'cur', 'strip']],
  dining: ['Dining area', ['g6f', 'dim1', 'cur']],
  bed: ['Bedroom', ['g6f', 'g4', 'ir', 'cur', 'sc']],
  bath: ['Bathroom', ['g4', 'm1', 'mot']],
  kitchen: ['Kitchen', ['g4', 'leak', 'smk', 'gas']],
  entry: ['Entrance', ['g4', 'door', 'lockv', 'vdo', 'vdm']],
  study: ['Study', ['g6f', 'ir', 'cur']],
  theatre: ['Home theatre', ['g8', 'dim2', 'ir', 'cur', 'strip', 'stripc']],
  terrace: ['Terrace', ['m4', 'strip', 'stripc', 'psu', 'cam']],
  balcony: ['Balcony', ['m2', 'cur']],
  stair: ['Staircase or lobby', ['stair', 'mot', 'g4']],
  utility: ['Utility', ['m2', 'leak', 'm1']],
  outside: ['Gate and outside', ['gate', 'cam', 'lkr2', 'm2']],
  other: ['Other room', ['g4', 'm4']]
};

/* ---------- state ---------- */
function blank() {
  return { id: 'ESS-' + today().replace(/-/g, '').slice(2) + '-' + uid().slice(0, 4).toUpperCase(), cust: { name: '', phone: '', date: today(), staff: '', addr: '', note: '' },
    floors: [{ id: uid(), name: 'Home', rooms: [] }], tpl: null, saved: Date.now() };
}
/* plan templates: same devices as the website plans */
var DEV = {
  Basic: { big: ['m4', 'fan'], small: ['m2'], hub: 1 },
  Standard: { big: ['g6f'], bedside: 1, small: ['m2'], hub: 1 },
  Premium: { big: ['g6f'], bedside: 1, small: ['g4'], dis: 1 },
  Luxury: { big: ['g6f'], bedside: 1, small: ['g4'], dis: 1, lux: 1 }
};
function fill(r, p) {
  var d = DEV[p], add = function (id) { r.items.push({ id: id, q: 1, price: '', cost: null }); };
  if (!d) return r;
  var big = r.t === 'living' || r.t === 'dining' || r.t === 'bed';
  (big ? d.big : d.small).forEach(add);
  if (r.t === 'bed' && d.bedside) add('g4');
  if (r.t === 'living' && d.dis) add('dis4');
  if (r.t === 'living' && d.hub) add('hub');
  if (d.lux) {
    if (r.master) { add('dis4'); add('sc'); }
    if (r.t === 'bath') add('mot');
    if (r.t === 'kitchen') { add('leak'); add('smk'); }
    if (r.t === 'entry') { add('door'); add('lockv'); }
  }
  delete r.master; return r;
}
function template(size, p) {
  var b = size === 'ph' ? 4 : +size, R = function (t, n, m) { var r = room(t, n); if (m) r.master = 1; return fill(r, p); };
  var beds = [], baths = [];
  for (var i = 1; i <= b; i++) { beds.push(R('bed', b === 1 ? 'Bedroom' : i === 1 ? 'Master bedroom' : 'Bedroom ' + i, i === 1)); baths.push(R('bath', b === 1 ? 'Bathroom' : i === 1 ? 'Master bathroom' : 'Bathroom ' + i)); }
  var common = [R('entry'), R('living')].concat(b >= 3 ? [R('dining')] : []).concat([R('kitchen')]);
  var floors = size === 'ph'
    ? [{ id: uid(), name: 'Ground floor', rooms: common.concat([beds[3], baths[3]]) }, { id: uid(), name: 'First floor', rooms: beds.slice(0, 3).concat(baths.slice(0, 3)) }, { id: uid(), name: 'Terrace', rooms: [room('terrace')] }]
    : [{ id: uid(), name: 'Home', rooms: common.concat(beds, baths) }];
  return { floors: floors, tpl: DEV[p] ? { b: b, p: p, ph: size === 'ph' } : null };
}
function room(t, name) { return { id: uid(), t: t, name: name || TYPES[t][0], items: [] }; }
var S;
try { S = JSON.parse(localStorage.getItem(CUR)); } catch (e) {}
if (!S || !S.floors) S = blank();
var COST = null; /* filled after unlock */

/* ---------- maths ---------- */
function price(it) { var c = CAT[it.id]; return c.open ? (+it.price || 0) : c.p; }
function cost(it) { var c = CAT[it.id]; if (c.open) return it.cost === '' || it.cost == null ? null : +it.cost; return COST && COST[it.id] ? COST[it.id].c : null; }
function model(it) { return COST && COST[it.id] ? COST[it.id].m : 'Model not added yet'; }
function roomTotal(r) { return r.items.reduce(function (a, it) { return a + price(it) * it.q; }, 0); }
function totals() {
  var dev = 0, cst = 0, unknown = 0, n = 0, open = 0;
  S.floors.forEach(function (f) { f.rooms.forEach(function (r) { r.items.forEach(function (it) {
    dev += price(it) * it.q; n += it.q;
    if (CAT[it.id].open && !(+it.price)) open++;
    var k = cost(it); if (k == null) unknown++; else cst += k * it.q;
  }); }); });
  var base = S.tpl && D.plans[S.tpl.b] && D.plans[S.tpl.b][S.tpl.p];
  var inst = !dev ? 0 : base ? Math.max(MIN, dev === base.hw ? base.inst : Math.round((base.inst + RATE * (dev - base.hw)) / 10) * 10) : Math.max(MIN, Math.round(dev * RATE / 100) * 100);
  return { dev: dev, inst: inst, total: dev + inst, cost: cst, unknown: unknown, n: n, open: open };
}

/* ---------- save ---------- */
var saveT;
function save() {
  S.saved = Date.now();
  clearTimeout(saveT);
  saveT = setTimeout(function () {
    try { localStorage.setItem(CUR, JSON.stringify(S)); var all = JSON.parse(localStorage.getItem(KEY) || '{}'); if (hasContent()) { all[S.id] = S; localStorage.setItem(KEY, JSON.stringify(all)); } } catch (e) {}
  }, 250);
}
function hasContent() { return S.cust.name || S.floors.some(function (f) { return f.rooms.some(function (r) { return r.items.length; }); }); }

/* ---------- render: customer ---------- */
var CF = { cName: 'name', cPhone: 'phone', cDate: 'date', cStaff: 'staff', cAddr: 'addr', cNote: 'note' };
function custUI() { Object.keys(CF).forEach(function (k) { $(k).value = S.cust[CF[k]] || ''; }); }
Object.keys(CF).forEach(function (k) { $(k).addEventListener('input', function () { S.cust[CF[k]] = this.value; save(); }); });

/* ---------- render: floors and rooms ---------- */
var typeOpts = '<option value="">Add a room…</option>' + Object.keys(TYPES).map(function (t) { return '<option value="' + t + '">' + TYPES[t][0] + '</option>'; }).join('');

function lineHTML(f, r, it, i) {
  var c = CAT[it.id], p = price(it), k = cost(it), sub = '';
  if (c.open) sub = '<div class="op"><label>Customer price each<input type="number" inputmode="numeric" min="0" step="100" data-a="price" value="' + esc(it.price || '') + '"></label>' + (COST ? '<label>Your cost each<input type="number" inputmode="numeric" min="0" step="100" data-a="cost" value="' + esc(it.cost == null ? '' : it.cost) + '"></label>' : '') + '</div>';
  else sub = '<small>' + inr(p) + (c.u ? ' per ' + c.u : ' each') + '</small>' + (COST ? '<small class="int">' + esc(model(it)) + ' · cost ' + (k == null ? 'not added yet' : inr(k)) + '</small>' : '');
  return '<div class="ln" style="--c:' + COL[c.g] + '" data-f="' + f.id + '" data-r="' + r.id + '" data-i="' + i + '"><span class="chip" title="' + esc(c.g) + '">' + ico(c.g) + '</span><div><b>' + esc(c.n) + '</b><small class="grp">' + esc(c.g) + '</small>' + sub + '</div>' +
    '<div class="qty"><button type="button" data-a="dec" aria-label="Fewer">−</button><input type="number" inputmode="numeric" min="1" max="999" value="' + it.q + '" data-a="q" aria-label="Quantity' + (c.u ? ' in feet' : '') + '"><button type="button" data-a="inc" aria-label="More">+</button></div>' +
    '<span class="amt">' + (c.open && !(+it.price) ? '<span class="mut" style="font-weight:500">Price?</span>' : inr(p * it.q)) + '</span><button class="x" type="button" data-a="del" aria-label="Remove ' + esc(c.n) + '">×</button></div>';
}
function roomHTML(f, r) {
  var have = r.items.map(function (i) { return i.id; });
  var sug = TYPES[r.t][1].filter(function (id) { return have.indexOf(id) < 0; });
  return '<div class="room" id="room-' + r.id + '" data-f="' + f.id + '" data-r="' + r.id + '">' +
    '<div class="rh"><input type="text" value="' + esc(r.name) + '" data-a="rname" aria-label="Room name"><span class="tot">' + inr(roomTotal(r)) + '</span><button class="x" type="button" data-a="rdel" aria-label="Remove room ' + esc(r.name) + '">×</button></div>' +
    r.items.map(function (it, i) { return lineHTML(f, r, it, i); }).join('') +
    (sug.length ? '<div class="sug">' + sug.map(function (id) { return '<button type="button" data-a="sug" data-id="' + id + '">+ ' + esc(CAT[id].n) + '</button>'; }).join('') + '</div>' : '') +
    '<div class="add"><button class="btn" type="button" data-a="pick" aria-label="Add a device to ' + esc(r.name) + '">Add a device</button></div></div>';
}
function floorsUI() {
  $('floors').innerHTML = S.floors.map(function (f) {
    var fn = S.floors.indexOf(f);
    return '<div class="floor" data-f="' + f.id + '"><div class="fh"><span class="fno">' + (fn + 1) + '</span><input type="text" value="' + esc(f.name) + '" data-a="fname" aria-label="Floor name"><span class="addr"><select data-a="radd" aria-label="Add a room to ' + esc(f.name) + '">' + typeOpts + '</select>' +
      (S.floors.length > 1 ? '<button class="btn sm ghost" type="button" data-a="fdel">Remove floor</button>' : '') + '</span></div>' +
      '<div class="floors" style="gap:12px">' + (f.rooms.length ? f.rooms.map(function (r) { return roomHTML(f, r); }).join('') : '<p class="mut">No rooms yet. Add one above.</p>') + '</div></div>';
  }).join('');
}

/* ---------- render: picture ---------- */
function picUI() {
  var used = [];
  $('bld').innerHTML = S.floors.map(function (f) {
    return '<div class="fl"><b>' + esc(f.name) + '</b>' + (f.rooms.length ? '<div class="rms">' + f.rooms.map(function (r) {
      var gs = [], n = 0; r.items.forEach(function (it) { var g = CAT[it.id].g; n += CAT[it.id].u ? 1 : it.q; if (gs.indexOf(g) < 0) gs.push(g); if (used.indexOf(g) < 0) used.push(g); });
      return '<button type="button" class="rm' + (r.items.length ? ' on' : '') + (r.id === seen ? ' sel' : '') + '" data-go="' + r.id + '" aria-label="' + esc(r.name) + ', ' + n + ' devices"><span>' + esc(r.name) + '</span><div class="dots">' + gs.slice(0, 4).map(ico).join('') + (n ? '<em>' + n + '</em>' : '') + '</div></button>';
    }).join('') + '</div>' : '<p class="empty">No rooms yet</p>') + '</div>';
  }).join('');
  $('key').innerHTML = used.map(function (g) { return '<span>' + ico(g) + esc(g) + '</span>'; }).join('');
  var rc = S.floors.reduce(function (a, f) { return a + f.rooms.length; }, 0);
  $('picSum').textContent = S.floors.length + ' floor' + (S.floors.length > 1 ? 's' : '') + ', ' + rc + ' room' + (rc === 1 ? '' : 's');
  spy();
}
/* highlight the room in view, and keep its tile visible */
var seen = null, io = null, mob = matchMedia('(max-width:900px)');
function mark(id) {
  if (id === seen) return; seen = id;
  document.querySelectorAll('.rm').forEach(function (b) {
    var on = b.dataset.go === id; b.classList.toggle('sel', on);
    if (on) { var box = mob.matches ? $('bld') : $('pic'), br = b.getBoundingClientRect(), cr = box.getBoundingClientRect();
      if (mob.matches && (br.left < cr.left || br.right > cr.right)) box.scrollTo({ left: box.scrollLeft + br.left - cr.left - 16, behavior: 'smooth' });
      if (!mob.matches && (br.top < cr.top || br.bottom > cr.bottom)) box.scrollTo({ top: box.scrollTop + br.top - cr.top - 40, behavior: 'smooth' }); }
  });
  var r = null; S.floors.some(function (f) { return f.rooms.some(function (x) { if (x.id === id) { r = x; return true; } }); });
  if (mob.matches && $('pic').classList.contains('min')) $('picT').textContent = r ? 'Now: ' + r.name : 'The home';
}
function spy() {
  if (!('IntersectionObserver' in window)) return;
  if (io) io.disconnect();
  var top = mob.matches ? ($('pic').offsetHeight + 10) : 80;
  io = new IntersectionObserver(function () {
    var best = null, bd = 1e9;
    document.querySelectorAll('.room').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.bottom > top + 40 && r.top < innerHeight - 100) { var d = Math.abs(r.top - top); if (d < bd) { bd = d; best = el; } } });
    if (best) mark(best.id.slice(5));
  }, { rootMargin: '-' + top + 'px 0px -90px 0px', threshold: [0, .25, .5, 1] });
  document.querySelectorAll('.room').forEach(function (el) { io.observe(el); });
}
addEventListener('scroll', function () { if (!io) return; clearTimeout(spy.t); spy.t = setTimeout(function () { var top = mob.matches ? $('pic').offsetHeight + 10 : 80, best = null, bd = 1e9; document.querySelectorAll('.room').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.bottom > top + 40 && r.top < innerHeight - 100) { var d = Math.abs(r.top - top); if (d < bd) { bd = d; best = el; } } }); if (best) mark(best.id.slice(5)); }, 80); }, { passive: true });
if ('ResizeObserver' in window) { var pro = new ResizeObserver(function () { document.documentElement.style.setProperty('--pich', $('pic').offsetHeight + 'px'); }); pro.observe($('pic')); }
$('pmin').addEventListener('click', function () {
  var p = $('pic'), min = !p.classList.contains('min'); p.classList.toggle('min', min);
  this.textContent = min ? 'Show' : 'Hide'; this.setAttribute('aria-expanded', String(!min));
  $('picT').textContent = 'The home, floor by floor'; if (min) { var s = seen; seen = null; mark(s); }
  try { localStorage.setItem('ess-pic-min', min ? '1' : ''); } catch (e) {}
});
try { if (localStorage.getItem('ess-pic-min') && mob.matches) setTimeout(function () { $('pmin').click(); }, 0); } catch (e) {}

/* ---------- render: totals ---------- */
function totUI() {
  var t = totals(), m = t.total - t.cost;
  var rows = '<p><span>Devices (' + t.n + ')</span><span>' + inr(t.dev) + '</span></p><p><span>Installation and setup</span><span>' + inr(t.inst) + '</span></p><p class="big"><span>Total</span><span>' + inr(t.total) + '</span></p>';
  if (COST) rows += '<p class="int"><span>Your device cost</span><span>' + inr(t.cost) + '</span></p><p class="int"><span>Left after device cost</span><span>' + inr(m) + (t.total ? ' (' + Math.round(m / t.total * 100) + '%)' : '') + '</span></p>' + (t.unknown ? '<p class="int"><span>' + t.unknown + ' item' + (t.unknown > 1 ? 's have' : ' has') + ' no cost entered</span><span></span></p>' : '');
  if (t.open) rows += '<p style="color:var(--bad)"><span>' + t.open + ' item' + (t.open > 1 ? 's need' : ' needs') + ' a price</span><span></span></p>';
  $('rows').innerHTML = rows;
  $('bTot').textContent = inr(t.total);
  var sub = $('bSub');
  sub.className = COST ? 'int' : '';
  sub.textContent = !t.n ? 'No devices yet' : COST ? 'Left after device cost ' + inr(m) + (t.total ? ' (' + Math.round(m / t.total * 100) + '%)' : '') : t.n + ' devices, installation included';
  $('pdfInt').hidden = !COST;
}
function all() { floorsUI(); picUI(); totUI(); }
function soft(r) { /* update numbers without rebuilding inputs */
  picUI(); totUI();
  if (r) { var el = $('room-' + r.id); if (el) el.querySelector('.tot').textContent = inr(roomTotal(r)); }
}

/* ---------- events ---------- */
function find(el) {
  var fe = el.closest('[data-f]'), f = fe && S.floors.find(function (x) { return x.id === fe.dataset.f; });
  var re = el.closest('[data-r]'), r = f && re && f.rooms.find(function (x) { return x.id === re.dataset.r; });
  var le = el.closest('.ln'), i = le ? +le.dataset.i : -1;
  return { f: f, r: r, i: i, it: r && i >= 0 ? r.items[i] : null };
}
function addItem(r, id) {
  var ex = r.items.find(function (x) { return x.id === id && !CAT[id].open; });
  if (ex) ex.q++; else r.items.push({ id: id, q: CAT[id].u === 'ft' ? 5 : 1, price: '', cost: null });
}
$('floors').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-a]'); if (!b) return;
  var x = find(b), a = b.dataset.a;
  if (a === 'inc' || a === 'dec') { x.it.q = Math.max(1, Math.min(999, x.it.q + (a === 'inc' ? 1 : -1))); b.parentNode.querySelector('input').value = x.it.q; var ln = b.closest('.ln'); ln.querySelector('.amt').innerHTML = CAT[x.it.id].open && !(+x.it.price) ? '<span class="mut" style="font-weight:500">Price?</span>' : inr(price(x.it) * x.it.q); save(); soft(x.r); return; }
  if (a === 'del') { x.r.items.splice(x.i, 1); save(); all(); return; }
  if (a === 'pick') { openPick(x.r); return; }
  if (a === 'sug') { addItem(x.r, b.dataset.id); save(); all(); focusRoom(x.r.id); return; }
  if (a === 'rdel') { ask('Remove ' + x.r.name + '?', x.r.items.length ? 'Its ' + x.r.items.length + ' device line' + (x.r.items.length > 1 ? 's' : '') + ' will be removed too.' : 'This room has no devices.', 'Remove room', function () { x.f.rooms = x.f.rooms.filter(function (r) { return r !== x.r; }); save(); all(); }); return; }
  if (a === 'fdel') { ask('Remove ' + x.f.name + '?', 'All ' + x.f.rooms.length + ' rooms on this floor will be removed.', 'Remove floor', function () { S.floors = S.floors.filter(function (f) { return f !== x.f; }); save(); all(); }); }
});
$('floors').addEventListener('change', function (e) {
  var el = e.target, a = el.dataset.a, x = find(el);
  if (a === 'radd' && el.value) { var r = room(el.value); var same = x.f.rooms.filter(function (q) { return q.t === el.value; }).length + S.floors.filter(function (f) { return f !== x.f; }).reduce(function (n, f) { return n + f.rooms.filter(function (q) { return q.t === el.value; }).length; }, 0); if (same) r.name += ' ' + (same + 1); x.f.rooms.push(r); save(); all(); focusRoom(r.id, true); }
});
$('floors').addEventListener('input', function (e) {
  var el = e.target, a = el.dataset.a, x = find(el);
  if (a === 'fname') { x.f.name = el.value; save(); picUI(); }
  else if (a === 'rname') { x.r.name = el.value; save(); picUI(); }
  else if (a === 'q') { var v = parseInt(el.value, 10); if (v >= 1) { x.it.q = Math.min(999, v); save(); el.closest('.ln').querySelector('.amt').textContent = inr(price(x.it) * x.it.q); soft(x.r); } }
  else if (a === 'price' || a === 'cost') { x.it[a] = el.value === '' ? (a === 'cost' ? null : '') : Math.max(0, +el.value); save(); var am = el.closest('.ln').querySelector('.amt'); am.innerHTML = +x.it.price ? inr(price(x.it) * x.it.q) : '<span class="mut" style="font-weight:500">Price?</span>'; soft(x.r); }
});
$('floors').addEventListener('focusout', function (e) { if (e.target.dataset.a === 'q' && !(parseInt(e.target.value, 10) >= 1)) { var x = find(e.target); e.target.value = x.it.q; } });
$('bld').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) focusRoom(b.dataset.go); });
function focusRoom(id, edit) {
  var el = $('room-' + id); if (!el) return;
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1200);
  mark(id);
  if (edit) { var i = el.querySelector('[data-a=rname]'); i.focus({ preventScroll: true }); i.select(); }
}
$('addFloor').addEventListener('click', function () {
  var names = ['Ground floor', 'First floor', 'Second floor', 'Third floor', 'Fourth floor', 'Terrace'];
  var f = { id: uid(), name: names[S.floors.length] || 'Floor ' + (S.floors.length + 1), rooms: [] };
  S.floors.push(f); save(); all();
  var el = document.querySelector('.floor[data-f="' + f.id + '"]'); el.scrollIntoView({ block: 'start' }); el.querySelector('[data-a=fname]').focus();
});

/* ---------- device picker ---------- */
var pickRoom = null, picked = 0;
function openPick(r) {
  pickRoom = r; picked = 0; $('pkT').textContent = 'Add to ' + r.name; $('pkQ').value = ''; $('pkG').value = ''; $('pkMsg').textContent = ''; pickUI(); $('dlgPick').showModal(); $('pkList').scrollTop = 0;
}
function pickUI() {
  var words = $('pkQ').value.toLowerCase().split(/\s+/).filter(Boolean), g = $('pkG').value, h = '';
  GROUPS.forEach(function (gr) {
    if (g && g !== gr) return;
    var hit = D.cat.filter(function (c) { if (c.g !== gr) return false; var t = (c.n + ' ' + c.g + (COST && COST[c.id] ? ' ' + COST[c.id].m : '')).toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
    if (hit.length) h += '<h3>' + esc(gr) + '</h3>' + hit.map(function (c) { return '<button type="button" data-id="' + c.id + '"><span>' + esc(c.n) + '</span><b>' + (c.open ? 'On site' : inr(c.p) + (c.u ? ' per ' + c.u : '')) + '</b></button>'; }).join('');
  });
  $('pkList').innerHTML = h || '<p class="mut">Nothing found. Try a shorter word, or use “Other item”.</p>';
}
$('pkG').innerHTML = '<option value="">All types</option>' + GROUPS.map(function (g) { return '<option>' + esc(g) + '</option>'; }).join('');
$('pkQ').addEventListener('input', function () { pickUI(); $('pkList').scrollTop = 0; });
$('pkG').addEventListener('change', function () { pickUI(); $('pkList').scrollTop = 0; });
$('pkQ').addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
$('pkList').addEventListener('click', function (e) {
  var b = e.target.closest('[data-id]'); if (!b) return;
  addItem(pickRoom, b.dataset.id); picked++; save(); all(); b.classList.add('on');
  $('pkMsg').textContent = picked + ' added. Last: ' + CAT[b.dataset.id].n;
});
$('dlgPick').addEventListener('close', function () { if (picked && pickRoom) focusRoom(pickRoom.id); });

/* ---------- dialogs ---------- */
function ask(t, b, yes, fn) {
  $('askT').textContent = t; $('askB').textContent = b; $('askY').textContent = yes;
  var d = $('dlgAsk'); d.returnValue = ''; d.onclose = function () { if (d.returnValue === 'yes') fn(); }; d.showModal();
}
$('newBtn').addEventListener('click', function () {
  ask('Start a new quote?', 'The current quote stays under Saved quotes on this device.', 'New quote', function () { save(); S = blank(); custUI(); tplUI(); all(); try { localStorage.setItem(CUR, JSON.stringify(S)); } catch (e) {} scrollTo(0, 0); });
});
$('savedBtn').addEventListener('click', function () { svUI(); $('dlgSaved').showModal(); });
function svUI() {
  var all_ = {}; try { all_ = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  var list = Object.keys(all_).map(function (k) { return all_[k]; }).sort(function (a, b) { return b.saved - a.saved; });
  $('svList').innerHTML = list.length ? list.map(function (q) {
    var prev = S; S = q; var t = totals(); S = prev;
    return '<div><span><b>' + esc(q.cust.name || 'No name') + (q.id === S.id ? ' (open now)' : '') + '</b><small>' + esc(q.id) + ' · ' + esc(q.cust.date) + ' · ' + inr(t.total) + '</small></span><span class="acts">' + (q.id === S.id ? '' : '<button class="btn sm" type="button" data-open="' + q.id + '">Open</button>') + '<button class="btn sm ghost" type="button" data-del="' + q.id + '">Delete</button></span></div>';
  }).join('') : '<p class="mut" style="padding:10px 0">No saved quotes yet.</p>';
}
$('svList').addEventListener('click', function (e) {
  var o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]'), all_ = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (o) { save(); S = all_[o.dataset.open]; custUI(); tplUI(); all(); try { localStorage.setItem(CUR, JSON.stringify(S)); } catch (x) {} $('dlgSaved').close(); scrollTo(0, 0); }
  if (d) {
    if (d.dataset.sure) { delete all_[d.dataset.del]; localStorage.setItem(KEY, JSON.stringify(all_)); if (d.dataset.del === S.id) { S = blank(); custUI(); tplUI(); all(); } svUI(); }
    else { d.dataset.sure = 1; d.textContent = 'Tap again to delete'; }
  }
});

/* ---------- internal costing unlock ---------- */
function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
async function unlock(pw) {
  var e = D.enc, k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(e.salt), iterations: e.iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(e.iv) }, key, b64(e.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
function lockUI() {
  $('lockTag').textContent = COST ? 'Internal costing shown' : 'Customer prices';
  $('lockTag').classList.toggle('on', !!COST);
  $('lockBtn').textContent = COST ? 'Hide internal costing' : 'Show internal costing';
}
$('lockBtn').addEventListener('click', function () {
  if (COST) { COST = null; lockUI(); all(); return; }
  $('pw').value = ''; $('pwMsg').textContent = ''; $('dlgLock').showModal(); $('pw').focus();
});
$('lockForm').addEventListener('submit', function (e) {
  if (e.submitter && e.submitter.id === 'pwCancel') return;
  e.preventDefault();
  if (!window.crypto || !crypto.subtle) { $('pwMsg').textContent = 'This browser can’t unlock it. Open the page over https in Chrome or Safari.'; return; }
  $('pwOk').disabled = true; $('pwMsg').textContent = 'Checking…';
  unlock($('pw').value).then(function (c) { COST = c; $('dlgLock').close(); lockUI(); all(); })
    .catch(function () { $('pwMsg').textContent = 'That password is not right.'; })
    .then(function () { $('pwOk').disabled = false; });
});

/* ---------- PDF ---------- */
function pdfBase() {
  var J = window.jspdf.jsPDF, doc = new J({ unit: 'mm', format: 'a4', compress: true });
  doc.addFileToVFS('fr.ttf', D.font.r); doc.addFont('fr.ttf', 'Fira', 'normal');
  doc.addFileToVFS('fb.ttf', D.font.b); doc.addFont('fb.ttf', 'Fira', 'bold');
  doc.setFont('Fira', 'normal'); return doc;
}
function fmtDate(s) { if (!s) return ''; var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
function makePDF(internal) {
  var doc = pdfBase(), W = 210, L = 16, R = W - 16, y = 16, t = totals(), C = S.cust, ink = [18, 18, 18], mut = [90, 94, 102], line = [220, 220, 215];
  var foot = function () { doc.setFont('Fira', 'normal'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, mut);
    doc.text('Edge Smart Space  ·  +91 93158 24206  ·  edgesmartspace@gmail.com  ·  edgesmartspace.com', L, 288);
    if (internal) { doc.setTextColor(180, 35, 24); doc.text('INTERNAL. Do not share with the customer.', L, 292); }
    doc.setTextColor.apply(doc, ink); };
  var need = function (h) { if (y + h > 278) { foot(); doc.addPage(); y = 18; head(); } };
  var cols = internal ? [{ x: L, w: 66, a: 'left', h: 'Item' }, { x: L + 66, w: 38, a: 'left', h: 'Model' }, { x: L + 112, w: 10, a: 'right', h: 'Qty' }, { x: L + 136, w: 20, a: 'right', h: 'Cost' }, { x: R - 20, w: 22, a: 'right', h: 'Price' }, { x: R, w: 22, a: 'right', h: 'Amount' }]
                       : [{ x: L, w: 104, a: 'left', h: 'Item' }, { x: L + 124, w: 14, a: 'right', h: 'Qty' }, { x: L + 152, w: 24, a: 'right', h: 'Price' }, { x: R, w: 26, a: 'right', h: 'Amount' }];
  function head() { doc.setFont('Fira', 'bold'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, mut); cols.forEach(function (c) { doc.text(c.h, c.x, y, { align: c.a }); }); y += 2; doc.setDrawColor.apply(doc, line); doc.line(L, y, R, y); y += 5; doc.setTextColor.apply(doc, ink); }
  /* header */
  doc.addImage(D.logo, 'PNG', L, y - 4, 52, 52 * 198 / 1000);
  doc.setFont('Fira', 'bold'); doc.setFontSize(18); doc.text(internal ? 'Internal costing' : 'Quotation', R, y + 2, { align: 'right' });
  doc.setFont('Fira', 'normal'); doc.setFontSize(9.5); doc.setTextColor.apply(doc, mut);
  var vd = C.date ? new Date(C.date) : new Date(); vd.setDate(vd.getDate() + 30);
  doc.text([S.id, 'Date: ' + fmtDate(C.date), internal ? '' : 'Valid until: ' + vd.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean), R, y + 8, { align: 'right' });
  if (S.tpl) { doc.text('Based on: ' + tplName(), R, y + 8 + (internal ? 8.4 : 12.6), { align: 'right' }); }
  y += 22 + (S.tpl ? 3 : 0); doc.setTextColor.apply(doc, ink);
  doc.setFont('Fira', 'bold'); doc.setFontSize(10); doc.text('For', L, y); doc.text('Prepared by', L + 100, y);
  doc.setFont('Fira', 'normal'); doc.setFontSize(10);
  var to = doc.splitTextToSize([C.name || 'Customer', C.phone, C.addr].filter(Boolean).join('\n'), 90);
  doc.text(to, L, y + 5); doc.text(['Edge Smart Space', C.staff ? 'Visited by ' + C.staff : '', '+91 93158 24206'].filter(Boolean), L + 100, y + 5);
  y += 8 + Math.max(to.length, 3) * 4.6;
  /* rooms */
  S.floors.forEach(function (f) {
    var rooms = f.rooms.filter(function (r) { return r.items.length; }); if (!rooms.length) return;
    need(22); doc.setFillColor(21, 23, 28); doc.roundedRect(L, y - 3.5, R - L, 9, 1.5, 1.5, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('Fira', 'bold'); doc.setFontSize(11.5); doc.text(f.name || 'Floor', L + 3, y + 2.4); doc.setTextColor.apply(doc, ink); y += 12; head();
    rooms.forEach(function (r) {
      need(14); doc.setFillColor(243, 241, 236); doc.rect(L, y - 4, R - L, 6.2, 'F'); doc.setFont('Fira', 'bold'); doc.setFontSize(10); doc.text(r.name || 'Room', L + 2, y); doc.text(inr(roomTotal(r)), R - 1, y, { align: 'right' }); y += 6.4;
      doc.setFont('Fira', 'normal'); doc.setFontSize(9.5);
      r.items.forEach(function (it) {
        var c = CAT[it.id], p = price(it), k = cost(it), name = doc.splitTextToSize(c.n + (c.u ? ' (' + it.q + ' ' + c.u + ')' : ''), cols[0].w - 4), mod = internal ? doc.splitTextToSize(c.open ? 'On site' : model(it), cols[1].w - 4) : [], h = Math.max(name.length, mod.length) * 4.3 + 1.2;
        need(h + 2);
        var hx = COL[c.g].slice(1); doc.setFillColor(parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4), 16)); doc.circle(L + 3.6, y - 1.2, 1.1, 'F');
        doc.text(name, L + 6.5, y);
        if (internal) { doc.setTextColor.apply(doc, mut); doc.text(mod, cols[1].x, y); doc.setTextColor.apply(doc, ink);
          doc.text(String(it.q), cols[2].x, y, { align: 'right' }); doc.text(k == null ? '—' : inr(k * it.q), cols[3].x, y, { align: 'right' }); doc.text(p ? inr(p) : '—', cols[4].x, y, { align: 'right' }); doc.text(p ? inr(p * it.q) : '—', cols[5].x, y, { align: 'right' }); }
        else { doc.text(String(it.q), cols[1].x, y, { align: 'right' }); doc.text(p ? inr(p) : 'To confirm', cols[2].x, y, { align: 'right' }); doc.text(p ? inr(p * it.q) : '—', cols[3].x, y, { align: 'right' }); }
        y += h;
      });
      y += 3;
    });
    y += 3;
  });
  /* totals */
  var tl = [['Devices', inr(t.dev)], ['Installation and setup', inr(t.inst)]];
  if (internal) tl.push(['Your device cost', inr(t.cost)], ['Left after device cost', inr(t.total - t.cost) + (t.total ? '  (' + Math.round((t.total - t.cost) / t.total * 100) + '%)' : '')]);
  need(16 + tl.length * 7);
  doc.setFontSize(10.5); tl.forEach(function (r, i) { doc.setFont('Fira', i > 1 ? 'bold' : 'normal'); if (i > 1) doc.setTextColor(0, 117, 158); doc.text(r[0], R - 80, y, { align: 'left' }); doc.text(r[1], R, y, { align: 'right' }); doc.setTextColor.apply(doc, ink); y += 6.5; if (i === 1) { doc.setFont('Fira', 'bold'); doc.setFontSize(14); doc.setDrawColor.apply(doc, ink); doc.line(R - 80, y - 3, R, y - 3); y += 2.5; doc.text('Total', R - 80, y); doc.text(inr(t.total), R, y, { align: 'right' }); y += 9; doc.setFontSize(10.5); } });
  if (internal && t.unknown) { doc.setFont('Fira', 'normal'); doc.setFontSize(9); doc.setTextColor(180, 35, 24); doc.text(t.unknown + ' item(s) have no cost entered, so the margin is higher than real.', R, y, { align: 'right' }); doc.setTextColor.apply(doc, ink); y += 6; }
  /* notes */
  var notes = internal ? ['Costs are small-order supplier prices plus 18% GST. Delivery, travel and labour are not included in the cost.', 'Supplier lists: switches and panels 20 Oct 2026; modules, locks, curtains and Wi-Fi touch switches 1 Jun 2026.', 'Wi-Fi touch switch costs are estimated: the supplier list shows only the price for more than 20 pieces.']
    : ['The total includes installation, app setup and scenes. Nothing extra to pay.', 'Smart switches need a neutral wire at each switchboard. Rewiring, carpentry and painting are not included.', 'Curtain prices use your own curtain fabric, for a window up to 10 ft. Extra track is charged per foot.', 'Prices are valid for 30 days from the date of this quotation.'];
  if (!internal && C.note) notes.unshift(C.note);
  doc.setFont('Fira', 'normal'); doc.setFontSize(9); var nl = []; notes.forEach(function (n) { nl = nl.concat(doc.splitTextToSize('•  ' + n, R - L)); });
  need(8 + nl.length * 4.4); y += 2; doc.setFont('Fira', 'bold'); doc.setFontSize(10); doc.text(internal ? 'Notes' : 'Terms', L, y); y += 5; doc.setFont('Fira', 'normal'); doc.setFontSize(9); doc.setTextColor.apply(doc, mut); doc.text(nl, L, y); doc.setTextColor.apply(doc, ink);
  var n = doc.getNumberOfPages(); for (var i = 1; i <= n; i++) { doc.setPage(i); foot(); doc.setFontSize(8.5); doc.setTextColor.apply(doc, mut); if (n > 1) doc.text('Page ' + i + ' of ' + n, R, 282, { align: 'right' }); }
  return doc;
}
function fileName(internal) { return (internal ? 'Internal costing ' : 'Quote ') + S.id + (S.cust.name ? ' ' + S.cust.name.replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 30) : '') + '.pdf'; }
function deliver(internal) {
  var t = totals(), msg = $('pdfMsg');
  if (!t.n) { msg.textContent = 'Add at least one device first.'; return; }
  if (t.open) { msg.textContent = 'Some “priced on site” items have no price yet. They will show as “To confirm”.'; }
  if (!window.jspdf) { msg.textContent = 'The PDF maker is still loading. Try again in a moment.'; return; }
  var doc = makePDF(internal), name = fileName(internal), blob = doc.output('blob'), file;
  try { file = new File([blob], name, { type: 'application/pdf' }); } catch (e) {}
  window.__lastPDF = { name: name, size: blob.size };
  if (file && navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer:coarse)').matches) {
    navigator.share({ files: [file], title: name }).then(function () { msg.textContent = 'Shared ' + name + '.'; }).catch(function () { doc.save(name); msg.textContent = 'Saved ' + name + '.'; });
  } else { doc.save(name); msg.textContent = 'Saved ' + name + ' to your downloads.'; }
}
$('pdfCust').addEventListener('click', function () { deliver(false); });
$('pdfInt').addEventListener('click', function () { if (COST) deliver(true); });
function tplName() { return S.tpl ? (S.tpl.ph ? 'Penthouse or villa (4 BHK) ' : S.tpl.b + ' BHK ') + S.tpl.p + ' plan' : ''; }
function tplUI() {
  var t = S.tpl, base = t && D.plans[t.b][t.p];
  $('tplNow').textContent = t ? 'This quote is based on ' + tplName() + (t.ph ? '' : ' (' + inr(base.total) + ')') + '. Changes add or remove device prices, and installation moves by 8% of the change.' : 'Fill the rooms from a plan, then add or remove devices room by room.';
  if (t) { $('tSize').value = t.ph ? 'ph' : String(t.b); $('tPlan').value = t.p; }
}
$('tFill').addEventListener('click', function () {
  var size = $('tSize').value, p = $('tPlan').value, go = function () { var n = template(size, p); S.floors = n.floors; S.tpl = n.tpl; save(); tplUI(); all(); };
  if (hasContent() && S.floors.some(function (f) { return f.rooms.length; })) ask('Replace the rooms?', 'All floors, rooms and devices in this quote will be replaced. Customer details stay.', 'Replace rooms', go); else go();
});
window.__ess = { state: function () { return S; }, totals: totals, unlock: unlock, makePDF: makePDF };

custUI(); tplUI(); lockUI(); all();
})();
